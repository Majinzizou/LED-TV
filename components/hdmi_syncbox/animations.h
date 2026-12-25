#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>

namespace esphome::hdmi_syncbox {

// No ESPHome dependency here: tested on a PC. Colours are 0xRRGGBB. Blocks are counted along the TV,
// from the bottom left to the bottom right, only those that light up.
constexpr float TURN = 6.2831853f;

inline uint32_t mix_colour(uint32_t a, uint32_t b, float t) {
  t = std::clamp(t, 0.0f, 1.0f);
  uint32_t out = 0;
  for (int shift = 0; shift <= 16; shift += 8) {
    const float x = (a >> shift) & 0xFF, y = (b >> shift) & 0xFF;
    out |= (uint32_t) lroundf(x + (y - x) * t) << shift;
  }
  return out;
}
inline uint32_t dim_colour(uint32_t c, float level) { return mix_colour(0, c, level); }
// The same number in 0..1 for the same input, with no visible order.
inline float scatter(uint32_t x) {
  x = (x ^ 61) ^ (x >> 16);
  x *= 9;
  x ^= x >> 4;
  x *= 0x27d4eb2d;
  x ^= x >> 15;
  return (x & 0xFFFF) / 65536.0f;
}

enum PaintMotion : uint8_t { STILL, SPIN, BREATHE, TWINKLE };
// Blocks per second for speed 1 to 9.
inline float paint_rate(int speed) { return 0.3f * powf(1.5f, std::clamp(speed, 1, 9) - 1); }

// Colour of block `place` of `count` in a moving drawing. `moved` grows by paint_rate() each second.
inline uint32_t moving_paint(PaintMotion motion, float moved, const uint32_t *paint, int place, int count) {
  if (place < 0 || place >= count)
    return 0;
  if (motion == SPIN) {
    float from = fmodf(place - moved, count);
    if (from < 0)
      from += count;
    const int a = std::min((int) from, count - 1);
    return mix_colour(paint[a], paint[(a + 1) % count], from - a);
  }
  if (motion == BREATHE)
    return dim_colour(paint[place], 0.15f + 0.85f * (0.5f + 0.5f * cosf(TURN * moved / 8)));
  if (motion == TWINKLE) {
    const float own = scatter(place + 1);
    return dim_colour(paint[place], 0.2f + 0.8f * (0.5f + 0.5f * sinf(TURN * (moved / 5 * (0.7f + 0.6f * own) + own))));
  }
  return paint[place];
}

// Blue on one half, red on the other, changing sides about once a second.
inline uint32_t police(uint32_t ms, int place, int count) {
  const uint32_t step = ms % 1200;
  const bool left = place * 2 < count, blue = step < 600;
  const float beat = (step % 600) / 600.0f;
  return left == blue ? dim_colour(blue ? 0x0020FF : 0xFF0000, 1.0f - 0.7f * beat) : 0;
}

// Slow green, turquoise and purple curtains.
inline uint32_t aurora(uint32_t ms, int place, int count) {
  // Each wave counts its own time from zero: a float of seconds would move in steps after a few weeks.
  const auto turn = [ms](uint32_t seconds) { return (ms % (seconds * 1000)) / (seconds * 1000.0f); };
  const float x = place / (float) std::max(1, count);
  const float a = 0.5f + 0.5f * sinf(TURN * (x * 1.3f + turn(19))), b = 0.5f + 0.5f * sinf(TURN * (x * 0.8f - turn(31) + 0.3f));
  return dim_colour(mix_colour(mix_colour(0x00FF50, 0x00C8B4, a), 0x7814FF, b * b), 0.25f + 0.75f * (0.5f + 0.5f * sinf(TURN * (x * 2 + turn(13)))));
}

// Dark blue sky; every few seconds two quick flashes, stronger around one spot.
inline uint32_t storm(uint32_t ms, int place, int count) {
  constexpr uint32_t EVERY = 3200;
  const uint32_t slot = ms / EVERY;
  const float t = (float) (ms % EVERY) - 1500 * scatter(slot * 2 + 1), spot = scatter(slot * 2 + 2) * count;
  float flash = 0;
  if (t >= 0)
    flash = std::max(expf(-t / 70), t >= 380 ? 0.8f * expf(-(t - 380) / 220) : 0.0f);
  const float near = std::max(0.25f, 1.0f - fabsf(place - spot) / std::max(1.0f, count * 0.45f));
  return mix_colour(0x040A28, 0xD2E1FF, flash * near);
}

// A bright head with a fading tail, from the bottom left to the bottom right, again and again.
inline uint32_t comet(uint32_t ms, uint32_t colour, int place, int count) {
  constexpr float TAIL = 7;
  const float lap = count + TAIL, head = fmodf(ms % 3600000 * 0.009f, lap), behind = head - place;
  if (behind < -1 || behind > TAIL)
    return 0;
  const float level = behind < 0 ? 1 + behind : (1 - behind / TAIL) * (1 - behind / TAIL);
  return dim_colour(colour, level);
}

}  // namespace esphome::hdmi_syncbox
