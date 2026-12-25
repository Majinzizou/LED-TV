#pragma once

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

namespace esphome::hdmi_syncbox {

// No ESPHome dependency here: tested on a PC.

// Holds back small trembling of the picture and lets real changes through at once.
// Trembling goes both ways. A small change that keeps the same direction is a slow fade: follow it without delay.
class Steady {
 public:
  void apply(std::vector<float> &rgb, bool reset) {
    if (reset || this->shown_.size() != rgb.size()) {
      this->shown_ = rgb;
      this->run_.assign(rgb.size() / 3, 0);
      return;
    }
    for (size_t i = 0; i + 2 < rgb.size(); i += 3) {
      float change = 0.0f, level = 0.0f, way = 0.0f;
      for (size_t c = i; c < i + 3; c++) {
        change = std::max(change, std::abs(rgb[c] - this->shown_[c]));
        level = std::max({level, rgb[c], this->shown_[c]});
        way += rgb[c] - this->shown_[c];
      }
      // The three channels move together, so that the hue does not wander.
      const float quiet = 1.5f + 0.02f * level, loud = 3.0f * quiet;
      const float part = std::clamp((change - quiet) / (loud - quiet), 0.0f, 1.0f);
      int8_t &run = this->run_[i / 3];  // Pictures in a row going up (> 0) or down (< 0).
      if (way > 0.0f)
        run = std::clamp(run + 1, 1, FADE);
      else if (way < 0.0f)
        run = std::clamp(run - 1, -FADE, -1);
      else
        run = 0;
      const float step = std::abs(run) >= FADE ? 1.0f : SLOW + (1.0f - SLOW) * part;
      for (size_t c = i; c < i + 3; c++)
        rgb[c] = this->shown_[c] += (rgb[c] - this->shown_[c]) * step;
    }
  }

 private:
  static constexpr float SLOW = 0.15f;  // Never zero: the exact colour is always reached.
  static constexpr int FADE = 4;
  std::vector<float> shown_;
  std::vector<int8_t> run_;
};

// Lifts dark scenes a little and calms very bright ones, too slowly to be seen moving.
class AutoPower {
 public:
  static constexpr float DARK = 1.25f, BRIGHT = 0.9f;
  static float target(float level) {
    return DARK + (BRIGHT - DARK) * std::clamp((level - 40.0f) / 140.0f, 0.0f, 1.0f);
  }
  float update(const std::vector<float> &rgb, uint32_t now_ms) {
    const float dt = std::min<uint32_t>(now_ms - this->last_ms_, 500U) / 1000.0f;
    this->last_ms_ = now_ms;
    float sum = 0.0f;
    size_t lit = 0;
    for (size_t i = 0; i + 2 < rgb.size(); i += 3) {
      const float peak = std::max({rgb[i], rgb[i + 1], rgb[i + 2]});
      if (peak > 0.0f) {  // Slots outside the picture stay at zero.
        sum += peak;
        lit++;
      }
    }
    if (lit != 0 && sum / lit > 3.0f)  // A black screen says nothing about the scene.
      this->gain_ += (target(sum / lit) - this->gain_) * std::min(1.0f, dt / 4.0f);
    return this->gain_;
  }

 private:
  float gain_{1.0f};
  uint32_t last_ms_{0};
};

}  // namespace esphome::hdmi_syncbox
