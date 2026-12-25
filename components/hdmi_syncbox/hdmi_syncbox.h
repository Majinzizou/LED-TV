#pragma once

#ifdef USE_BK72XX

#include <algorithm>
#include <array>
#include <cstring>
#include <functional>
#include <memory>
#include <string>
#include <vector>

#include "animations.h"
#include "frame_timing.h"
#include "hdr.h"
#include "hdr_detector.h"
#include "keeper.h"
#include "picture.h"
#include "transfer.h"
#include "input_activity.h"

#include "esphome/core/color.h"
#include "esphome/core/component.h"
#include "esphome/core/hal.h"
#include "esphome/core/helpers.h"
#include "esphome/components/light/addressable_light.h"
#include "esphome/components/light/addressable_light_effect.h"
#include "esphome/components/light/esp_color_view.h"
#ifdef USE_SENSOR
#include "esphome/components/sensor/sensor.h"
#endif
#ifdef USE_BINARY_SENSOR
#include "esphome/components/binary_sensor/binary_sensor.h"
#endif
#ifdef USE_TEXT_SENSOR
#include "esphome/components/text_sensor/text_sensor.h"
#endif
#include "esphome/components/socket/socket.h"
#include "esphome/components/switch/switch.h"

namespace esphome::hdmi_syncbox {

enum HdrMode : uint8_t { HDR_AUTO, HDR_ON, HDR_OFF };
enum SyncBoxMode : uint8_t { MODE_LIGHT, MODE_VIDEO };
enum Side : uint8_t { SIDE_LEFT = 0, SIDE_TOP = 1, SIDE_RIGHT = 2, SIDE_BOTTOM = 3 };
class SyncBoxLight;

struct Segment {
  uint8_t side;
  // Part of the side covered by the zone, 0..1 from the left or from the top of the picture.
  float t0, t1;
};

struct Crop {
  uint8_t x0, y0, x1, y1;
  bool operator==(const Crop &o) const { return x0 == o.x0 && y0 == o.y0 && x1 == o.x1 && y1 == o.y1; }
  bool operator!=(const Crop &o) const { return !(*this == o); }
};

class SyncBox : public Component {
 public:
  void setup() override;
  void loop() override;
  void dump_config() override;
  float get_setup_priority() const override { return setup_priority::BUS; }

  void set_enable_pin(GPIOPin *pin) { this->enable_pin_ = pin; }
  void set_sides(uint8_t l, uint8_t t, uint8_t r, uint8_t b) {
    this->sides_[0] = l;
    this->sides_[1] = t;
    this->sides_[2] = r;
    this->sides_[3] = b;
  }
  // Fixes the physical strip length: initial layout plus the zones left dark at the end.
  void set_off_at_end(uint8_t n) { this->strip_zones_ = n + this->sides_[0] + this->sides_[1] + this->sides_[2] + this->sides_[3]; }
  // Runtime layout in centimetres. Zones past the end of the path are always sent as black.
  void set_layout_width(float cm) { this->width_cm_ = cm; this->layout_changed_(); }
  void set_layout_height(float cm) { this->height_cm_ = cm; this->layout_changed_(); }
  void set_layout_start(float cm) { this->start_cm_ = cm; this->layout_changed_(); }
  void set_strip_length(float cm) { this->strip_cm_ = cm; this->layout_changed_(); }
  void set_cable_right(bool right) { this->clockwise_ = !right; this->layout_changed_(); }
  // False without a signal and for an entirely black HDMI picture.
  bool has_picture() const;
  bool has_signal() const { return this->signal_ || this->raw_activity_.active(); }
  Keeper keeper;
  // The HDMI input seems to carry HDR10 colours.
  bool is_hdr() const {
    return this->hdr_mode_ == HDR_AUTO ? this->hdr_detector_.hdr() : this->hdr_mode_ == HDR_ON;
  }
  void set_hdr_mode(uint8_t mode) { this->hdr_mode_ = (HdrMode) std::min<uint8_t>(mode, HDR_OFF); }
  // Replaces the ordinary saturation in HDR, where the conversion already restores the colours.
  void set_hdr_saturation(float s) { this->hdr_saturation_ = clamp(s, 0.0f, 3.0f); }
  void set_hdr_white(float nits) {
    this->hdr_white_ = clamp(nits, 50.0f, 1000.0f);
    this->hdr_dirty_ = true;
  }
  void set_hdr_contrast(float c) {
    this->hdr_contrast_ = clamp(c, 1.0f, 2.0f);
    this->hdr_dirty_ = true;
  }
  std::string picture_stats() const;
  // Time from the end of a capture to the strip, and the longest pause of the main loop, since the last call.
  std::string follow_delay();
  // What the capture chip really sends: transfer sizes, bytes outside the picture, first and last bytes.
  std::string spi_probe() const;
  // The latest short transfers in full: age in seconds and first 16 bytes.
  std::string spi_messages() const;
  // Short gaps in the picture since boot. Many of them point at a bad HDMI cable.
  uint32_t picture_cuts() const { return this->cuts_.count(); }
  // Placement test. Block 0 shows the whole layout, 1..28 lights a single block, 29 marks the ends, corners and middle.
  void set_test_block(uint8_t block) { this->test_block_ = block; }
  Color test_color(size_t zone) const;
  // Zones switched off by hand, 14 bits per half.
  void set_zones_off(uint8_t half, uint32_t bits);
  void set_start_corner(uint8_t c) { this->start_corner_ = c; }
  void set_clockwise(bool cw) { this->clockwise_ = cw; }
  void set_color_order(uint8_t a, uint8_t b, uint8_t c) {
    this->order_[0] = a;
    this->order_[1] = b;
    this->order_[2] = c;
  }
  void set_reset_time(uint32_t us) { this->reset_us_ = us; }
  void set_refresh_interval(uint32_t ms) { this->refresh_interval_ms_ = ms; }
  void set_video_enabled(bool v) { this->video_enabled_ = v; }
  void set_spi_mode(uint8_t m) { this->spi_mode_ = m; }
  void set_frame_size(uint16_t s) { this->frame_size_ = s; }
  void set_grid(uint8_t w, uint8_t h) {
    this->stock_w_ = this->grid_w_ = w;
    this->stock_h_ = this->grid_h_ = h;
  }
  void set_pixel_order(uint8_t a, uint8_t b, uint8_t c) {
    this->pix_order_[0] = a;
    this->pix_order_[1] = b;
    this->pix_order_[2] = c;
  }
  void set_depth(uint8_t d) { this->depth_ = d == 0 ? 1 : d; }
  void set_smoothing_ms(float time_constant_ms) {
    this->smoothing_ms_ = clamp(time_constant_ms, 0.0f, 500.0f);
  }
  void set_cut_detection(uint8_t sensitivity) { this->cut_detection_ = std::min<uint8_t>(sensitivity, 10); }
  void set_cut_boost(float fraction) { this->cut_boost_ = clamp(fraction, 0.0f, 1.0f); }
  void set_saturation(float s) { this->saturation_ = clamp(s, 0.0f, 3.0f); }
  // Ambilight gain. Zones already at full level stay there, without changing hue.
  void set_power(float p) { this->power_ = clamp(p, 0.1f, 5.0f); }
  void set_steady(bool on) { this->steady_on_ = on; }
  void set_auto_power(bool on) { this->auto_power_on_ = on; }
  // Colour test: 1 white, 2 grey, 3 red, 4 green, 5 blue, shown through the same corrections as the picture. 0 ends it.
  void set_test_colour(uint8_t colour) {
    this->test_colour_ = colour;
    this->test_colour_ms_ = millis();
  }
  bool testing_colour() const { return this->test_colour_ != 0 && millis() - this->test_colour_ms_ < 180000U; }
  // Loading bar along the TV while an update arrives. The main loop is busy then, so this writes to the strip itself.
  enum Progress : uint8_t { LOADING, LOADED, FAILED };
  // Where a zone is along the TV, from the bottom left to the bottom right, among those that light up. -1: dark.
  int place_of(size_t zone) const;
  int lit_count() const { return __builtin_popcount(this->lit_zones_); }
  Color progress_color(size_t zone, float done, Progress state) const;
  void show_progress(float done, Progress state = LOADING);
  void end_progress();
  // The bar keeps the strip for itself. It lets go after 3 s without news, so that nothing can freeze the LEDs.
  bool showing_progress() const { return this->progress_on_ && millis() - this->progress_ms_ < 3000U; }
  // Dims every mode at night, on top of the other settings.
  void set_night(float level) {
    if (level == this->night_)
      return;
    this->night_ = clamp(level, 0.0f, 1.0f);
    if (this->light_ != nullptr)
      this->refresh_light_();
  }
  float get_night() const { return this->night_; }
  void set_video_brightness(float b) { this->video_brightness_ = clamp(b, 0.0f, 1.0f); }
  // Apply input levels, white balance and gamma before saturation and brightness.
  void set_video_levels(uint8_t black, uint8_t white) {
    this->level_black_ = black;
    this->level_white_ = white > black ? white : (uint8_t) (black + 1);
    this->lut_dirty_ = true;
  }
  void set_white_balance(float r, float g, float b) {
    this->wb_[0] = clamp(r, 0.0f, 2.0f);
    this->wb_[1] = clamp(g, 0.0f, 2.0f);
    this->wb_[2] = clamp(b, 0.0f, 2.0f);
    this->lut_dirty_ = true;
  }
  void set_video_gamma(float g) {
    this->video_gamma_ = clamp(g, 0.3f, 4.0f);
    this->lut_dirty_ = true;
  }
  // Reset the crop when border detection is disabled.
  void set_letterbox_detection(bool b) {
    this->letterbox_ = b;
    if (!b) {
      this->crop_ = Crop{0, 0, (uint8_t) (this->grid_w_ - 1), (uint8_t) (this->grid_h_ - 1)};
      this->pending_crop_ = this->crop_;
      this->pending_count_ = 0;
    }
  }
  void set_inner_mix(float s) {
    this->inner_mix_ = clamp(s, 0.0f, 0.5f);
    if (this->inner_mix_ <= 0.0f)
      std::fill(this->mix_v_.begin(), this->mix_v_.end(), 0.0f);
  }
  void set_inner_dim(float s) { this->inner_dim_ = clamp(s, 0.0f, 1.0f); }
  // Normalize each output row to keep neutral grays unchanged.
  void set_color_mix(uint8_t out, uint8_t in, float v) {
    if (out > 2 || in > 2 || out == in || v != v)
      return;
    this->cmix_[out][in] = clamp(v, 0.0f, 0.5f);
    this->cmix_on_ = false;
    for (uint8_t o = 0; o < 3; o++) {
      float sum = 0.0f;
      for (uint8_t i = 0; i < 3; i++)
        if (i != o) {
          sum += this->cmix_[o][i];
          if (this->cmix_[o][i] > 0.0f)
            this->cmix_on_ = true;
        }
      this->cmix_[o][o] = sum < 1.0f ? 1.0f - sum : 0.0f;
    }
  }
  // Per-channel gamma multiplies the common exponent.
  void set_gamma_channel(uint8_t c, float m) {
    if (c < 3 && m == m) {
      this->gamma_ch_[c] = clamp(m, 0.3f, 3.0f);
      this->lut_dirty_ = true;
    }
  }
  void set_log_sections(bool b) { this->log_sections_ = b; }
  void set_wb_channel(uint8_t c, float v) {
    if (c < 3 && v == v) {
      this->wb_[c] = clamp(v, 0.0f, 2.0f);
      this->lut_dirty_ = true;
    }
  }
  void set_video_black(float v) {
    if (v == v)
      this->set_video_levels((uint8_t) clamp(v, 0.0f, 200.0f), this->level_white_);
  }
  void set_video_white(float v) {
    if (v == v)
      this->set_video_levels(this->level_black_, (uint8_t) clamp(v, 1.0f, 255.0f));
  }
  void set_signal_timeout(uint32_t ms) { this->signal_timeout_ms_ = ms; }
  void set_log_frames(bool b) { this->log_frames_ = b; }
  void set_interpolation(bool enabled);
  // channel 0..2: sides of the wall, 3: above the TV.
  void set_wall(uint8_t channel, float gain) {
    (channel < 3 ? this->wall_.sides[channel] : this->wall_.top) = clamp(gain, 0.0f, 1.0f);
    if (this->light_ != nullptr)
      this->refresh_light_();
  }
  float wall_gain(size_t zone, size_t channel) const {
    return zone < this->seq_.size() ? this->wall_.gain(this->seq_[zone].side == SIDE_TOP, channel) : 1.0f;
  }
  void set_side_offset(uint8_t side, uint8_t cells) {
    if (side < 4)
      this->side_offset_[side] = cells;
  }
  void set_light(SyncBoxLight *l) { this->light_ = l; }
#ifdef USE_SENSOR
  void set_input_fps_sensor(sensor::Sensor *s) { this->input_fps_sensor_ = s; }
#endif
#ifdef USE_BINARY_SENSOR
  void set_signal_sensor(binary_sensor::BinarySensor *b) { this->signal_sensor_ = b; }
#endif
#ifdef USE_TEXT_SENSOR
  void set_average_color_sensor(text_sensor::TextSensor *t) { this->avg_sensor_ = t; }
#endif

  void set_mode(SyncBoxMode m);
  // Called each time Ambilight starts, before the values sent after it (moods).
  void set_on_follow(std::function<void()> &&f) { this->on_follow_ = std::move(f); }
  void follow_started() {
    if (this->on_follow_)
      this->on_follow_();
  }
  void set_output_limits(uint16_t rate, bool dithering, bool interpolation) {
    this->render_rate_hz_ = rate;
    this->dithering_available_ = dithering;
    this->interpolation_available_ = interpolation;
  }
  void set_dithering(bool enabled);
  bool uses_strip_worker() const { return this->strip_worker_enabled_; }
  bool uses_animation() const;
  bool uses_manual_light() const;
  bool uses_output_dithering() const;
  void queue_strip_levels(std::vector<uint16_t> &levels, uint32_t interpolation_us, uint32_t smoothing_us, bool dither,
                          bool force);
  bool copy_worker_output(std::vector<float> &levels) const;
  uint32_t interpolation_period() const;
  uint32_t output_smoothing_us() const;
  void set_udp_port(uint16_t port) { this->raw_port_ = port; }
  void set_udp_timeout(uint32_t ms) { this->raw_timeout_ms_ = ms; }
  void set_source_transition(uint32_t ms) { this->source_transition_us_ = ms * 1000; }
  bool uses_video_brightness() const { return this->source_ != AmbilightSource::MANUAL; }
  const char *get_source() const;
  void set_enable(bool on);
  bool is_enabled() const { return this->enabled_; }
  // Physical zones on the strip. The buffers keep this size whatever the layout.
  uint16_t total_segments() const { return this->strip_zones_; }
  size_t path_zones() const { return this->seq_.size(); }

  // Send RGB in logical order. P24 controls strip power.
  void transmit(const uint8_t *rgb, size_t num_leds, bool light_on);

  // Entry point for the SDK thread trampoline.
  void spi_task_();

 protected:
  void build_sequence_();
  void refresh_light_();
  void publish_test_colour_(bool source_changed);
  void layout_changed_();
  bool process_frame_();
  void open_raw_socket_(uint32_t now);
  bool poll_raw_(uint32_t now);
  bool update_source_();
  void prepare_udp_frame_();
  void publish_video_target_(bool source_changed);
  uint32_t input_frame_period_() const;
  void apply_color_tuning_(float &r, float &g, float &b, float saturation, float keep_hue = 0.0f) const;
  void render_output_(bool clock_changed);
  bool update_strip_clock_();
  void start_strip_timer_(uint32_t period_us);
  void stop_strip_timer_();
  bool strip_output_due_(uint32_t now, bool first);
  void consume_strip_output_();
  void encode_strip_frame_(const uint8_t *rgb, size_t channels, std::vector<uint8_t> &frame) const;
  void setup_strip_dma_();
  bool write_strip_dma_(const uint8_t *frame, size_t bytes);
  void write_strip_frame_(const uint8_t *frame, size_t bytes);
  void strip_worker_loop_();
  void cancel_strip_queue_();
  void update_crop_(const uint8_t *lum_rows, const uint8_t *lum_cols, const uint8_t *lum_cols_mid);
  void cell_range_(const Segment &zone, uint8_t &xa, uint8_t &xb, uint8_t &ya, uint8_t &yb) const;
  bool inner_range_(uint8_t side, uint8_t &xa, uint8_t &xb, uint8_t &ya, uint8_t &yb) const;
  void log_sections_line_();
  void log_stats_();
  void update_average_(const uint8_t *rgb, size_t num_leds, bool light_on);
  void rebuild_lut_();

  GPIOPin *enable_pin_{nullptr};
  uint8_t strip_zones_{28};
  // One bit per zone. Read by the strip worker; one aligned word, so no lock is needed.
  volatile uint32_t lit_zones_{0};
  uint32_t progress_ms_{0};
  bool progress_on_{false};
  uint32_t zones_off_{0};
  uint8_t test_block_{0};
  float width_cm_{71}, height_cm_{40}, start_cm_{0}, strip_cm_{260};
  bool enabled_{false};
  uint8_t order_[3]{2, 0, 1};  // BRG
  uint32_t reset_us_{300};
  std::vector<uint8_t> tx_buf_;
  uint32_t last_tx_end_us_{0};
  volatile uint32_t last_tx_ms_{0};
  uint32_t refresh_interval_ms_{1000};  // Zero disables periodic refresh.
  bool uart_ready_{false};
  volatile bool strip_dma_ready_{false};
  bool strip_worker_enabled_{false};
  bool strip_frame_pending_{false};
  bool strip_frame_force_{false};
  bool strip_frame_dither_{false};
  bool last_output_from_worker_{false};
  uint32_t strip_frame_duration_{0};
  uint32_t strip_frame_smoothing_us_{0};
  bool strip_colors_pending_{false};
  uint32_t strip_worker_generation_{0};
  std::vector<uint16_t> strip_pending_levels_;
  std::vector<uint8_t> strip_sent_colors_;
  std::vector<uint8_t> strip_report_colors_;
  uint16_t render_rate_hz_{800};
  bool dithering_available_{true};
  bool interpolation_available_{true};

  uint8_t sides_[4]{7, 14, 7, 0};
  uint8_t start_corner_{0};
  bool clockwise_{true};
  std::vector<Segment> seq_;

  bool video_enabled_{true};
  uint8_t spi_mode_{0};
  uint16_t frame_size_{768};  // Headerless transfer size.
  uint8_t stock_w_{16}, stock_h_{16};
  uint8_t grid_w_{16};
  uint8_t grid_h_{16};
  uint8_t pix_order_[3]{0, 1, 2};
  uint8_t depth_{3};
  uint8_t side_offset_[4]{0, 0, 0, 0};
  float smoothing_ms_{45.0f};
  float cut_boost_{0.8f};
  uint8_t cut_detection_{5};
  bool interpolation_{true};
  bool scene_cut_frame_{false};
  uint32_t glide_us_{0};
  Wall wall_;
  std::vector<float> last_levels_;
  bool first_video_frame_{false};
  float saturation_{1.3f};
  float video_brightness_{1.0f}, power_{1.0f}, night_{1.0f};
  bool steady_on_{true}, auto_power_on_{true};
  uint8_t test_colour_{0};
  uint32_t test_colour_ms_{0}, test_colour_sent_ms_{0};
  Steady steady_;
  AutoPower auto_power_;
  std::vector<float> steady_levels_;
  std::function<void()> on_follow_;
  uint8_t level_black_{0};
  uint8_t level_white_{255};
  float wb_[3]{1.0f, 1.0f, 1.0f};
  float video_gamma_{1.0f};
  uint8_t lut_[3][256];
  float lutf_[3][256];  // Fractional lookup for low light levels.
  bool lut_dirty_{true};
  bool letterbox_{true};
  uint32_t signal_timeout_ms_{1000};
  bool log_frames_{false};
  bool log_sections_{false};
  uint32_t log_us_{0};  // Last diagnostic log duration in microseconds.
  uint32_t last_log_frames_{0};
  float inner_mix_{0.0f};
  float inner_dim_{0.0f};
  float cmix_[3][3]{{1.0f, 0.0f, 0.0f}, {0.0f, 1.0f, 0.0f}, {0.0f, 0.0f, 1.0f}};  // [output][input]
  bool cmix_on_{false};
  HdrDetector hdr_detector_;
  HdrMode hdr_mode_{HDR_AUTO};
  float hdr_white_{203.0f};
  float hdr_saturation_{1.1f};
  float hdr_contrast_{1.2f};
  bool hdr_dirty_{true};
  float hdr_blend_{0.0f};  // 0 = SDR rendering, 1 = HDR rendering.
  uint32_t hdr_blend_ms_{0};
  // Written by the SPI task, read for diagnostics only.
  uint32_t probe_full_{0}, probe_short_{0}, probe_long_{0};
  uint16_t probe_short_len_{0}, probe_long_len_{0};
  uint8_t probe_edge_[16]{};  // First and last 8 bytes of a full transfer.
  struct ProbeMessage {
    uint32_t ms;
    uint8_t bytes[16];
  } probe_messages_[4]{};
  uint8_t probe_other_[8]{};  // First 8 bytes of a transfer of another size.
  HdrConverter hdr_converter_;
  float gamma_ch_[3]{1.0f, 1.0f, 1.0f};
  void apply_cmix_(float &r, float &g, float &b) const {
    const float i0 = r, i1 = g, i2 = b;
    r = clamp(this->cmix_[0][0] * i0 + this->cmix_[0][1] * i1 + this->cmix_[0][2] * i2, 0.0f, 255.0f);
    g = clamp(this->cmix_[1][0] * i0 + this->cmix_[1][1] * i1 + this->cmix_[1][2] * i2, 0.0f, 255.0f);
    b = clamp(this->cmix_[2][0] * i0 + this->cmix_[2][1] * i1 + this->cmix_[2][2] * i2, 0.0f, 255.0f);
  }
  std::vector<float> mix_v_;  // Inner fill rises gradually and falls immediately.
  std::vector<float> mix_d_;  // Dimming reference rises immediately and falls gradually.
  uint8_t *rx_buf_{nullptr};
  uint8_t *frame_buf_{nullptr};
  // The SPI task publishes the dimensions and pixels together.
  uint8_t frame_w_{0}, frame_h_{0};
  bool frame_sbg2_{false}, grid_sbg2_{false}, grid_detected_{false};
  FrameSlot frame_slot_;
  volatile bool skip_hdmi_{false};
  uint32_t last_hdmi_count_{0};
  CutCounter cuts_;
  bool hdmi_target_ready_{false};
  uint32_t hdmi_received_us_{0};
  uint32_t delay_sum_us_{0}, delay_max_us_{0}, delay_count_{0}, loop_last_us_{0}, loop_gap_us_{0};
  uint32_t work_sum_us_{0}, black_count_{0};
  volatile uint32_t frames_total_{0};
  volatile uint32_t frames_partial_{0};
  volatile uint32_t frames_dropped_{0};
  volatile uint32_t frames_out_{0};
  void *spi_thread_{nullptr};

  bool spi_started_{false};

  Crop crop_{0, 0, 15, 15};
  Crop pending_crop_{0, 0, 15, 15};
  uint8_t pending_count_{0};
  FrameCadence hdmi_cadence_, udp_cadence_;
  SceneCutDetector scene_cut_;
  std::vector<float> hdmi_levels_, udp_levels_;
  std::vector<Color> seg_colors_;

  SyncBoxMode mode_{MODE_LIGHT};
  AmbilightSource source_{AmbilightSource::MANUAL};
  UdpActivity raw_activity_;
  std::unique_ptr<socket::Socket> raw_socket_;
  std::vector<uint8_t> raw_packet_, raw_rgb_;
  std::vector<float> aux_levels_;
  uint16_t raw_port_{5568};
  uint32_t raw_timeout_ms_{1000};
  uint32_t raw_retry_ms_{0};
  uint32_t source_transition_us_{250000};
  uint32_t next_output_us_{0};
  uint32_t strip_output_period_us_{0};
  uint32_t strip_timer_tick_seen_{0};
  bool strip_timer_running_{false};
  bool raw_open_attempted_{false}, output_active_{false};
  bool signal_{false};
  HdmiActivity hdmi_activity_;
  BlackHold black_hold_;
  Hello hello_;
  uint32_t last_stats_ms_{0};
  uint32_t stats_frames_in_{0};
  uint32_t stats_frames_out_{0};
  uint32_t strip_stats_ms_{0};
  float video_fps_{0};
  float led_fps_{0};
  SyncBoxLight *light_{nullptr};
#ifdef USE_SENSOR
  uint32_t last_input_fps_ms_{0};
  sensor::Sensor *input_fps_sensor_{nullptr};
#endif
#ifdef USE_BINARY_SENSOR
  binary_sensor::BinarySensor *signal_sensor_{nullptr};
#endif

  Color avg_color_{Color::BLACK};
  Color avg_published_{Color::BLACK};
  uint32_t avg_published_ms_{0};
  bool avg_dirty_{true};
#ifdef USE_TEXT_SENSOR
  text_sensor::TextSensor *avg_sensor_{nullptr};
#endif

};

class SyncBoxLight : public light::AddressableLight, public light::LightRemoteValuesListener {
 public:
  void setup() override;
  void setup_state(light::LightState *state) override;
  void on_light_remote_values_update() override;
  void update_state(light::LightState *state) override;
  void write_state(light::LightState *state) override;
  std::unique_ptr<light::LightTransformer> create_default_transition() override;
  void dump_config() override;
  float get_setup_priority() const override { return setup_priority::HARDWARE; }

  // Effects only run on the blocks along the TV; the buffers keep the full strip.
  int32_t size() const override {
    const size_t zones = this->parent_ == nullptr ? 0 : this->parent_->path_zones();
    return zones == 0 ? this->num_leds_ : std::min<int32_t>(zones, this->num_leds_);
  }
  light::LightTraits get_traits() override {
    auto traits = light::LightTraits();
    traits.set_supported_color_modes({light::ColorMode::RGB});
    return traits;
  }
  void clear_effect_data() override { this->strip_colors_.clear_effect_data(this->num_leds_); }

  void set_parent(SyncBox *p) { this->parent_ = p; }
  void set_resume_effect(bool enabled) { this->resume_effect_ = enabled; }
  void set_num_leds(uint16_t n) { this->num_leds_ = n; }
  void set_max_refresh_rate(uint32_t us) { this->max_refresh_rate_ = us; }
  void set_correction(float red, float green, float blue, float white = 1.0f) {
    AddressableLight::set_correction(red, green, blue, white);
    this->animation_correction_ = {red, green, blue};
  }

  bool is_on() const {
    if (this->was_off_ && this->selected_effect_ != 0)
      return this->fade_ == Fade::POWER_OFF;
    return this->state_parent_ != nullptr && this->state_parent_->current_values.is_on();
  }
  bool is_transitioning() const {
    return this->power_fading_() || (this->state_parent_ != nullptr && this->state_parent_->is_transitioning());
  }
  void update_transition_default();
  bool is_requested_on() const { return this->state_parent_ != nullptr && this->state_parent_->remote_values.is_on(); }
  void reset_precision();
  void begin_source_transition(uint32_t duration_us);
  void refresh_transition();
  std::array<float, 3> normal_color() const {
    if (this->state_parent_ == nullptr)
      return {};
    const auto &v = this->state_parent_->current_values;
    const float scale = 255.0f * v.get_color_brightness();
    return {v.get_red() * scale, v.get_green() * scale, v.get_blue() * scale};
  }
  void render_animation();
  // Keep fractional RGB levels until the final strip conversion.
  void push_video_f(const float *rgb, size_t n, bool repeat = true);
  void refresh_video_output() { this->write_precision_(false); }
  void set_dithering(bool on) { this->dither_ = on; }
  bool get_dithering() const { return this->dither_; }
  void refresh();

 protected:
  enum class Fade : uint8_t { NONE, SOURCE, POWER_ON, POWER_OFF };
  bool power_fading_() const { return this->fade_ == Fade::POWER_ON || this->fade_ == Fade::POWER_OFF; }
  void start_fade_(Fade fade, uint32_t duration_us);
  void turn_off_strip_();
  void write_precision_(bool force = true);

  light::RawBufferColorAccessor strip_colors_{nullptr, nullptr, {0, 1, 2}};
  std::vector<uint8_t> output_rgb_;
  std::vector<uint16_t> strip_target_levels_;
  StripTransition fallback_transition_;
  std::array<float, 3> animation_correction_{1.0f, 1.0f, 1.0f};
  SyncBox *parent_{nullptr};
  uint16_t num_leds_{0};
  uint32_t last_refresh_{0};
  uint32_t manual_transition_ms_{0};
  bool resume_effect_{false};
  bool was_off_{true};
  uint32_t selected_effect_{0};
  bool full_brightness_{false};  // Standby has its own level, whatever the light brightness.
  light::LightColorValues expected_on_;
  uint32_t max_refresh_rate_{0};
  bool dither_{true};
  bool video_f_{false};
  std::vector<float> vid_f_;
  std::vector<float> rendered_;
  std::vector<float> fade_from_;
  Fade fade_{Fade::NONE};
  uint32_t fade_start_us_{0}, fade_duration_us_{0};
  std::vector<int8_t> dith_err_;  // Quantization error for the next output frame.
};

// The Ambilight effect arms automatic input selection.
class SyncBoxVideoEffect : public light::AddressableLightEffect {
 public:
  explicit SyncBoxVideoEffect(const char *name) : AddressableLightEffect(name) {}
  void set_parent(SyncBox *p) { this->parent_ = p; }
  void start() override {
    if (this->parent_ == nullptr)
      return;
    this->parent_->set_mode(MODE_VIDEO);
    this->parent_->follow_started();
  }
  void stop() override {
    AddressableLightEffect::stop();
    if (this->parent_ != nullptr)
      this->parent_->set_mode(MODE_LIGHT);
  }
  // The hub schedules output. The base implementation would request duplicate writes.
  void apply() override {}
  void apply(light::AddressableLight &it, const Color &current_color) override {}

 protected:
  SyncBox *parent_{nullptr};
};

class SyncBoxOutputSwitch : public switch_::Switch, public Component {
 public:
  void set_output(SyncBox *parent, bool dithering) {
    this->parent_ = parent;
    this->dithering_ = dithering;
  }
  void setup() override { this->restore(); }

 protected:
  void write_state(bool state) override {
    if (this->dithering_)
      this->parent_->set_dithering(state);
    else
      this->parent_->set_interpolation(state);
    this->publish_state(state);
  }

 private:
  SyncBox *parent_{nullptr};
  bool dithering_{false};
};

}  // namespace esphome::hdmi_syncbox

#endif  // USE_BK72XX
