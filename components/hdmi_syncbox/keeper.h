#pragma once

#include <algorithm>
#include <cstdint>

namespace esphome::hdmi_syncbox {

// Sleep timer, auto off and placement test, ticked once per second.
class Keeper {
 public:
  enum Action : uint8_t { NOTHING, TURN_OFF, STANDBY, FOLLOW, END_TEST };
  enum Mode : uint8_t { FOLLOWS, STANDS_BY, TESTS, OTHER };
  static constexpr int TEST_SECONDS = 15 * 60;   // A closed page cannot leave the test on for longer.
  static constexpr int BLACK_SECONDS = 10 * 60;  // A black picture with a live signal gets more time.

  struct Input {
    bool on;
    Mode mode;
    uint32_t effect;  // Current effect index, 0 for a plain colour.
    bool signal, picture;
    int off_minutes;  // 0 = never.
    bool standby;     // Dim light instead of off.
  };

  void set_sleep(int minutes) { this->sleep_ = std::max(minutes, 0) * 60; }
  int sleep_minutes() const { return (this->sleep_ + 59) / 60; }
  // Turned off by the lack of picture: comes back with it, even after a power cut.
  void set_waiting(bool waiting) { this->waiting_ = waiting; }
  bool waiting() const { return this->waiting_; }
  // Any test command from the page. Values restored at boot do not count.
  void touch_test() {
    if (this->started_)
      this->test_ = TEST_SECONDS;
  }
  // What was shown before the test.
  bool before_on() const { return this->before_on_; }
  uint32_t before_effect(uint32_t fallback) const { return this->before_known_ ? this->before_effect_ : fallback; }

  Action tick(const Input &in) {
    this->started_ = true;
    if (in.on)
      this->waiting_ = false;
    if (this->sleep_ > 0) {
      this->sleep_ = in.on ? this->sleep_ - 1 : 0;
      if (this->sleep_ == 0) {
        this->remember_(in);
        this->test_ = 0;  // A test ended by the timer must not resume with the light.
        return in.on ? TURN_OFF : NOTHING;
      }
    }
    if (in.on && in.mode == TESTS) {
      this->testing_ = true;
      if (--this->test_ <= 0) {
        this->test_ = 0;
        return END_TEST;
      }
      return NOTHING;
    }
    this->remember_(in);
    if (!in.on || in.mode != FOLLOWS || in.picture || in.off_minutes <= 0) {
      this->idle_ = 0;
    } else {
      const int limit = in.off_minutes * 60;
      if (++this->idle_ >= (in.signal ? std::max(limit, BLACK_SECONDS) : limit)) {
        this->idle_ = 0;
        this->waiting_ = !in.standby;
        return in.standby ? STANDBY : TURN_OFF;
      }
    }
    if (in.picture && ((in.on && in.mode == STANDS_BY) || (!in.on && this->waiting_))) {
      this->waiting_ = false;
      return FOLLOW;
    }
    return NOTHING;
  }

 protected:
  void remember_(const Input &in) {
    if (!in.on) {
      this->before_on_ = false;
      if (this->testing_)
        this->test_ = 0;  // Switched off during a test: do not resume it later.
    } else if (in.mode == FOLLOWS || in.mode == OTHER) {
      this->before_on_ = this->before_known_ = true;
      this->before_effect_ = in.effect;
    }
    this->testing_ = false;
  }
  int sleep_{0}, idle_{0}, test_{0};
  uint32_t before_effect_{0};
  bool started_{false}, waiting_{false}, testing_{false}, before_on_{true}, before_known_{false};
};

}  // namespace esphome::hdmi_syncbox
