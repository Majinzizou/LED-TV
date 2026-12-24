#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>

namespace esphome::hdmi_syncbox {

// Turns an HDR10 picture read as plain RGB back into ordinary colours:
// PQ (SMPTE ST 2084) to linear light, BT.2020 to BT.709 primaries, then the sRGB curve.
class HdrConverter {
 public:
  // white_nits is the brightness shown as full white, 203 nits in ITU-R BT.2408.
  // contrast darkens the middle tones and leaves black and white alone; 1 is the plain sRGB curve.
  void build(float white_nits, float contrast = 1.0f) {
    for (int i = 0; i < 256; i++) {
      const float p = powf(i / 255.0f, 1.0f / 78.84375f);
      const float n = std::max(p - 0.8359375f, 0.0f) / (18.8515625f - 18.6875f * p);
      const float light = powf(n, 1.0f / 0.1593017578125f) * (10000.0f / white_nits);
      this->linear_[i] = (uint32_t) (std::min(light, MAX_LIGHT) * ONE + 0.5f);
    }
    // Indexed by the square root, which keeps the dark end precise.
    for (int i = 0; i <= STEPS; i++) {
      const float v = (float) i * i / (STEPS * STEPS);
      this->encode_[i] = 255.0f * (v <= 0.0031308f ? 12.92f * v : 1.055f * powf(v, 1.0f / 2.4f) - 0.055f);
      this->contrast_[i] = contrast <= 1.0f ? 1.0f : powf((float) i / STEPS, contrast - 1.0f);
    }
  }
  // Light of one PQ code. Average these, not the codes: light adds up, PQ codes do not.
  uint32_t linear(uint8_t code) const { return this->linear_[code]; }
  // Takes summed light and the total weight, returns sRGB 0..255.
  void convert(uint32_t sum_r, uint32_t sum_g, uint32_t sum_b, uint32_t weight, float &r, float &g, float &b) const {
    const float k = 1.0f / ((float) ONE * weight);
    const float lr = sum_r * k, lg = sum_g * k, lb = sum_b * k;
    float o[3] = {1.660491f * lr - 0.587641f * lg - 0.072850f * lb,
                  -0.124550f * lr + 1.132900f * lg - 0.008349f * lb,
                  -0.018151f * lr - 0.100579f * lg + 1.118730f * lb};
    // Roll highlights off instead of cutting them, scaling all channels alike to keep the hue.
    const float peak = std::max(o[0], std::max(o[1], o[2]));
    float scale = 1.0f;
    if (peak > KNEE) {
      const float over = (peak - KNEE) / (1.0f - KNEE);
      scale = (KNEE + (1.0f - KNEE) * over / (1.0f + over)) / peak;
    }
    for (float &v : o) {
      const float x = sqrtf(std::max(v, 0.0f) * scale) * STEPS;
      const int i = std::min((int) x, STEPS - 1);
      v = this->encode_[i] + (this->encode_[i + 1] - this->encode_[i]) * (x - i);
    }
    // Contrast follows the brightest channel, so that hue and saturation stay the same.
    const float x = std::max(o[0], std::max(o[1], o[2])) * (STEPS / 255.0f);
    const int i = std::min((int) x, STEPS - 1);
    const float gain = this->contrast_[i] + (this->contrast_[i + 1] - this->contrast_[i]) * (x - i);
    r = o[0] * gain;
    g = o[1] * gain;
    b = o[2] * gain;
  }

 protected:
  static constexpr int STEPS = 128;
  static constexpr uint32_t ONE = 16384;     // Reference white.
  static constexpr float MAX_LIGHT = 10.0f;  // Keeps the weighted sums within 32 bits.
  static constexpr float KNEE = 0.8f;
  uint32_t linear_[256];
  float encode_[STEPS + 1];
  float contrast_[STEPS + 1];
};

}  // namespace esphome::hdmi_syncbox
