#pragma once

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <string>

namespace esphome::hdmi_syncbox {

enum class AmbilightSource : uint8_t { MANUAL, HDMI, UDP };

constexpr AmbilightSource select_ambilight_source(bool armed, bool hdmi, bool udp) {
  if (!armed)
    return AmbilightSource::MANUAL;
  if (udp)
    return AmbilightSource::UDP;
  return hdmi ? AmbilightSource::HDMI : AmbilightSource::MANUAL;
}

inline std::array<float, 3> idle_color(bool follows_screen, const std::array<float, 3> &plain, float hello = 0.0f) {
  if (!follows_screen)
    return plain;
  return {plain[0] * hello, plain[1] * hello, plain[2] * hello};
}

// Choice of the settings: 0 game, 1 film, 2 automatic (consoles send HDR, films on other devices mostly do not).
constexpr bool film_profile(size_t choice, bool hdr) { return choice == 1 || (choice == 2 && !hdr); }

// Following and the picture is gone: fade slowly, a console changing its mode may be back before the end.
constexpr uint32_t LOST_FADE_US = 2000000;

// Switched on without a picture: a soft light answers the button for a moment, then the strip waits in the dark.
// A picture lost along the way gets no such light.
class Hello {
 public:
  void arm() { this->armed_ = true; }
  void disarm() { this->armed_ = this->running_ = false; }
  float level(uint32_t now) {
    if (this->armed_) {
      this->armed_ = false;
      this->running_ = now >= BOOT_MS;  // After a power cut the console may be about to answer.
      this->since_ = now;
    }
    const uint32_t age = now - this->since_;
    if (!this->running_ || age >= HOLD_MS + FADE_MS)
      this->running_ = false;
    return !this->running_ ? 0.0f : age < HOLD_MS ? LEVEL : LEVEL * (HOLD_MS + FADE_MS - age) / FADE_MS;
  }

 private:
  static constexpr uint32_t BOOT_MS = 15000, HOLD_MS = 2500, FADE_MS = 500;
  static constexpr float LEVEL = 0.4f;
  uint32_t since_{0};
  bool armed_{false}, running_{false};
};

class UdpActivity {
 public:
  void packet(uint32_t now) {
    if (this->candidate_ && now - this->last_packet_ <= 400U)
      this->active_ = true;
    this->candidate_ = true;
    this->last_packet_ = now;
  }

  void expire(uint32_t now, uint32_t timeout_ms) {
    if (this->active_ && now - this->last_packet_ >= timeout_ms)
      this->reset();
    else if (!this->active_ && this->candidate_ && now - this->last_packet_ > 400U)
      this->candidate_ = false;
  }

  void reset() { *this = {}; }
  bool active() const { return this->active_; }

 private:
  uint32_t last_packet_{0};
  bool candidate_{false};
  bool active_{false};
};

// A console changing its video mode sends black, then nothing for a few seconds, then black again.
// Keep the previous colours over that instead of switching the strip off and on.
class BlackHold {
 public:
  // True when this frame should be ignored. quick: only a single black picture is ignored, so that a dark screen
  // darkens the strip at once; the strip then also goes dark while the console changes its mode.
  bool skip(uint32_t now, bool black, bool quick = false) {
    const bool gap = this->seen_ && now - this->last_frame_ > GAP_MS;
    this->last_frame_ = now;
    this->seen_ = true;
    if (!black) {
      this->holding_ = this->returning_ = false;
      return false;
    }
    if (gap || !this->holding_) {
      this->since_ = now;
      this->returning_ = gap;
      this->holding_ = true;
    }
    return now - this->since_ < (this->returning_ ? RETURN_MS : quick ? QUICK_MS : CUT_MS);
  }

 private:
  static constexpr uint32_t GAP_MS = 700, CUT_MS = 500, QUICK_MS = 50, RETURN_MS = 2000;
  uint32_t last_frame_{0}, since_{0};
  bool seen_{false}, holding_{false}, returning_{false};
};

// Counts short holes in a steady picture. A longer one is a console that was switched off.
// Without a source the capture chip still sends a stray frame now and then: not a cut.
class CutCounter {
 public:
  void frames(uint32_t now, uint32_t arrived) {
    // Several frames at once: the loop was busy, the picture did not stop.
    const uint32_t gap = now - this->last_;
    if (gap > MIN_MS) {
      if (this->steady_ >= STEADY_FRAMES && arrived == 1 && gap < MAX_MS)
        this->count_++;
      this->steady_ = 0;
    }
    if (this->steady_ < STEADY_FRAMES)
      this->steady_ += arrived;
    this->last_ = now;
  }
  uint32_t count() const { return this->count_; }

 private:
  static constexpr uint32_t MIN_MS = 700, MAX_MS = 15000, STEADY_FRAMES = 20;
  uint32_t last_{0}, count_{0}, steady_{0};
};

// What the input did lately, newest first: "17:40:27 HDR, 17:40:21 off". Explains a cut seen from the sofa.
// Kept in memory only: a start of the box shows as "start".
class InputLog {
 public:
  // True when something new was written down.
  bool update(uint32_t clock_s, bool signal, bool hdr, uint32_t cuts) {
    const Kind now = !signal ? OFF : hdr ? HDR : SDR;
    const uint8_t before = this->total_;
    if (this->total_ == 0)
      this->add_(clock_s, START);
    if (cuts != this->cuts_)
      this->add_(clock_s, CUT);
    this->cuts_ = cuts;
    if (now != this->state_)
      this->add_(clock_s, now);
    this->state_ = now;
    return this->total_ != before;
  }
  std::string text() const {
    static const char *const NAMES[] = {"start", "off", "SDR", "HDR", "cut"};
    std::string out;
    for (uint8_t i = 0; i < std::min<uint8_t>(this->total_, SIZE); i++) {
      const Entry &e = this->entries_[(this->next_ + SIZE - 1 - i) % SIZE];
      char buf[24];
      snprintf(buf, sizeof(buf), "%s%02u:%02u:%02u %s", i == 0 ? "" : ", ", unsigned(e.clock_s / 3600 % 24),
               unsigned(e.clock_s / 60 % 60), unsigned(e.clock_s % 60), NAMES[e.kind]);
      out += buf;
    }
    return out;
  }

 private:
  enum Kind : uint8_t { START, OFF, SDR, HDR, CUT };
  struct Entry {
    uint32_t clock_s;
    Kind kind;
  };
  static constexpr uint8_t SIZE = 16;
  void add_(uint32_t clock_s, Kind kind) {
    this->entries_[this->next_] = {clock_s, kind};
    this->next_ = (this->next_ + 1) % SIZE;
    // Stays between 16 and 31 once full: never back to 0, and always different after an entry.
    this->total_ = this->total_ >= 2 * SIZE - 1 ? SIZE : this->total_ + 1;
  }
  Entry entries_[SIZE]{};
  uint32_t cuts_{0};
  uint8_t next_{0}, total_{0};
  Kind state_{START};
};

// A short burst acquires the signal. Once acquired, isolated corrupt or
// stray captures cannot keep the last image marked as live indefinitely.
class HdmiActivity {
 public:
  bool update(uint32_t now, bool received, bool input_ok, uint32_t timeout_ms) {
    if (!input_ok) {
      *this = {};
      return false;
    }

    if (received) {
      if (now - this->last_frame_ > MAX_FRAME_GAP_MS)
        this->consecutive_ = 0;
      this->last_frame_ = now;
      if (this->consecutive_ < MIN_CONSECUTIVE_FRAMES)
        ++this->consecutive_;
      if (this->consecutive_ == MIN_CONSECUTIVE_FRAMES) {
        this->last_confirmed_ = now;
        this->active_ = true;
      }
    }

    if (this->active_ && now - this->last_confirmed_ >= timeout_ms)
      this->active_ = false;
    return this->active_;
  }

 private:
  static constexpr uint32_t MAX_FRAME_GAP_MS = 350;
  static constexpr uint8_t MIN_CONSECUTIVE_FRAMES = 3;
  uint32_t last_frame_{0};
  uint32_t last_confirmed_{0};
  uint8_t consecutive_{0};
  bool active_{false};
};

}  // namespace esphome::hdmi_syncbox
