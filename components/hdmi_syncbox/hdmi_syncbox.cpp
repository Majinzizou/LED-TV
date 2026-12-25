#include "hdmi_syncbox.h"
#include "strip_dither.h"

#ifdef USE_BK72XX

#include <Arduino.h>
#include <algorithm>
#include <cmath>
#include <cstring>
#include <new>

#include "esphome/core/application.h"
#include "esphome/core/log.h"

extern "C" {
#include "rtos_pub.h"
#include "arm_arch.h"
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
#include "general_dma.h"
#include "general_dma_pub.h"
#include "semphr.h"
#endif
#if defined(USE_LIBRETINY_VARIANT_BK7238) && !CFG_SUPPORT_BLE
#include "bk_timer.h"
#include "bk_timer_pub.h"
#endif
#ifdef HDMI_SYNCBOX_VIDEO
#include "spi_pub.h"
// The SDK header guards these prototypes with CFG_USE_SPI_DMA_SLAVE.
int bk_spi_slave_dma_init(UINT32 rate, UINT32 mode);
int bk_spi_slave_dma_xfer(struct spi_message *msg);
#endif
}

namespace esphome::hdmi_syncbox {

#ifdef ESPHOME_LOG_TAG
ESPHOME_LOG_TAG(TAG, "hdmi_syncbox");
#else
static const char *const TAG = "hdmi_syncbox";
#endif

// UART2 uses one 6N1 symbol per strip bit. The board inverts P0.

static const uint8_t UART_BIT1 = 0x20;  // Inverted output high for six bit times.
static const uint8_t UART_BIT0 = 0x3E;  // Inverted output high for two bit times.
static const uint32_t UART_BAUD = 6500000;
static const uint8_t LUM_DARK = 30;
// BK7238 UART2 FIFO status register, bit 17 indicates an empty TX FIFO.
static const uint32_t UART2_FIFO_STATUS_REG = 0x00802208;
static const uint32_t UART_TX_FIFO_EMPTY_BIT = (1u << 17);
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
// The SDK uses GDMA 0 for memcpy and the SPI slave uses GDMA 1 and 3.
static constexpr uint32_t STRIP_DMA_CHANNEL = GDMA_CHANNEL_4;
static constexpr uint32_t UART2_FIFO_PORT_REG = 0x0080220C;
static StaticSemaphore_t strip_dma_done_storage;
static SemaphoreHandle_t strip_dma_done = nullptr;
static StaticSemaphore_t strip_wire_mutex_storage;
static SemaphoreHandle_t strip_wire_mutex = nullptr;
static TaskHandle_t strip_worker_task = nullptr;

static void strip_dma_finished(UINT32) {
  BaseType_t higher_priority_task_woken = pdFALSE;
  xSemaphoreGiveFromISR(strip_dma_done, &higher_priority_task_woken);
  if (higher_priority_task_woken != pdFALSE)
    ::vTaskSwitchContext();
}
#endif

// Read the RTOS clock without sharing Arduino micros()'s rollover state
// between the strip task and the ESPHome task.
static uint32_t strip_wire_micros() {
#if defined(USE_LIBRETINY_VARIANT_BK7238) && !CFG_SUPPORT_BLE
  const InterruptLock lock;
  const auto read_counter = []() -> uint32_t {
    REG_WRITE(TIMER0_2_READ_CTL, TIMER0_2_READ_OP_BIT);
    for (unsigned attempt = 0; attempt < 1000; ++attempt) {
      if ((REG_READ(TIMER0_2_READ_CTL) & TIMER0_2_READ_OP_BIT) == 0)
        return REG_READ(TIMER0_2_READ_VALUE);
    }
    return 0U;
  };
  uint32_t tick = xTaskGetTickCountFromISR();
  const bool pending = (REG_READ(TIMER0_2_CTL) & TIMERCTL0_INT_BIT) != 0;
  uint32_t ticks = read_counter();
  if (pending) {
    tick++;
  } else if ((REG_READ(TIMER0_2_CTL) & TIMERCTL0_INT_BIT) != 0) {
    tick++;
    ticks = read_counter();
  }
  return tick * (portTICK_PERIOD_MS * 1000U) + ticks / 26U;
#else
  return micros();
#endif
}

static void wait_strip_uart_fifo() {
  while ((REG_READ(UART2_FIFO_STATUS_REG) & UART_TX_FIFO_EMPTY_BIT) == 0) {
  }
}
#if defined(USE_LIBRETINY_VARIANT_BK7238) && !CFG_SUPPORT_BLE
// Timer 0 serves the RTOS clock and timer 2 is reserved for SDK calibration.
// Timer 1 is available on this build with BLE disabled.
static constexpr uint32_t STRIP_TIMER_CHANNEL = BKTIMER1;
static volatile uint32_t strip_timer_ticks = 0;

static void strip_timer_tick(UINT8) {
  strip_timer_ticks = strip_timer_ticks + 1U;
  BaseType_t higher_priority_task_woken = pdFALSE;
#if CFG_GENERAL_DMA
  if (strip_worker_task != nullptr)
    vTaskNotifyGiveFromISR(strip_worker_task, &higher_priority_task_woken);
#endif
  App.wake_loop_isrsafe(&higher_priority_task_woken);
  if (higher_priority_task_woken != pdFALSE)
    ::vTaskSwitchContext();
}
#endif
// A border row or column must be dark across its full width or height.
static const uint8_t LUM_BAR = 12;
static const uint8_t CROP_GROW_FRAMES = 3;  // Restore visible content quickly.
static const uint8_t CROP_SHRINK_FRAMES = 90;  // Require persistent bars before cropping.
static const uint8_t CROP_FRESH_FRAMES = 30;   // Same, just after another source was selected.
static const float HDR_FADE_MS = 1000.0f;
static const float MIX_KNEE = 16.0f;  // Minimum center brightness for inner fill.
static const int MIX_MIN_CELLS = 4;
static const uint8_t SPI_THREAD_PRIORITY = 1;

#ifdef HDMI_SYNCBOX_VIDEO
static void hdmi_syncbox_spi_task(void *arg) { static_cast<SyncBox *>(arg)->spi_task_(); }
#endif

void SyncBox::setup() {
  if (this->enable_pin_ != nullptr)
    this->enable_pin_->setup();
  // The strip enable pin is active low.
  this->set_enable(true);

  Serial2.begin(UART_BAUD, SERIAL_6N1);
  this->setup_strip_dma_();
  this->uart_ready_ = true;
  this->last_tx_end_us_ = strip_wire_micros();
  this->strip_stats_ms_ = millis();

  this->build_sequence_();
  const size_t zones = this->total_segments();
  const size_t channels = zones * 3;
  this->raw_rgb_.resize(channels);
  this->raw_packet_.resize(channels + 1);
  this->aux_levels_.resize(channels);
  this->hdmi_levels_.resize(channels);
  this->udp_levels_.resize(channels);
  this->scene_cut_.reserve(channels);
  this->seg_colors_.assign(zones, Color::BLACK);
  this->mix_v_.assign(zones, 0.0f);
  this->mix_d_.assign(zones, 0.0f);
  this->crop_ = Crop{0, 0, (uint8_t) (this->grid_w_ - 1), (uint8_t) (this->grid_h_ - 1)};
  this->pending_crop_ = this->crop_;

  this->rebuild_lut_();

#ifdef HDMI_SYNCBOX_VIDEO
  if (this->video_enabled_) {
    const uint16_t capacity = std::max(this->frame_size_, SBG2_TRANSFER);
    this->rx_buf_ = new (std::nothrow) uint8_t[capacity];
    this->frame_buf_ = new (std::nothrow) uint8_t[std::max(this->frame_size_, SBG2_PIXELS)];
    if (this->rx_buf_ == nullptr || this->frame_buf_ == nullptr) {
      delete[] this->rx_buf_;
      delete[] this->frame_buf_;
      this->rx_buf_ = this->frame_buf_ = nullptr;
      ESP_LOGE(TAG, "Insufficient memory for HDMI capture");
      this->status_set_warning();
      return;
    }

    UINT32 mode = 0;
    if (this->spi_mode_ & 0x01)
      mode |= SPI_CPHA;
    if (this->spi_mode_ & 0x02)
      mode |= SPI_CPOL;
    int r = bk_spi_slave_dma_init(1000000, mode);
    if (r != 0) {
      ESP_LOGE(TAG, "SPI slave DMA init failed (%d)", r);
      this->status_set_warning();
    } else {
      // Rearm SPI DMA before the next capture, even while Wi-Fi is busy.
      // Beken assigns higher priority to smaller numbers.
      OSStatus st = rtos_create_thread((beken_thread_t *) &this->spi_thread_, SPI_THREAD_PRIORITY, "hdmi_sync_spi",
                                       hdmi_syncbox_spi_task, 4096, this);
      this->spi_started_ = (st == kNoErr);
      if (!this->spi_started_) {
        ESP_LOGE(TAG, "Could not create the SPI thread (%d)", (int) st);
        this->status_set_warning();
      }
    }
  }
#endif
}

void SyncBox::dump_config() {
  ESP_LOGCONFIG(TAG,
                "HDMI Sync Box:\n"
                "  Sides L/T/R/B: %u/%u/%u/%u (total %u), start corner %u, %s\n"
                "  Strip colour order: %u%u%u, reset %u us\n"
                "  Video: %s, SPI mode %u, stock %u B, grid %ux%u, depth %u\n"
                "  Saturation %.2f, video brightness %.2f, letterbox %s",
                this->sides_[0], this->sides_[1], this->sides_[2], this->sides_[3], this->total_segments(),
                this->start_corner_, this->clockwise_ ? "clockwise" : "counter-clockwise",
                this->order_[0], this->order_[1], this->order_[2], (unsigned) this->reset_us_,
                YESNO(this->video_enabled_), this->spi_mode_, this->frame_size_, this->stock_w_, this->stock_h_,
                this->depth_, this->saturation_, this->video_brightness_, YESNO(this->letterbox_));
  ESP_LOGI(TAG, "Strip: %u zones, automatic render clock %u Hz, dithering available: %s, interpolation available: %s",
           this->total_segments(), this->render_rate_hz_, YESNO(this->dithering_available_),
           YESNO(this->interpolation_available_));
  ESP_LOGCONFIG(TAG, "  Smoothing %.0f ms", this->smoothing_ms_);
  ESP_LOGCONFIG(TAG, "  Strip transport: %s", this->strip_dma_ready_ ? "UART2 DMA" : "UART2 CPU");
  LOG_PIN("  Enable pin: ", this->enable_pin_);
  ESP_LOGCONFIG(TAG,
                "  Strip refresh every %u ms\n"
                "  Picture calibration: levels %u..%u, white balance R/G/B %.2f/%.2f/%.2f, gamma %.2f\n"
                "  Inner fill: %.0f %%",
                (unsigned) this->refresh_interval_ms_, this->level_black_, this->level_white_, this->wb_[0],
                this->wb_[1], this->wb_[2], this->video_gamma_, this->inner_mix_ * 100.0f);
  ESP_LOGCONFIG(TAG, "  Dim on dark centre: %.0f %%", this->inner_dim_ * 100.0f);
#ifdef HDMI_SYNCBOX_VIDEO
  ESP_LOGCONFIG(TAG, "  SPI thread: %s", this->spi_started_ ? "running" : "NOT running");
#endif
}

void SyncBox::set_enable(bool on) {
  if (this->enable_pin_ != nullptr)
    this->enable_pin_->digital_write(on);
  this->enabled_ = on;
}

void SyncBox::set_mode(SyncBoxMode mode) {
  if (mode == this->mode_)
    return;
  this->mode_ = mode;
  if (mode == MODE_VIDEO)
    this->hello_.arm();
  this->raw_activity_.reset();
  this->udp_cadence_ = {};
}

bool SyncBox::uses_animation() const {
  return this->mode_ == MODE_LIGHT && this->light_ != nullptr && this->light_->is_effect_active();
}

bool SyncBox::uses_manual_light() const {
  return this->mode_ == MODE_LIGHT ? !this->uses_animation() : this->source_ == AmbilightSource::MANUAL;
}

bool SyncBox::uses_output_dithering() const {
  return this->dithering_available_ && this->light_->get_dithering() &&
         (!this->uses_manual_light() || this->light_->is_transitioning());
}

const char *SyncBox::get_source() const {
  if (this->light_ == nullptr || !this->light_->is_on())
    return "Off";
  if (this->mode_ != MODE_VIDEO)
    return this->light_->is_effect_active() ? "Effect" : "Light";
  if (this->source_ == AmbilightSource::UDP)
    return "HyperHDR / UDP";
  if (this->source_ == AmbilightSource::HDMI)
    return "HDMI";
  return "Light (Ambilight standby)";
}

void SyncBox::open_raw_socket_(uint32_t now) {
  if (this->raw_open_attempted_ && now - this->raw_retry_ms_ < 5000)
    return;
  this->raw_open_attempted_ = true;
  this->raw_retry_ms_ = now;
  struct sockaddr_storage address {};
  auto *addr = reinterpret_cast<struct sockaddr *>(&address);
  const auto len = socket::set_sockaddr(addr, sizeof(address), "0.0.0.0", this->raw_port_);
  auto sock = socket::socket(AF_INET, SOCK_DGRAM, IPPROTO_UDP);
  if (!sock || len == 0 || sock->setblocking(false) < 0 || sock->bind(addr, len) < 0) {
    ESP_LOGW(TAG, "Cannot listen for raw RGB UDP on port %u; will retry", this->raw_port_);
    return;
  }
  this->raw_socket_ = std::move(sock);
}

bool SyncBox::poll_raw_(uint32_t now) {
  if (!this->raw_socket_)
    this->open_raw_socket_(now);
  const bool accept = this->mode_ == MODE_VIDEO && this->light_ != nullptr && this->light_->is_requested_on();
  if (accept) {
    const bool was_active = this->raw_activity_.active();
    this->raw_activity_.expire(now, this->raw_timeout_ms_);
    if (was_active && !this->raw_activity_.active())
      this->udp_cadence_ = {};
  } else {
    this->raw_activity_.reset();
  }
  uint32_t received = 0;

  // An extra byte detects oversize datagrams even when recv truncates them.
  // Limit each pass so UDP cannot monopolize the strip's main loop.
  for (unsigned attempt = 0; this->raw_socket_ && attempt < 12; ++attempt) {
    const auto size = this->raw_socket_->read(this->raw_packet_.data(), this->raw_packet_.size());
    if (size < 0)
      break;
    if (!accept || static_cast<size_t>(size) != this->raw_rgb_.size())
      continue;

    std::copy_n(this->raw_packet_.begin(), this->raw_rgb_.size(), this->raw_rgb_.begin());
    this->raw_activity_.packet(now);
    ++received;
  }
  if (received != 0)
    this->udp_cadence_.observe_udp(strip_wire_micros(), received);
  return received != 0;
}

bool SyncBox::update_source_() {
  const bool test = this->testing_colour();  // Works without a console.
  const auto next = select_ambilight_source(this->mode_ == MODE_VIDEO, test || (this->signal_ && this->hdmi_target_ready_),
                                             !test && this->raw_activity_.active());
  if (next == this->source_)
    return false;

  this->source_ = next;
  this->output_active_ = false;
  if (this->light_ != nullptr && this->light_->is_on())
    this->light_->begin_source_transition(this->uses_animation() ? 0
                                          : next == AmbilightSource::MANUAL && this->mode_ == MODE_VIDEO
                                              ? LOST_FADE_US
                                              : this->source_transition_us_);
  return true;
}

void SyncBox::start_strip_timer_(uint32_t period_us) {
#if defined(USE_LIBRETINY_VARIANT_BK7238) && !CFG_SUPPORT_BLE
  const InterruptLock lock;
  // Preserve the prescaler shared with the RTOS timer and leave an occupied channel alone.
  constexpr uint32_t busy_or_prescaled =
      (1U << STRIP_TIMER_CHANNEL) | (TIMERCTLA_CLKDIV_MASK << TIMERCTLA_CLKDIV_POSI);
  if ((REG_READ(TIMER0_2_CTL) & busy_or_prescaled) != 0)
    return;
  timer_param_t config{};
  config.channel = STRIP_TIMER_CHANNEL;
  config.div = 1;
  config.period = period_us;
  config.t_Int_Handler = strip_timer_tick;
  this->strip_timer_running_ = bk_timer_ctrl(CMD_TIMER_INIT_PARAM_US, &config) == BK_TIMER_SUCCESS;
  if (this->strip_timer_running_) {
#if CFG_GENERAL_DMA
    this->strip_worker_enabled_ = strip_worker_task != nullptr && this->strip_dma_ready_;
#endif
    uint32_t channel = STRIP_TIMER_CHANNEL;
    bk_timer_ctrl(CMD_TIMER_UNIT_ENABLE, &channel);
  }
#else
  (void) period_us;
#endif
}

void SyncBox::stop_strip_timer_() {
  this->cancel_strip_queue_();
#if defined(USE_LIBRETINY_VARIANT_BK7238) && !CFG_SUPPORT_BLE
  if (this->strip_timer_running_) {
    uint32_t channel = STRIP_TIMER_CHANNEL;
    bk_timer_ctrl(CMD_TIMER_UNIT_DISABLE, &channel);
    this->strip_timer_running_ = false;
  }
#endif
}

bool SyncBox::update_strip_clock_() {
  if (this->light_ != nullptr)
    this->light_->update_transition_default();
  const bool smooth = this->source_ != AmbilightSource::MANUAL &&
                      this->smoothing_ms_ > 0.0f;
  const bool active = this->light_ != nullptr && this->light_->is_on() &&
                      (this->uses_output_dithering() || smooth ||
                       (this->interpolation_ && this->source_ != AmbilightSource::MANUAL));
  const uint32_t period = active ? (1000000U + this->render_rate_hz_ / 2) / this->render_rate_hz_ : 0;
  if (period == this->strip_output_period_us_ && (!this->strip_worker_enabled_ || this->strip_dma_ready_))
    return false;

  this->stop_strip_timer_();
  this->strip_output_period_us_ = period;
  if (period != 0) {
    this->next_output_us_ = micros();
    this->start_strip_timer_(period);
  }
  return true;
}

bool SyncBox::strip_output_due_(uint32_t now, bool first) {
  if (this->strip_output_period_us_ == 0)
    return true;
#if defined(USE_LIBRETINY_VARIANT_BK7238) && !CFG_SUPPORT_BLE
  if (this->strip_timer_running_) {
    const uint32_t tick = strip_timer_ticks;
    const bool due = first || tick != this->strip_timer_tick_seen_;
    // A delayed loop uses the newest tick once, without replaying missed writes.
    this->strip_timer_tick_seen_ = tick;
    return due;
  }
#endif
  if (static_cast<int32_t>(now - this->next_output_us_) < 0)
    return false;
  const uint32_t period_us = this->strip_output_period_us_;
  this->next_output_us_ += ((now - this->next_output_us_) / period_us + 1) * period_us;
  return true;
}

void SyncBox::render_output_(bool clock_changed) {
  if (this->light_ == nullptr || !this->light_->is_on()) {
    this->output_active_ = false;
    this->hello_.arm();
    return;
  }

  const uint32_t now = micros();
  const bool first = !this->output_active_;
  const bool force = first || clock_changed;
  if (!this->strip_output_due_(now, force))
    return;
  this->output_active_ = true;

  if (this->uses_animation()) {
    this->light_->render_animation();
    return;
  }

  // Following a screen that shows nothing (empty HDMI input, console off): dark, not the last plain colour.
  const auto color = idle_color(this->mode_ == MODE_VIDEO, this->light_->normal_color(), this->hello_.level(millis()));
  for (size_t i = 0; i < this->aux_levels_.size(); i += 3)
    std::copy(color.begin(), color.end(), this->aux_levels_.begin() + i);
  this->light_->push_video_f(this->aux_levels_.data(), this->total_segments(), force);
}

uint32_t SyncBox::input_frame_period_() const {
  if (this->source_ == AmbilightSource::HDMI)
    return this->hdmi_cadence_.period();
  return this->source_ == AmbilightSource::UDP ? this->udp_cadence_.period() : 0U;
}

void SyncBox::set_dithering(bool enabled) {
  enabled = enabled && this->dithering_available_;
  if (this->light_ == nullptr || this->light_->get_dithering() == enabled)
    return;
  this->light_->set_dithering(enabled);
  // Smoothing can keep the worker running even when dithering changes.
  if (this->light_->is_on())
    this->light_->refresh();
}

void SyncBox::set_interpolation(bool enabled) {
  enabled = enabled && this->interpolation_available_;
  if (this->interpolation_ == enabled)
    return;
  this->interpolation_ = enabled;
  if (this->light_ != nullptr && this->source_ != AmbilightSource::MANUAL)
    this->light_->refresh();
}

uint32_t SyncBox::interpolation_period() const {
  const uint32_t glide = this->source_ == AmbilightSource::HDMI ? this->glide_us_ : 0U;
  const uint32_t period =
      this->interpolation_ ? std::max(fade_us(this->input_frame_period_(), this->smoothing_ms_), glide) : 0U;
  constexpr uint32_t FAST_CUT_PERIOD_US = 8000U;
  if (this->scene_cut_frame_ && period > FAST_CUT_PERIOD_US)
    return period - static_cast<uint32_t>((period - FAST_CUT_PERIOD_US) * this->cut_boost_ + 0.5f);
  return period;
}

uint32_t SyncBox::output_smoothing_us() const {
  if (this->source_ == AmbilightSource::MANUAL || this->first_video_frame_)
    return 0;
  float smoothing_us = this->smoothing_ms_ * 1000.0f;
  if (this->scene_cut_frame_)
    smoothing_us *= 1.0f - this->cut_boost_;
  return static_cast<uint32_t>(smoothing_us + 0.5f);
}

void SyncBox::apply_color_tuning_(float &r, float &g, float &b, float saturation, float keep_hue) const {
  const float gray = (r + g + b) / 3.0f;
  if (keep_hue > 0.0f) {
    // Clipping one channel would shift the hue, skin tones towards red: limit the boost instead.
    const float top = std::max(r, std::max(g, b)) - gray;
    if (saturation > 1.0f && top > 0.0f) {
      const float limit = std::max(1.0f, (255.0f - gray) / top);
      if (saturation > limit)
        saturation += (limit - saturation) * keep_hue;
    }
  }
  r = clamp(gray + (r - gray) * saturation, 0.0f, 255.0f);
  g = clamp(gray + (g - gray) * saturation, 0.0f, 255.0f);
  b = clamp(gray + (b - gray) * saturation, 0.0f, 255.0f);
  // Last: this corrects the LEDs, and more saturation must not undo it.
  if (this->cmix_on_)
    this->apply_cmix_(r, g, b);
}

void SyncBox::prepare_udp_frame_() {
  if (this->lut_dirty_)
    this->rebuild_lut_();
  // UDP zones already follow the strip. Resolve channel positions once per frame
  // so calibration still addresses logical R, G and B.
  uint8_t pos[3]{};
  for (uint8_t i = 0; i < 3; ++i)
    pos[this->order_[i]] = i;
  for (size_t i = 0; i < this->raw_rgb_.size(); i += 3) {
    float r = this->lutf_[0][this->raw_rgb_[i + pos[0]]];
    float g = this->lutf_[1][this->raw_rgb_[i + pos[1]]];
    float b = this->lutf_[2][this->raw_rgb_[i + pos[2]]];
    this->apply_color_tuning_(r, g, b, this->saturation_);
    this->udp_levels_[i] = r;
    this->udp_levels_[i + 1] = g;
    this->udp_levels_[i + 2] = b;
  }
}

void SyncBox::publish_video_target_(bool source_changed) {
  if (this->light_ == nullptr || !this->light_->is_on())
    return;
  const bool hdmi = this->source_ == AmbilightSource::HDMI;
  const auto &levels = hdmi ? this->hdmi_levels_ : this->udp_levels_;
  this->first_video_frame_ = source_changed;
  this->scene_cut_frame_ = this->scene_cut_.observe(levels, source_changed, this->cut_detection_);
  // Scene cuts are found in the untouched levels above.
  auto &out = this->steady_levels_;
  out = levels;
  this->steady_.apply(out, source_changed || !this->steady_on_ || !hdmi);
  this->last_levels_ = this->aux_levels_;
  const float power = this->power_ * (hdmi && this->auto_power_on_ ? this->auto_power_.update(out, millis()) : 1.0f);
  for (size_t i = 0; i + 2 < out.size(); i += 3) {
    const float gain = this->video_brightness_ * power_gain(power, std::max({out[i], out[i + 1], out[i + 2]}));
    for (size_t c = i; c < i + 3; ++c)
      this->aux_levels_[c] = out[c] * gain;
  }
  this->glide_us_ = hdmi && !source_changed && !this->scene_cut_frame_
                        ? glide_us(this->last_levels_, this->aux_levels_, this->input_frame_period_())
                        : 0U;
  this->light_->push_video_f(this->aux_levels_.data(), this->total_segments(), source_changed);
  if (this->scene_cut_frame_)
    ESP_LOGI(TAG, "Ambilight cut detected (%s)", hdmi ? "HDMI" : "UDP RAW");
}

int SyncBox::place_of(size_t zone) const {
  if (zone >= 32 || (this->lit_zones_ & (1UL << zone)) == 0)
    return -1;
  const int position = __builtin_popcount(this->lit_zones_ & ((1UL << zone) - 1));
  // Whichever side the cable is on.
  return this->clockwise_ ? position : this->lit_count() - 1 - position;
}

Color SyncBox::progress_color(size_t zone, float done, Progress state) const {
  const int place = this->place_of(zone), count = this->lit_count();
  if (place < 0)
    return Color::BLACK;
  const float level = state == LOADING ? 0.7f * bar_level(done, place, count) : 0.7f;  // Blocks not reached yet stay off.
  const Color c = state == LOADING ? Color(10, 132, 255) : state == LOADED ? Color(0, 255, 60) : Color(255, 0, 0);
  return Color((uint8_t) (c.r * level), (uint8_t) (c.g * level), (uint8_t) (c.b * level));
}

void SyncBox::show_progress(float done, Progress state) {
  this->progress_on_ = true;
  this->progress_ms_ = millis();
  std::vector<uint8_t> rgb(this->total_segments() * 3U, 0);
  for (size_t i = 0; i < this->total_segments(); i++) {
    const Color c = this->progress_color(i, done, state);
    rgb[i * 3] = c.r;
    rgb[i * 3 + 1] = c.g;
    rgb[i * 3 + 2] = c.b;
  }
  this->transmit(rgb.data(), this->total_segments(), true);
}

void SyncBox::end_progress() {
  this->progress_on_ = false;
  // show_progress() stopped the strip task. A new clock starts it again; otherwise fades would stay coarser until the next mode change.
  this->stop_strip_timer_();
  this->strip_output_period_us_ = 0;
  if (this->light_ != nullptr && this->light_->is_on()) {
    this->output_active_ = false;
    this->light_->refresh();
  } else {
    const std::vector<uint8_t> dark(this->total_segments() * 3U, 0);
    this->transmit(dark.data(), this->total_segments(), false);
  }
}

void SyncBox::publish_test_colour_(bool source_changed) {
  static const uint8_t COLOURS[5][3] = {{255, 255, 255}, {110, 110, 110}, {255, 0, 0}, {0, 255, 0}, {0, 0, 255}};
  if (this->light_ == nullptr || !this->light_->is_on())
    return;
  if (this->lut_dirty_)
    this->rebuild_lut_();
  const uint8_t *c = COLOURS[std::min<uint8_t>(this->test_colour_, 5) - 1];
  float rgb[3] = {this->lutf_[0][c[0]], this->lutf_[1][c[1]], this->lutf_[2][c[2]]};
  this->apply_color_tuning_(rgb[0], rgb[1], rgb[2], 1.0f);
  for (size_t i = 0; i < this->aux_levels_.size(); ++i)
    this->aux_levels_[i] = rgb[i % 3];
  this->test_colour_sent_ms_ = millis();
  this->scene_cut_frame_ = false;
  this->glide_us_ = 0;
  this->first_video_frame_ = source_changed;
  this->light_->push_video_f(this->aux_levels_.data(), this->total_segments(), source_changed);
}

void SyncBox::build_sequence_() {
  // Walk along the strip: up one side, across the top, down the other side.
  // A zone belongs to the side that holds its centre.
  const float zone = this->strip_cm_ / this->strip_zones_;
  const float w = this->width_cm_, h = this->height_cm_;
  uint32_t lit = 0;
  this->seq_.clear();
  for (uint8_t i = 0; i < this->strip_zones_; i++) {
    const float a = this->start_cm_ + i * zone, b = a + zone, mid = (a + b) / 2;
    if (mid >= 2 * h + w)
      break;
    Segment seg{SIDE_LEFT, 1, 1};
    if (mid < 0) {  // Below the bottom corner: keep the slot, stay dark.
      this->seq_.push_back(seg);
      continue;
    }
    float lo, hi;
    if (mid < h) {
      lo = 1 - b / h;
      hi = 1 - a / h;
    } else if (mid < h + w) {
      seg.side = SIDE_TOP;
      lo = (a - h) / w;
      hi = (b - h) / w;
    } else {
      seg.side = SIDE_RIGHT;
      lo = (a - h - w) / h;
      hi = (b - h - w) / h;
    }
    if (!this->clockwise_) {  // Cable on the right: mirror the path.
      if (seg.side == SIDE_TOP) {
        const float t = lo;
        lo = 1 - hi;
        hi = 1 - t;
      } else {
        seg.side = seg.side == SIDE_LEFT ? SIDE_RIGHT : SIDE_LEFT;
      }
    }
    seg.t0 = std::max(lo, 0.0f);
    seg.t1 = std::min(hi, 1.0f);
    this->seq_.push_back(seg);
    lit |= 1UL << i;
  }
  this->lit_zones_ = lit & ~this->zones_off_;
  // Forget the colours of removed zones, or has_picture() would keep seeing them.
  const size_t used = this->seq_.size() * 3;
  if (used < this->hdmi_levels_.size())
    std::fill(this->hdmi_levels_.begin() + used, this->hdmi_levels_.end(), 0.0f);
}

void SyncBox::refresh_light_() {
  if (this->light_->is_on())
    this->light_->refresh();
}

void SyncBox::layout_changed_() {
  this->build_sequence_();
  if (this->light_ != nullptr && this->light_->is_on())
    this->light_->refresh();
}

std::string SyncBox::picture_stats() const {
  static const char *const VERDICTS[] = {"ignored", "doubt", "SDR", "HDR"};
  const auto &d = this->hdr_detector_;
  char buf[96];
  snprintf(buf, sizeof(buf), "peak %u,%u,%u wide %u vivid %u,%u,%u looks %s, auto %s", d.peak[0], d.peak[1], d.peak[2],
           d.wide, d.vivid[0], d.vivid[1], d.vivid[2], VERDICTS[d.verdict], d.hdr() ? "HDR" : "SDR");
  return buf;
}

std::string SyncBox::follow_delay() {
  char buf[128];
  const uint32_t mean = this->delay_count_ == 0 ? 0 : this->delay_sum_us_ / this->delay_count_;
  snprintf(buf, sizeof(buf), "%u pictures, mean %.1f ms, max %.1f ms, loop %.1f ms, work %.1f ms, black %u, lost %u",
           (unsigned) this->delay_count_, mean / 1000.0f, this->delay_max_us_ / 1000.0f, this->loop_gap_us_ / 1000.0f,
           this->delay_count_ == 0 ? 0.0f : this->work_sum_us_ / 1000.0f / this->delay_count_, (unsigned) this->black_count_,
           (unsigned) (this->frames_partial_ + this->frames_dropped_));
  this->work_sum_us_ = this->black_count_ = 0;
  this->delay_sum_us_ = this->delay_max_us_ = this->delay_count_ = this->loop_gap_us_ = 0;
  return buf;
}

std::string SyncBox::spi_probe() const {
  char buf[160];
  const uint8_t *e = this->probe_edge_, *o = this->probe_other_;
  snprintf(buf, sizeof(buf),
           "full %u short %u (%u B) long %u (%u B) first %02X%02X%02X%02X%02X%02X%02X%02X last "
           "%02X%02X%02X%02X%02X%02X%02X%02X other %02X%02X%02X%02X%02X%02X%02X%02X",
           (unsigned) this->probe_full_, (unsigned) this->probe_short_, this->probe_short_len_,
           (unsigned) this->probe_long_, this->probe_long_len_, e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8],
           e[9], e[10], e[11], e[12], e[13], e[14], e[15], o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7]);
  return buf;
}

std::string SyncBox::spi_messages() const {
  char buf[48];
  std::string out;
  for (uint32_t i = 0; i < 4; i++) {  // Oldest first.
    const ProbeMessage &m = this->probe_messages_[(this->probe_short_ + i) % 4];
    if (m.ms == 0)
      continue;
    int n = snprintf(buf, sizeof(buf), "%s%u:", out.empty() ? "" : " ", (unsigned) (m.ms / 1000));
    for (uint8_t byte : m.bytes)
      n += snprintf(buf + n, sizeof(buf) - n, "%02X", byte);
    out += buf;
  }
  return out;
}

bool SyncBox::has_picture() const {
  if (this->raw_activity_.active())
    return true;
  return this->signal_ && std::any_of(this->hdmi_levels_.begin(), this->hdmi_levels_.end(),
                                      [](float level) { return level > 6.0f; });
}

Color SyncBox::test_color(size_t zone) const {
  static constexpr uint8_t MARKS = 29;
  if (this->test_block_ != 0 && this->test_block_ != MARKS)
    return zone + 1 == this->test_block_ ? Color(255, 255, 255) : Color::BLACK;
  if (zone >= this->seq_.size())
    return Color::BLACK;
  // Left blue, top green, right red; white on both sides of the top corners.
  const uint8_t side = this->seq_[zone].side;
  // Slots below the bottom corner are not on the path and stay dark.
  const auto on_path = [this](size_t i) { return this->seq_[i].t1 > this->seq_[i].t0; };
  if (!on_path(zone))
    return Color::BLACK;
  if (this->test_block_ == MARKS) {
    // Middle of the top edge: two blocks when it falls close to a joint.
    const float middle =
        (this->height_cm_ + this->width_cm_ / 2 - this->start_cm_) * this->strip_zones_ / this->strip_cm_;
    const int joint = (int) floorf(middle + 0.5f), z = (int) zone;
    if (fabsf(middle - joint) < 0.25f ? z == joint - 1 || z == joint : z == (int) floorf(middle))
      return Color(0, 255, 0);
  }
  const bool corner = (zone > 0 && on_path(zone - 1) && this->seq_[zone - 1].side != side) ||
                      (zone + 1 < this->seq_.size() && this->seq_[zone + 1].side != side);
  if (corner)
    return Color(255, 255, 255);
  if (this->test_block_ == MARKS) {
    const bool first = zone == 0 || !on_path(zone - 1);
    if (!first && zone + 1 != this->seq_.size())
      return Color::BLACK;
  }
  return side == SIDE_LEFT ? Color(0, 0, 255) : side == SIDE_TOP ? Color(0, 255, 0) : Color(255, 0, 0);
}

void SyncBox::set_zones_off(uint8_t half, uint32_t bits) {
  const uint8_t shift = half ? 14 : 0;
  this->zones_off_ = (this->zones_off_ & ~(0x3FFFUL << shift)) | ((bits & 0x3FFFUL) << shift);
  this->layout_changed_();
}

void SyncBox::setup_strip_dma_() {
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
  if ((REG_READ(GENER_DMA4_REG20_CONF) & GDMA_X_DMA_EN) != 0) {
    ESP_LOGW(TAG, "Strip DMA channel is busy; using CPU transmission");
    return;
  }
  strip_dma_done = xSemaphoreCreateBinaryStatic(&strip_dma_done_storage);
  GDMACFG_TPYES_ST config{};
  config.channel = STRIP_DMA_CHANNEL;
  // The encoded frame is word-aligned, with four UART symbols per source word.
  config.srcdat_width = 32;
  config.dstdat_width = 8;
  config.srcptr_incr = 1;
  config.dst_start_addr = reinterpret_cast<void *>(UART2_FIFO_PORT_REG);
  config.src_module = GDMA_X_SRC_DTCM_RD_REQ;
  config.dst_module = GDMA_X_DST_UART2_TX_REQ;
  config.fin_handler = strip_dma_finished;
  gdma_ctrl(CMD_GDMA_CFG_TYPE4, &config);

  GDMA_CFG_ST channel{};
  channel.channel = STRIP_DMA_CHANNEL;
  gdma_ctrl(CMD_GDMA_CFG_WORK_MODE, &channel);
  gdma_ctrl(CMD_GDMA_CFG_SRCADDR_LOOP, &channel);
  this->strip_dma_ready_ = true;
#if !CFG_SUPPORT_BLE
  const size_t strip_channels = this->total_segments() * 3U;
  this->tx_buf_.reserve(strip_channels * 8U);
  this->strip_pending_levels_.reserve(strip_channels);
  this->strip_sent_colors_.reserve(strip_channels);
  this->strip_report_colors_.reserve(strip_channels);
  strip_wire_mutex = xSemaphoreCreateMutexStatic(&strip_wire_mutex_storage);
  const UBaseType_t priority = std::min<UBaseType_t>(uxTaskPriorityGet(nullptr) + 1U, configMAX_PRIORITIES - 1);
  if (xTaskCreate([](void *box) { static_cast<SyncBox *>(box)->strip_worker_loop_(); }, "hdmi_sync_tx", 768, this,
                  priority, &strip_worker_task) != pdPASS)
    ESP_LOGW(TAG, "Could not start strip output task; using main-loop transmission");
#endif
#endif
}

bool SyncBox::write_strip_dma_(const uint8_t *frame, size_t bytes) {
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
  if (!this->strip_dma_ready_)
    return false;

  GDMA_CFG_ST channel{};
  channel.channel = STRIP_DMA_CHANNEL;
  xSemaphoreTake(strip_dma_done, 0);
  gdma_ctrl(CMD_GDMA_CLR_FIN_INT_STATUS, &channel);
  channel.param = reinterpret_cast<uintptr_t>(frame);
  gdma_ctrl(CMD_GDMA_SET_SRC_START_ADDR, &channel);
  channel.param = bytes;
  gdma_ctrl(CMD_GDMA_SET_TRANS_LENGTH, &channel);
  channel.param = 1;
  gdma_ctrl(CMD_GDMA_SET_DMA_ENABLE, &channel);

  // Keep the frame buffer and power state valid until DMA has fed the UART.
  // The main task sleeps here; interrupts and the other tasks can keep running.
  const uint32_t wire_ms = (bytes * 8000U + UART_BAUD - 1) / UART_BAUD;
  if (xSemaphoreTake(strip_dma_done, pdMS_TO_TICKS(wire_ms + 6U)) == pdTRUE)
    return true;

  const bool transferred = (REG_READ(GENER_DMA4_REG20_CONF) & GDMA_X_DMA_EN) == 0;
  channel.param = 0;
  gdma_ctrl(CMD_GDMA_SET_DMA_ENABLE, &channel);
  gdma_ctrl(CMD_GDMA_CFG_FIN_INT_ENABLE, &channel);
  gdma_ctrl(CMD_GDMA_CLR_FIN_INT_STATUS, &channel);
  this->strip_dma_ready_ = false;
  ESP_LOGW(TAG, "Strip DMA completion timed out; using CPU transmission");
  if (transferred)
    return true;

  // A partial frame must end with a complete latch gap before the CPU retries it.
  wait_strip_uart_fifo();
  delayMicroseconds(this->reset_us_ + 3);
#else
  (void) frame;
  (void) bytes;
#endif
  return false;
}

void SyncBox::cancel_strip_queue_() {
  const InterruptLock lock;
  if (!this->strip_worker_enabled_)
    return;
  this->strip_worker_enabled_ = false;
  this->strip_frame_pending_ = false;
  this->strip_frame_force_ = false;
  this->strip_worker_generation_++;
}

void SyncBox::queue_strip_levels(std::vector<uint16_t> &levels, uint32_t interpolation_us, uint32_t smoothing_us,
                                  bool dither, bool force) {
  if (!this->enabled_) {
    this->set_enable(true);
    delayMicroseconds(2000);
  }
  const InterruptLock lock;
  this->strip_pending_levels_.swap(levels);
  this->strip_frame_duration_ = interpolation_us;
  this->strip_frame_smoothing_us_ = smoothing_us;
  this->strip_frame_dither_ = dither;
  this->strip_frame_pending_ = true;
  this->strip_frame_force_ |= force;
}

bool SyncBox::copy_worker_output(std::vector<float> &levels) const {
  const InterruptLock lock;
  if (!this->last_output_from_worker_)
    return false;
  const auto &colors = this->strip_colors_pending_ ? this->strip_sent_colors_ : this->strip_report_colors_;
  if (colors.size() != levels.size())
    return false;
  std::copy(colors.begin(), colors.end(), levels.begin());
  return true;
}

void SyncBox::strip_worker_loop_() {
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
  std::vector<uint16_t> levels;
  StripTransition transition;
  std::vector<int8_t> errors;
  std::vector<uint8_t> colors, frame, report;
  const size_t channels = this->total_segments() * 3U;
  levels.reserve(channels);
  transition.reserve(channels);
  errors.reserve(channels);
  colors.reserve(channels);
  frame.reserve(channels * 8U);
  report.reserve(channels);
  uint32_t generation = 0;
  bool dither = false;

  while (true) {
    ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
    bool force = false, retarget = false;
    uint32_t interpolation_us = 0, smoothing_us = 0;
    {
      const InterruptLock lock;
      if (!this->strip_worker_enabled_)
        continue;
      if (generation != this->strip_worker_generation_) {
        generation = this->strip_worker_generation_;
        transition.reset();
        errors.clear();
      }
      if (this->strip_frame_pending_) {
        levels.swap(this->strip_pending_levels_);
        interpolation_us = this->strip_frame_duration_;
        smoothing_us = this->strip_frame_smoothing_us_;
        dither = this->strip_frame_dither_;
        retarget = true;
        this->strip_frame_pending_ = false;
        force = this->strip_frame_force_;
        this->strip_frame_force_ = false;
      }
    }
    const uint32_t now = strip_wire_micros();
    if (retarget)
      transition.retarget(levels, now, interpolation_us, smoothing_us);
    else
      transition.advance(now);
    if (transition.size() == 0)
      continue;
    if (errors.size() != transition.size()) {
      errors.assign(transition.size(), 0);
      colors.assign(transition.size(), 0);
      force = true;
    }
    bool changed = false;
    for (size_t i = 0; i < transition.size(); ++i) {
      const uint8_t level = strip_output_level(transition.level(i), dither, errors[i]);
      changed |= colors[i] != level;
      colors[i] = level;
    }
    if (!force && !changed)
      continue;

    this->encode_strip_frame_(colors.data(), colors.size(), frame);
    xSemaphoreTake(strip_wire_mutex, portMAX_DELAY);
    bool current;
    {
      const InterruptLock lock;
      current = this->strip_worker_enabled_ && generation == this->strip_worker_generation_;
    }
    if (current) {
      this->write_strip_frame_(frame.data(), frame.size());
      report = colors;
      const InterruptLock lock;
      if (generation == this->strip_worker_generation_) {
        this->strip_sent_colors_.swap(report);
        this->strip_colors_pending_ = true;
        this->last_output_from_worker_ = true;
      }
    }
    xSemaphoreGive(strip_wire_mutex);
  }
#endif
}

void SyncBox::consume_strip_output_() {
  {
    const InterruptLock lock;
    if (!this->strip_colors_pending_)
      return;
    this->strip_sent_colors_.swap(this->strip_report_colors_);
    this->strip_colors_pending_ = false;
  }
  this->update_average_(this->strip_report_colors_.data(), this->strip_report_colors_.size() / 3U, true);
}

void SyncBox::encode_strip_frame_(const uint8_t *rgb, size_t channels, std::vector<uint8_t> &frame) const {
  // Black tail for the surplus strip behind the TV.
  frame.assign(channels * 8U, UART_BIT0);
  size_t offset = 0;
  const uint32_t lit = this->lit_zones_;
  // Keep a large all-white layout within the 12 V 1.5 A supply.
  uint32_t load = 0;
  for (size_t i = 0; i < channels; i++)
    if (lit & (1UL << (i / 3)))
      load += rgb[i];
  const uint32_t scale = strip_power_scale(load);
  for (size_t i = 0; i < channels; i += 3) {
    if (!(lit & (1UL << (i / 3)))) {
      offset += 24;
      continue;
    }
    for (uint8_t channel : this->order_) {
      const uint8_t color = (rgb[i + channel] * scale) >> 8;
      for (int bit = 7; bit >= 0; --bit)
        frame[offset++] = (color & (1U << bit)) ? UART_BIT1 : UART_BIT0;
    }
  }
}

void SyncBox::write_strip_frame_(const uint8_t *frame, size_t bytes) {
  const int32_t since = static_cast<int32_t>(strip_wire_micros() - this->last_tx_end_us_);
  if (since < static_cast<int32_t>(this->reset_us_))
    delayMicroseconds(this->reset_us_ - std::max<int32_t>(since, 0) + 1U);

  if (this->write_strip_dma_(frame, bytes)) {
    wait_strip_uart_fifo();
  } else {
    const InterruptLock lock;
    Serial2.write(frame, bytes);
    wait_strip_uart_fifo();
  }
  delayMicroseconds(3);
  this->last_tx_end_us_ = strip_wire_micros();
  this->last_tx_ms_ = millis();
  this->frames_out_ = this->frames_out_ + 1U;
}

void SyncBox::transmit(const uint8_t *rgb, size_t num_leds, bool light_on) {
  if (!this->uart_ready_ || num_leds == 0)
    return;

  this->cancel_strip_queue_();
  {
    const InterruptLock lock;
    this->strip_colors_pending_ = false;
    this->last_output_from_worker_ = false;
  }
  if (!light_on)
    this->output_active_ = false;

  if (light_on && !this->enabled_) {
    this->set_enable(true);
    delayMicroseconds(2000);
  }

  this->encode_strip_frame_(rgb, num_leds * 3U, this->tx_buf_);
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
  if (strip_worker_task != nullptr)
    xSemaphoreTake(strip_wire_mutex, portMAX_DELAY);
#endif
  this->write_strip_frame_(this->tx_buf_.data(), this->tx_buf_.size());
#if defined(USE_LIBRETINY_VARIANT_BK7238) && CFG_GENERAL_DMA
  if (strip_worker_task != nullptr)
    xSemaphoreGive(strip_wire_mutex);
#endif
  this->update_average_(rgb, num_leds, light_on);

  if (!light_on && this->enabled_)
    this->set_enable(false);
}

void SyncBox::loop() {
  const uint32_t loop_us = strip_wire_micros();
  if (this->loop_last_us_ != 0)
    this->loop_gap_us_ = std::max(this->loop_gap_us_, loop_us - this->loop_last_us_);
  this->loop_last_us_ = loop_us;
  const uint32_t now = millis();
  const bool received_udp_frame = this->poll_raw_(now);
  bool received_hdmi_frame = false;
#ifdef HDMI_SYNCBOX_VIDEO
  const bool udp_active = this->raw_activity_.active();
  if (this->skip_hdmi_ != udp_active) {
    this->skip_hdmi_ = udp_active;
    this->hdmi_target_ready_ = false;
    this->hdmi_cadence_ = {};
  }
  const uint32_t captures = this->frames_total_;
  const bool spi_activity = captures != this->last_hdmi_count_;
  if (spi_activity)
    this->cuts_.frames(now, captures - this->last_hdmi_count_);
  this->last_hdmi_count_ = captures;
  bool consumed_hdmi_frame;
  {
    const InterruptLock lock;
    consumed_hdmi_frame = this->frame_slot_.take();
  }
  if (consumed_hdmi_frame && !udp_active) {
    const uint8_t *end = this->frame_buf_ + size_t(this->frame_w_) * this->frame_h_ * 3;
    const bool black = std::none_of(static_cast<const uint8_t *>(this->frame_buf_), end, [](uint8_t v) { return v > 3; });
    if (this->black_hold_.skip(now, black, this->smoothing_ms_ <= 0.0f)) {
      this->black_count_++;
    } else {
      const uint32_t work_us = strip_wire_micros();
      received_hdmi_frame = this->process_frame_();
      this->work_sum_us_ += strip_wire_micros() - work_us;
      this->hdmi_target_ready_ = received_hdmi_frame;
    }
  }
  const bool sig = this->hdmi_activity_.update(now, spi_activity, true, this->signal_timeout_ms_);
  const bool signal_changed = sig != this->signal_;
  if (signal_changed) {
    this->signal_ = sig;
    if (!sig)
      this->hdmi_cadence_ = {};
    ESP_LOGD(TAG, "Signal from the video chip: %s", sig ? "present" : "none");
  }
#ifdef USE_BINARY_SENSOR
  if (this->signal_sensor_ != nullptr && (signal_changed || !this->signal_sensor_->has_state()))
    this->signal_sensor_->publish_state(sig);
#endif
  if (received_hdmi_frame)
    this->log_stats_();
  if (consumed_hdmi_frame)
    this->frame_slot_.release();
#endif
  const bool source_changed = this->update_source_();
  const bool clock_changed = this->update_strip_clock_();
  if (this->source_ == AmbilightSource::MANUAL) {
    this->render_output_(clock_changed);
  } else if (this->light_ != nullptr) {
    this->output_active_ = false;
    this->hello_.disarm();
    const bool udp = this->source_ == AmbilightSource::UDP;
    if (this->testing_colour() && (source_changed || now - this->test_colour_sent_ms_ >= 100U)) {
      this->publish_test_colour_(source_changed);
    } else if (!this->testing_colour() && (source_changed || (udp ? received_udp_frame : received_hdmi_frame))) {
      if (udp)
        this->prepare_udp_frame_();
      this->publish_video_target_(source_changed);
      if (received_hdmi_frame) {
        const uint32_t delay = strip_wire_micros() - this->hdmi_received_us_;
        this->delay_sum_us_ += delay;
        this->delay_max_us_ = std::max(this->delay_max_us_, delay);
        this->delay_count_++;
      }
    } else if (clock_changed) {
      this->light_->refresh();
    } else if (!this->uses_strip_worker() && this->strip_output_period_us_ != 0 &&
               this->strip_output_due_(micros(), false)) {
      this->light_->refresh_video_output();
    } else {
      this->light_->refresh_transition();
    }
  }
#ifdef USE_SENSOR
  if (this->input_fps_sensor_ != nullptr) {
    const uint32_t period = this->input_frame_period_();
    const bool first_estimate = period != 0 && this->input_fps_sensor_->state == 0.0f;
    if (source_changed || !this->input_fps_sensor_->has_state() || first_estimate ||
        now - this->last_input_fps_ms_ >= 10000U) {
      this->last_input_fps_ms_ = now;
      const float fps = period == 0 ? 0.0f : std::round(10000000.0f / period) * 0.1f;
      if (!this->input_fps_sensor_->has_state() || fps != this->input_fps_sensor_->state)
        this->input_fps_sensor_->publish_state(fps);
    }
  }
#endif
  this->consume_strip_output_();

  // Periodically resend static colors in case the strip lost power.
  if (this->refresh_interval_ms_ != 0 && this->light_ != nullptr && this->light_->is_on() &&
      (int32_t) (now - this->last_tx_ms_) >= (int32_t) this->refresh_interval_ms_)
    this->light_->refresh();

  const uint32_t strip_now = millis();
  const uint32_t strip_elapsed = strip_now - this->strip_stats_ms_;
  if (strip_elapsed >= 15000U) {
    const uint32_t completed = this->frames_out_;
    this->led_fps_ = (completed - this->stats_frames_out_) * 1000.0f / strip_elapsed;
    this->stats_frames_out_ = completed;
    this->strip_stats_ms_ = strip_now;
  }

  if (now - this->last_stats_ms_ >= 60000) {
    const float dt = (now - this->last_stats_ms_) / 1000.0f;
    const uint32_t fin = this->frames_total_;
    this->video_fps_ = (fin - this->stats_frames_in_) / dt;
    this->stats_frames_in_ = fin;
    this->last_stats_ms_ = now;
  }
#ifdef USE_TEXT_SENSOR
  if (this->avg_sensor_ != nullptr && this->avg_dirty_ && (uint32_t) (now - this->avg_published_ms_) >= 2000) {
    const Color c = this->avg_color_;
    const int dr = abs((int) c.r - this->avg_published_.r), dg = abs((int) c.g - this->avg_published_.g),
              db = abs((int) c.b - this->avg_published_.b);
    if (dr + dg + db >= 6 || !this->avg_sensor_->has_state()) {
      char buf[8];
      snprintf(buf, sizeof(buf), "#%02X%02X%02X", c.r, c.g, c.b);
      this->avg_sensor_->publish_state(buf);
      this->avg_published_ = c;
      this->avg_published_ms_ = now;
    }
    this->avg_dirty_ = false;
  }
#endif
}

// Rebuild both lookup tables only when calibration changes.
void SyncBox::rebuild_lut_() {
  const float span = (float) (this->level_white_ - this->level_black_);
  for (int c = 0; c < 3; c++) {
    for (int i = 0; i < 256; i++) {
      float v = ((float) i - this->level_black_) / (span > 0 ? span : 1.0f);
      v = clamp(v, 0.0f, 1.0f) * this->wb_[c];
      v = clamp(v, 0.0f, 1.0f);
      const float gm = this->video_gamma_ * this->gamma_ch_[c];
      if (gm != 1.0f)
        v = powf(v, gm);
      this->lut_[c][i] = (uint8_t) (v * 255.0f + 0.5f);
      this->lutf_[c][i] = v * 255.0f;
    }
  }
  this->lut_dirty_ = false;
}

void SyncBox::update_average_(const uint8_t *rgb, size_t num_leds, bool light_on) {
  num_leds = std::min<size_t>(num_leds, this->seq_.size());
  Color c = Color::BLACK;
  if (light_on && num_leds > 0) {
    uint32_t r = 0, g = 0, b = 0;
    for (size_t i = 0; i < num_leds; i++) {
      r += rgb[i * 3];
      g += rgb[i * 3 + 1];
      b += rgb[i * 3 + 2];
    }
    c = Color((uint8_t) (r / num_leds), (uint8_t) (g / num_leds), (uint8_t) (b / num_leds));
  }
  if (c.r != this->avg_color_.r || c.g != this->avg_color_.g || c.b != this->avg_color_.b) {
    this->avg_color_ = c;
    this->avg_dirty_ = true;
  }
}

#ifdef HDMI_SYNCBOX_VIDEO
void SyncBox::spi_task_() {
  struct spi_message msg{};
  const uint16_t stock_size = this->frame_size_;
  const uint16_t capacity = std::max(stock_size, SBG2_TRANSFER);
  uint8_t *const rx = this->rx_buf_;
  uint8_t marker = 0xA5;
  while (true) {
    marker ^= 0xFF;
    arm_transfer(rx, stock_size, capacity, marker);
    msg.send_buf = nullptr;
    msg.send_len = 0;
    msg.recv_buf = rx;
    msg.recv_len = capacity;
    bk_spi_slave_dma_xfer(&msg);
    const uint32_t received_us = strip_wire_micros();

    {
      const size_t end = transfer_length(rx, stock_size, capacity, marker);
      if (end == stock_size) {
        this->probe_full_++;
        memcpy(this->probe_edge_, rx, 8);
        memcpy(this->probe_edge_ + 8, rx + stock_size - 8, 8);
      } else {
        const bool longer = end > stock_size;
        if (!longer) {
          ProbeMessage &slot = this->probe_messages_[this->probe_short_ % 4];
          slot.ms = millis();
          memcpy(slot.bytes, rx, sizeof(slot.bytes));
        }
        (longer ? this->probe_long_ : this->probe_short_)++;
        (longer ? this->probe_long_len_ : this->probe_short_len_) = end;
        memcpy(this->probe_other_, rx, 8);
      }
    }

    const Transfer t = read_transfer(rx, stock_size, capacity, marker, this->stock_w_, this->stock_h_);
    if (t.kind == Transfer::STATUS)
      continue;
    if (t.kind == Transfer::PARTIAL) {
      this->frames_partial_++;
      continue;
    }

    // During UDP playback only track SPI activity. Do not copy or process the image.
    if (this->skip_hdmi_) {
      this->frames_total_++;
      continue;
    }
    if (!checksum_ok(t, rx)) {
      this->frames_partial_++;
      continue;
    }
    this->frames_total_++;
    const bool written = this->frame_slot_.begin_write();
    if (written) {
      memcpy(this->frame_buf_, t.pixels, t.bytes());
      this->frame_w_ = t.w;
      this->frame_h_ = t.h;
      this->frame_sbg2_ = t.sbg2;
      this->hdmi_received_us_ = received_us;
      this->frame_slot_.end_write();
      this->enable_loop_soon_any_context();
    }
    if (!written || this->frame_slot_.replaced())
      this->frames_dropped_++;
  }
}

void SyncBox::update_crop_(const uint8_t *rows, const uint8_t *cols, const uint8_t *cols_mid) {
  // Row and column peaks distinguish black bars from dim scenes.
  const int W = this->grid_w_, H = this->grid_h_;
  // Limit cropping to a quarter of the image per side.
  const int max_v = H / 4, max_h = W / 4;
  bool any_bright = false;
  for (int y = 0; y < H; y++)
    if (rows[y] >= LUM_DARK)
      any_bright = true;
  if (!any_bright)
    return;  // Preserve crop on a black screen.
  int top = 0, bot = 0, left = 0, right = 0;
  while (top <= max_v && top < H && rows[top] < LUM_BAR)
    top++;
  while (bot <= max_v && bot < H && rows[H - 1 - bot] < LUM_BAR)
    bot++;
  if (top > max_v)
    top = 0;
  if (bot > max_v)
    bot = 0;
  // The bars of a film are the same at the top and at the bottom; a dark sky or menu edge is not a bar.
  // Subtitles may light one bar: keep the crop as long as the other one is still dark.
  const int bar = this->crop_.y0;
  if (bar != 0 && bar == H - 1 - this->crop_.y1 && std::max(top, bot) == bar)
    top = bot = bar;
  else
    top = bot = std::abs(top - bot) > 1 ? 0 : std::min(top, bot);
  while (left <= max_h && left < W && cols[left] < LUM_BAR)
    left++;
  while (right <= max_h && right < W && cols[W - 1 - right] < LUM_BAR)
    right++;
  // Use the middle rows to avoid horizontal blur at the top and bottom edges.
  const auto refine = [&](int n, bool from_left) {
    if (n == 0 || n > max_h)
      return n;
    const auto at = [&](int i) { return (int) cols_mid[from_left ? i : W - 1 - i]; };
    for (int k = 0; k < 3 && n < max_h && at(n) < LUM_BAR; k++)
      n++;
    if (n < max_h && n + 1 < W && at(n) * 2 < at(n + 1))
      n++;  // Partially lit boundary column.
    return n;
  };
  left = refine(left, true);
  right = refine(right, false);
  if (left > max_h || right > max_h) {
    left = right = 0;
  } else {
    // Asymmetric dark areas may be part of the picture.
    const int d = left > right ? left - right : right - left;
    left = right = d > 1 ? 0 : std::min(left, right);
  }
  const Crop cand{(uint8_t) left, (uint8_t) top, (uint8_t) (W - 1 - right), (uint8_t) (H - 1 - bot)};
  if (cand == this->crop_) {
    this->pending_crop_ = cand;
    this->pending_count_ = 0;
    return;
  }
  if (cand == this->pending_crop_) {
    if (this->pending_count_ < 255)
      this->pending_count_++;
  } else {
    this->pending_crop_ = cand;
    this->pending_count_ = 0;
  }
  const bool grows = cand.x0 <= this->crop_.x0 && cand.x1 >= this->crop_.x1 && cand.y0 <= this->crop_.y0 &&
                     cand.y1 >= this->crop_.y1;
  if (this->pending_count_ >= (grows                          ? CROP_GROW_FRAMES
                               : this->hdr_detector_.fresh() ? CROP_FRESH_FRAMES
                                                             : CROP_SHRINK_FRAMES)) {
    this->crop_ = cand;
    ESP_LOGI(TAG, "Crop: x %u..%u, y %u..%u", cand.x0, cand.x1, cand.y0, cand.y1);
  }
}

void SyncBox::cell_range_(const Segment &zone, uint8_t &xa, uint8_t &xb, uint8_t &ya, uint8_t &yb) const {
  const uint8_t side = zone.side;
  const int cx0 = this->crop_.x0, cx1 = this->crop_.x1, cy0 = this->crop_.y0, cy1 = this->crop_.y1;
  const int cw = cx1 - cx0 + 1, ch = cy1 - cy0 + 1;
  const int d = this->depth_;
  const int off = this->side_offset_[side];

  auto span = [&zone](int base, int total, int &a, int &b) {
    a = base + (int) floorf(zone.t0 * total + 1e-4f);
    b = base + (int) ceilf(zone.t1 * total - 1e-4f) - 1;
    if (b < a)
      b = a;
  };

  int a = 0, b = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  switch (side) {
    case SIDE_LEFT:  // Bottom to top
      span(cy0, ch, a, b);
      y0 = a;
      y1 = b;
      x0 = cx0 + off;
      x1 = x0 + d - 1;
      break;
    case SIDE_TOP:  // Left to right
      span(cx0, cw, a, b);
      x0 = a;
      x1 = b;
      y0 = cy0 + off;
      y1 = y0 + d - 1;
      break;
    case SIDE_RIGHT:  // Top to bottom
      span(cy0, ch, a, b);
      y0 = a;
      y1 = b;
      x1 = cx1 - off;
      x0 = x1 - d + 1;
      break;
    default:  // Bottom, right to left
      span(cx0, cw, a, b);
      x0 = a;
      x1 = b;
      y1 = cy1 - off;
      y0 = y1 - d + 1;
      break;
  }
  const int gw = this->grid_w_ - 1, gh = this->grid_h_ - 1;
  x0 = std::clamp(x0, 0, gw);
  x1 = std::clamp(x1, 0, gw);
  y0 = std::clamp(y0, 0, gh);
  y1 = std::clamp(y1, 0, gh);
  if (x1 < x0)
    x1 = x0;
  if (y1 < y0)
    y1 = y0;
  xa = x0;
  xb = x1;
  ya = y0;
  yb = y1;
}

bool SyncBox::process_frame_() {
  if (!this->grid_detected_ || this->grid_w_ != this->frame_w_ || this->grid_h_ != this->frame_h_ ||
      this->grid_sbg2_ != this->frame_sbg2_) {
    this->grid_detected_ = true;
    this->grid_w_ = this->frame_w_;
    this->grid_h_ = this->frame_h_;
    this->grid_sbg2_ = this->frame_sbg2_;
    this->crop_ = Crop{0, 0, uint8_t(this->grid_w_ - 1), uint8_t(this->grid_h_ - 1)};
    this->pending_crop_ = this->crop_;
    this->pending_count_ = 0;
    std::fill(this->mix_v_.begin(), this->mix_v_.end(), 0.0f);
    std::fill(this->mix_d_.begin(), this->mix_d_.end(), 0.0f);
    this->hdmi_cadence_ = {};
    ESP_LOGI(TAG, "HDMI %s %ux%u", this->grid_sbg2_ ? "SBG2" : "stock", this->grid_w_, this->grid_h_);
  }
  const int W = this->grid_w_, H = this->grid_h_;
  const uint8_t *f = this->frame_buf_;
  const uint8_t ir = this->grid_sbg2_ ? 0 : this->pix_order_[0];
  const uint8_t ig = this->grid_sbg2_ ? 1 : this->pix_order_[1];
  const uint8_t ib = this->grid_sbg2_ ? 2 : this->pix_order_[2];

  if (this->letterbox_) {
    uint8_t rows[64] = {0}, cols[64] = {0}, cols_mid[64] = {0};
    // The center rows give the sharpest lateral boundaries.
    const int ym0 = H * 3 / 8, ym1 = H - 1 - H * 3 / 8;
    for (int y = 0; y < H; y++) {
      const uint8_t *p = f + y * W * 3;
      const bool mid = y >= ym0 && y <= ym1;
      uint8_t rm = 0;
      for (int x = 0; x < W; x++, p += 3) {
        const uint8_t l = std::max(p[0], std::max(p[1], p[2]));
        if (l > rm)
          rm = l;
        if (l > cols[x])
          cols[x] = l;
        if (mid && l > cols_mid[x])
          cols_mid[x] = l;
      }
      rows[y] = rm;
    }
    this->update_crop_(rows, cols, cols_mid);
  }

  if (this->lut_dirty_)
    this->rebuild_lut_();
  this->hdmi_cadence_.observe(this->hdmi_received_us_);
  if (this->hdr_detector_.observe(f, size_t(W) * H, ir, ig, ib, millis()))
    ESP_LOGI(TAG, "Picture looks like %s", this->hdr_detector_.hdr() ? "HDR" : "SDR");
  if (this->hdr_dirty_) {
    this->hdr_converter_.build(this->hdr_white_, this->hdr_contrast_);
    this->hdr_dirty_ = false;
  }
  // Fade between the two renderings instead of jumping.
  const uint32_t now_ms = millis();
  const float fade = std::min<uint32_t>(now_ms - this->hdr_blend_ms_, 250U) / HDR_FADE_MS;
  this->hdr_blend_ms_ = now_ms;
  this->hdr_blend_ = this->is_hdr() ? std::min(1.0f, this->hdr_blend_ + fade) : std::max(0.0f, this->hdr_blend_ - fade);
  const float hdr = this->hdr_blend_;
  const float saturation = this->saturation_ + (this->hdr_saturation_ - this->saturation_) * hdr;
  const float vb = this->video_brightness_;
  const size_t n = this->seq_.size();
  // In HDR a bright edge around a dark center is intended: dim it only half as much.
  const float mix = this->inner_mix_, dim = this->inner_dim_ * (1.0f - 0.5f * hdr);
  const bool mix_on = (mix > 0.0f || dim > 0.0f) && this->mix_v_.size() >= n && this->mix_d_.size() >= n;
  const auto period = this->hdmi_cadence_.period();
  const float mix_att = centre_rise(period, this->smoothing_ms_);
  for (size_t s = 0; s < n; s++) {
    uint8_t xa, xb, ya, yb;
    const Segment &zone = this->seq_[s];
    this->cell_range_(zone, xa, xb, ya, yb);
    // Weight the cells the zone only partly covers, so that 1 cm in the layout matters.
    const bool across = zone.side == SIDE_TOP || zone.side == SIDE_BOTTOM;
    const float base = across ? this->crop_.x0 : this->crop_.y0;
    const float total = across ? this->crop_.x1 - this->crop_.x0 + 1 : this->crop_.y1 - this->crop_.y0 + 1;
    const float from = base + zone.t0 * total, to = base + zone.t1 * total;
    const auto weight = [from, to](int k) -> uint32_t {
      return (uint32_t) (clamp(std::min(k + 1.0f, to) - std::max((float) k, from), 0.0f, 1.0f) * 256.0f + 0.5f);
    };
    uint32_t r = 0, g = 0, b = 0, cnt = 0;
    uint32_t light_r = 0, light_g = 0, light_b = 0;
    const HdrConverter &conv = this->hdr_converter_;
    for (int y = ya; y <= yb; y++) {
      for (int x = xa; x <= xb; x++) {
        const uint8_t *p = f + (y * W + x) * 3;
        const uint32_t w = weight(across ? x : y);
        r += w * p[ir];
        g += w * p[ig];
        b += w * p[ib];
        cnt += w;
        if (hdr > 0.0f) {
          light_r += w * conv.linear(p[ir]);
          light_g += w * conv.linear(p[ig]);
          light_b += w * conv.linear(p[ib]);
        }
      }
    }
    if (cnt == 0)
      cnt = 1;
    // Interpolate the floating-point lookup table for fractional zone averages.
    const auto lut = [this, cnt](int c, uint32_t sum) -> float {
      const float a = (float) sum / (float) cnt;
      int i = (int) a;
      if (i >= 255)
        return this->lutf_[c][255];
      const float t = a - (float) i;
      return this->lutf_[c][i] + (this->lutf_[c][i + 1] - this->lutf_[c][i]) * t;
    };
    // Untouched SDR rendering at 0, HDR rendering at 1, a mix of both while fading.
    const auto blend_hdr = [this, hdr](float &cr, float &cg, float &cb, uint32_t sr, uint32_t sg, uint32_t sb,
                                       uint32_t weight) {
      if (hdr <= 0.0f)
        return;
      float v[3];
      this->hdr_converter_.convert(sr, sg, sb, weight, v[0], v[1], v[2]);
      float *const out[3] = {&cr, &cg, &cb};
      for (int c = 0; c < 3; c++) {
        const int i = std::min((int) v[c], 254);
        const float x = this->lutf_[c][i] + (this->lutf_[c][i + 1] - this->lutf_[c][i]) * (v[c] - i);
        *out[c] += (x - *out[c]) * hdr;
      }
    };
    float fr = lut(0, r), fg = lut(1, g), fb = lut(2, b);
    blend_hdr(fr, fg, fb, light_r, light_g, light_b, cnt);
    this->apply_color_tuning_(fr, fg, fb, saturation, hdr);
    // Add only the missing light from the inner region, preserving edge detail.
    if (mix_on) {
      float &vs = this->mix_v_[s];
      uint8_t ixa = xa, ixb = xb, iya = ya, iyb = yb;
      // The centre can lift an edge to mix * (255 - knee) at most: nothing to compute for a brighter one.
      const bool useless = dim <= 0.0f && mix_att >= 1.0f && std::max(fr, std::max(fg, fb)) >= mix * (256.0f - MIX_KNEE);
      if (useless || !this->inner_range_(this->seq_[s].side, ixa, ixb, iya, iyb)) {
        vs = 0.0f;
      } else {
        uint32_t mr = 0, mg = 0, mb = 0;
        uint32_t inner_r = 0, inner_g = 0, inner_b = 0;
        for (int y = iya; y <= iyb; y++) {
          const uint8_t *p = f + (y * W + ixa) * 3;
          for (int x = ixa; x <= ixb; x++, p += 3) {
            mr += this->lut_[0][p[ir]];
            mg += this->lut_[1][p[ig]];
            mb += this->lut_[2][p[ib]];
            if (hdr > 0.0f) {
              inner_r += conv.linear(p[ir]);
              inner_g += conv.linear(p[ig]);
              inner_b += conv.linear(p[ib]);
            }
          }
        }
        const uint32_t cells = (iyb - iya + 1) * (ixb - ixa + 1);
        const float inv = 1.0f / (float) cells;
        float m_r = (float) mr * inv, m_g = (float) mg * inv, m_b = (float) mb * inv;
        blend_hdr(m_r, m_g, m_b, inner_r, inner_g, inner_b, cells);
        this->apply_color_tuning_(m_r, m_g, m_b, saturation, hdr);
        const float vm = std::max(m_r, std::max(m_g, m_b)), ve = std::max(fr, std::max(fg, fb));
        vs += (vm - vs) * mix_att;
        const float veff = vm < vs ? vm : vs;
        const float lift = mix * (veff - MIX_KNEE) - ve;
        if (lift > 0.0f) {
          const float k = lift / vm;
          fr += k * m_r;
          fg += k * m_g;
          fb += k * m_b;
        }
        // When the center is darker, reduce edge brightness without changing its hue.
        float &vd = this->mix_d_[s];
        if (vm >= vd)
          vd = vm;
        else
          vd += (vm - vd) * mix_att;
        if (dim > 0.0f && vd < ve) {
          const float k = 1.0f - dim * (ve - vd) / ve;
          fr *= k;
          fg *= k;
          fb *= k;
        }
      }
    }
    float *levels = &this->hdmi_levels_[s * 3];
    levels[0] = fr;
    levels[1] = fg;
    levels[2] = fb;
    this->seg_colors_[s] = Color((uint8_t) (fr * vb + 0.5f), (uint8_t) (fg * vb + 0.5f),
                                 (uint8_t) (fb * vb + 0.5f));
  }
  return true;
}

void SyncBox::log_stats_() {
  if ((!this->log_frames_ && !this->log_sections_) || this->frames_total_ - this->last_log_frames_ < (this->log_sections_ ? 10U : 60U))
    return;
  this->last_log_frames_ = this->frames_total_;
  const uint32_t t0 = micros();
  if (this->log_frames_) {
    const uint8_t *f = this->frame_buf_;
    ESP_LOGI(TAG,
             "frames: %u ok, %u partial, %u dropped; video %.1f fps, strip %.1f fps; bytes: %02X %02X %02X %02X "
             "%02X %02X; seg0=%02X%02X%02X; log %u us",
             (unsigned) this->frames_total_, (unsigned) this->frames_partial_, (unsigned) this->frames_dropped_,
             this->video_fps_, this->led_fps_, f[0], f[1], f[2], f[3], f[4], f[5], this->seg_colors_[0].r,
             this->seg_colors_[0].g, this->seg_colors_[0].b, (unsigned) this->log_us_);
  }
  if (this->log_sections_)
    this->log_sections_line_();
  this->log_us_ = micros() - t0;
}

// Report the sampled zones in strip order.
void SyncBox::log_sections_line_() {
  char buf[400];
  int k = 0;
  buf[0] = 0;
  static const char NAMES[4] = {'L', 'T', 'R', 'B'};
  for (size_t s = 0; s < this->seq_.size(); s++) {
    const Color c = this->seg_colors_[s];
    if (k < (int) sizeof(buf) - 10)
      k += snprintf(buf + k, sizeof(buf) - k, "%c%02X%02X%02X ", NAMES[this->seq_[s].side], c.r, c.g, c.b);
  }
  // The picture itself, to compare it with the colours above on a PC.
  const size_t bytes = std::min<size_t>(size_t(this->grid_w_) * this->grid_h_ * 3, 768);
  char hex[193];
  for (size_t at = 0; at < bytes; at += 96) {
    const size_t n = std::min<size_t>(96, bytes - at);
    for (size_t i = 0; i < n; i++)
      snprintf(hex + i * 2, 3, "%02X", this->frame_buf_[at + i]);
    ESP_LOGI(TAG, "pixels %u %u %s", (unsigned) this->frames_total_, (unsigned) at, hex);
  }
  ESP_LOGI(TAG, "sections %s crop x %u..%u y %u..%u inner %.0f%%", buf, this->crop_.x0, this->crop_.x1, this->crop_.y0,
           this->crop_.y1, this->inner_mix_ * 100.0f);
}

// Extend the edge sample toward the center along the same zone.
bool SyncBox::inner_range_(uint8_t side, uint8_t &xa, uint8_t &xb, uint8_t &ya, uint8_t &yb) const {
  const int cx0 = this->crop_.x0, cx1 = this->crop_.x1, cy0 = this->crop_.y0, cy1 = this->crop_.y1;
  const int cw = cx1 - cx0 + 1, ch = cy1 - cy0 + 1;
  int a, b;
  switch (side) {
    case SIDE_LEFT:
      a = xb + 1;
      b = cx0 + cw / 2 - 1;
      break;
    case SIDE_RIGHT:
      a = cx1 - cw / 2 + 1;
      b = xa - 1;
      break;
    case SIDE_TOP:
      a = yb + 1;
      b = cy0 + ch / 2 - 1;
      break;
    default:  // SIDE_BOTTOM
      a = cy1 - ch / 2 + 1;
      b = ya - 1;
      break;
  }
  if (b - a + 1 < MIX_MIN_CELLS)
    return false;
  if (side == SIDE_LEFT || side == SIDE_RIGHT) {
    xa = (uint8_t) a;
    xb = (uint8_t) b;
  } else {
    ya = (uint8_t) a;
    yb = (uint8_t) b;
  }
  return true;
}

#else
void SyncBox::spi_task_() {}
void SyncBox::update_crop_(const uint8_t *, const uint8_t *, const uint8_t *) {}
void SyncBox::cell_range_(const Segment &, uint8_t &xa, uint8_t &xb, uint8_t &ya, uint8_t &yb) const {
  xa = xb = ya = yb = 0;
}
bool SyncBox::process_frame_() { return false; }
void SyncBox::log_stats_() {}
void SyncBox::log_sections_line_() {}
bool SyncBox::inner_range_(uint8_t, uint8_t &, uint8_t &, uint8_t &, uint8_t &) const { return false; }
#endif

void SyncBoxLight::setup() {
  if (this->num_leds_ == 0 && this->parent_ != nullptr)
    this->num_leds_ = this->parent_->total_segments();
  if (this->num_leds_ == 0)
    this->num_leds_ = 28;
  RAMAllocator<uint8_t> allocator;
  if (!this->strip_colors_.allocate(allocator, this->num_leds_)) {
    ESP_LOGE(TAG, "Out of memory for the strip buffer");
    this->mark_failed();
    return;
  }
  this->accessor_ = &this->strip_colors_;
  const size_t channels = this->num_leds_ * 3;
  this->output_rgb_.assign(channels, 0);
  this->strip_target_levels_.resize(channels);
  this->fallback_transition_.reserve(channels);
  this->vid_f_.assign(channels, 0.0f);
  this->dith_err_.assign(channels, 0);
  this->rendered_.assign(channels, 0.0f);
  this->fade_from_.assign(channels, 0.0f);
}

void SyncBoxLight::dump_config() {
  ESP_LOGCONFIG(TAG,
                "Sync Box LED strip:\n"
                "  Sections: %u\n"
                "  Max refresh rate: %u us",
                this->num_leds_, (unsigned) this->max_refresh_rate_);
}

std::unique_ptr<light::LightTransformer> SyncBoxLight::create_default_transition() {
  // The hub applies brightness to each target before quantizing the output.
  return LightOutput::create_default_transition();
}

void SyncBoxLight::setup_state(light::LightState *state) {
  AddressableLight::setup_state(state);
  this->manual_transition_ms_ = state->get_default_transition_length();
  state->add_remote_values_listener(this);
}

void SyncBoxLight::on_light_remote_values_update() {
  auto &light = *this->state_parent_;
  if (!light.remote_values.is_on()) {
    // ESPHome has already stopped the effect. Fade its last visible frame.
    if (!this->was_off_ && this->selected_effect_ != 0 && this->video_f_)
      this->start_fade_(Fade::POWER_OFF, this->manual_transition_ms_ * 1000U);
    this->expected_on_ = light.remote_values;
    this->expected_on_.set_state(true);
    this->was_off_ = true;
    return;
  }

  if (this->was_off_) {
    this->was_off_ = false;
    // HA sends color_mode even on a simple ON. ESPHome only resumes a bare ON.
    if (this->resume_effect_ && this->selected_effect_ != 0 && light.get_current_effect_index() == 0 &&
        light.remote_values == this->expected_on_) {
      light.make_call().set_effect(this->selected_effect_).set_publish(false).set_save(false).perform();
    }
    // Starting an effect cancels ESPHome's transition. Blend the actual frames
    // so the same power curve applies to HDMI, UDP and addressable effects.
    if (light.get_current_effect_index() != 0 || this->fade_ == Fade::POWER_OFF)
      this->start_fade_(Fade::POWER_ON, this->manual_transition_ms_ * 1000U);
  }
  this->selected_effect_ = light.get_current_effect_index();
  this->full_brightness_ = light.get_effect_name() == "Standby";
}

void SyncBoxLight::update_state(light::LightState *state) {
  AddressableLight::update_state(state);
  this->update_transition_default();
}

void SyncBoxLight::update_transition_default() {
  if (this->state_parent_ == nullptr || this->parent_ == nullptr)
    return;
  const uint32_t duration = this->parent_->uses_manual_light() ? this->manual_transition_ms_ : 0U;
  if (this->state_parent_->get_default_transition_length() != duration)
    this->state_parent_->set_default_transition_length(duration);
}

void SyncBoxLight::write_state(light::LightState *state) {
  if (this->parent_ == nullptr || this->strip_colors_.color_data == nullptr || state == nullptr)
    return;
  if (!state->current_values.is_on()) {
    if (this->fade_ != Fade::POWER_OFF && !state->remote_values.is_on() && this->parent_->is_enabled())
      this->turn_off_strip_();
    return;
  }
  if (this->parent_->uses_animation())
    this->mark_shown_();
}

void SyncBoxLight::turn_off_strip_() {
  this->reset_precision();
  std::fill(this->vid_f_.begin(), this->vid_f_.end(), 0.0f);
  std::fill(this->output_rgb_.begin(), this->output_rgb_.end(), 0);
  this->parent_->transmit(this->output_rgb_.data(), this->num_leds_, false);
}

void SyncBoxLight::render_animation() {
  if (this->strip_colors_.color_data == nullptr)
    return;
  for (size_t i = 0; i < this->vid_f_.size(); ++i)
    this->vid_f_[i] = this->strip_colors_.color_data[i] * this->animation_correction_[i % 3];
  const bool first = !this->video_f_;
  this->video_f_ = true;
  if (this->fade_ == Fade::SOURCE)
    this->fade_ = Fade::NONE;
  this->write_precision_(first);
}

void SyncBoxLight::write_precision_(bool force) {
  if (!this->is_on() || this->parent_ == nullptr || this->output_rgb_.empty() || this->parent_->showing_progress())
    return;
  const uint32_t now = micros();
  if (this->max_refresh_rate_ != 0 && now - this->last_refresh_ < this->max_refresh_rate_)
    return;
  this->last_refresh_ = now;
  const auto &state = this->state_parent_->current_values;
  // Ambilight targets already include the configured brightness.
  const float manual_gain =
      this->parent_->uses_video_brightness() || this->full_brightness_ ? 1.0f : state.get_brightness();
  const float power_level = state.get_state() * this->parent_->get_night();
  const bool animation = this->parent_->uses_animation();
  const bool dither = this->parent_->uses_output_dithering();
  const bool use_worker = this->parent_->uses_strip_worker();
  this->strip_target_levels_.resize(this->vid_f_.size());
  float blend = 1.0f;
  if (this->fade_ != Fade::NONE) {
    const uint32_t elapsed = now - this->fade_start_us_;
    if (elapsed < this->fade_duration_us_) {
      blend = static_cast<float>(elapsed) / this->fade_duration_us_;
      if (this->power_fading_()) {
        // Same smoothstep curve as ESPHome's LightTransformer.
        blend = blend * blend * blend * (blend * (blend * 6.0f - 15.0f) + 10.0f);
      }
    } else if (this->fade_ == Fade::POWER_OFF) {
      this->turn_off_strip_();
      return;
    } else {
      this->fade_ = Fade::NONE;
    }
  }
  const bool fading_off = this->fade_ == Fade::POWER_OFF;
  for (size_t i = 0; i < this->vid_f_.size(); ++i) {
    float target = fading_off ? 0.0f : std::clamp(this->vid_f_[i] * manual_gain * power_level, 0.0f, 255.0f);
    if (animation)
      target = 255.0f * this->state_parent_->gamma_correct_lut(target / 255.0f);
    target *= this->parent_->wall_gain(i / 3, i % 3);
    const float v = blend < 1.0f ? this->fade_from_[i] + (target - this->fade_from_[i]) * blend : target;
    this->rendered_[i] = v;
    this->strip_target_levels_[i] = static_cast<uint16_t>(v * 256.0f + 0.5f);
  }
  // Source and power fades already generate intermediate targets in this task.
  const bool video_transition = this->fade_ == Fade::NONE;
  const uint32_t interpolation_us = video_transition ? this->parent_->interpolation_period() : 0U;
  const uint32_t smoothing_us = video_transition ? this->parent_->output_smoothing_us() : 0U;
  if (use_worker) {
    this->fallback_transition_.reset();
    this->parent_->queue_strip_levels(this->strip_target_levels_, interpolation_us, smoothing_us, dither, force);
    return;
  }

  this->fallback_transition_.retarget(this->strip_target_levels_, now, interpolation_us, smoothing_us);
  bool changed = false;
  for (size_t i = 0; i < this->vid_f_.size(); ++i) {
    const uint16_t target = this->fallback_transition_.level(i);
    this->rendered_[i] = target / 256.0f;
    const uint8_t level = strip_output_level(target, dither, this->dith_err_[i]);
    changed |= this->output_rgb_[i] != level;
    this->output_rgb_[i] = level;
  }
  if (force || changed)
    this->parent_->transmit(this->output_rgb_.data(), this->num_leds_, true);
}

void SyncBoxLight::push_video_f(const float *rgb, size_t n, bool repeat) {
  if (!this->is_on() || this->vid_f_.empty())
    return;
  const size_t channels = 3 * std::min<size_t>(n, this->num_leds_);
  std::copy_n(rgb, channels, this->vid_f_.begin());
  const bool first = !this->video_f_;
  this->video_f_ = true;
  this->write_precision_(repeat || first);
}

void SyncBoxLight::reset_precision() {
  this->video_f_ = false;
  this->fade_ = Fade::NONE;
  this->fallback_transition_.reset();
  std::fill(this->dith_err_.begin(), this->dith_err_.end(), 0);
}

void SyncBoxLight::begin_source_transition(uint32_t duration_us) {
  if (this->fade_ == Fade::POWER_OFF)
    return;
  if (this->fade_ == Fade::POWER_ON) {
    // UDP can take over from HDMI or standby partway through power-up.
    // Continue from the visible colors without extending the power transition.
    const uint32_t elapsed = micros() - this->fade_start_us_;
    if (this->video_f_ && elapsed < this->fade_duration_us_)
      this->start_fade_(Fade::POWER_ON, this->fade_duration_us_ - elapsed);
    return;
  }
  this->start_fade_(Fade::SOURCE, this->video_f_ ? duration_us : 0U);
}

void SyncBoxLight::start_fade_(Fade fade, uint32_t duration_us) {
  this->fade_ = duration_us == 0 ? Fade::NONE : fade;
  if (duration_us == 0)
    return;
  if (!this->video_f_)
    std::fill(this->fade_from_.begin(), this->fade_from_.end(), 0.0f);
  else if (!this->parent_->copy_worker_output(this->fade_from_))
    this->fade_from_ = this->rendered_;
  this->fade_start_us_ = micros();
  this->fade_duration_us_ = duration_us;
}

void SyncBoxLight::refresh_transition() {
  if (this->fade_ != Fade::NONE && micros() - this->last_refresh_ >= (this->power_fading_() ? 1000U : 16000U))
    this->write_precision_(false);
}

void SyncBoxLight::refresh() {
  if (this->video_f_)
    this->write_precision_();
}

}  // namespace esphome::hdmi_syncbox

#endif  // USE_BK72XX
