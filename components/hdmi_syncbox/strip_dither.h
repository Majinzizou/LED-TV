#pragma once

#include <cstdint>

namespace esphome::hdmi_syncbox {

// The target and error are both in quarters of one 8-bit RGB code.
inline uint8_t dither_strip_quarters(uint16_t target, int8_t &error) {
  const int value = target + error;
  const int level = (value + 2) / 4;
  error = static_cast<int8_t>(value - level * 4);
  return static_cast<uint8_t>(level);
}

inline uint8_t strip_output_level(uint16_t target, bool dither, int8_t &error) {
  if (dither)
    return dither_strip_quarters((static_cast<uint32_t>(target) + 32U) / 64U, error);
  error = 0;
  return (static_cast<uint32_t>(target) + 128U) / 256U;
}

// 18 mA per fully lit channel is the usual limit of a 12 V three-LED WS2811 block (assumed, not measured).
// 1200 mA for the strip leaves 300 mA of the supply to the electronics. 16 white blocks need 864 mA.
constexpr uint32_t STRIP_CHANNEL_MA = 18, STRIP_BUDGET_MA = 1200;

// Brightness factor out of 256 for the sum of all lit channel values.
constexpr uint32_t strip_power_scale(uint32_t load) {
  constexpr uint32_t limit = STRIP_BUDGET_MA * 255U / STRIP_CHANNEL_MA;
  return load <= limit ? 256U : limit * 256U / load;
}

// Painted colours: six hex digits per zone, zone 0 first. Returns 0xRRGGBB, or -1 when the text has no valid colour there.
inline int32_t paint_colour(const char *text, size_t length, size_t zone) {
  if (zone >= length / 6)
    return -1;
  int32_t value = 0;
  for (size_t i = zone * 6; i < zone * 6 + 6; i++) {
    const char c = text[i];
    const int digit = c >= '0' && c <= '9' ? c - '0' : c >= 'a' && c <= 'f' ? c - 'a' + 10 : c >= 'A' && c <= 'F' ? c - 'A' + 10 : -1;
    if (digit < 0)
      return -1;
    value = value * 16 + digit;
  }
  return value;
}

// Loading bar: how full block `position` of `count` is, 0 to 1. The first block lights at once, to show that it started.
inline float bar_level(float done, int position, int count) {
  const float filled = std::max(done * count, 0.3f);
  return std::min(1.0f, std::max(0.0f, filled - position));
}

// Gain for one zone: the brightest channel never goes past full, so the hue does not change.
inline float power_gain(float power, float peak) { return power * peak > 255.0f ? (peak < 255.0f ? 255.0f / peak : 1.0f) : power; }

}  // namespace esphome::hdmi_syncbox
