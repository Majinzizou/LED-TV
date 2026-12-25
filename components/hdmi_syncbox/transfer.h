#pragma once

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstring>

namespace esphome::hdmi_syncbox {

// One capture as the HDMI chip sends it: a bare grid of pixels ("stock"), or an SBG2 packet with its own size and checksum.
static constexpr uint16_t SBG2_HEADER = 16;
static constexpr uint16_t SBG2_PIXELS = 48 * 27 * 3;
static constexpr uint16_t SBG2_TRANSFER = SBG2_HEADER + SBG2_PIXELS + 512;

struct Transfer {
  enum Kind : uint8_t { PICTURE, STATUS, PARTIAL } kind;
  bool sbg2;
  uint8_t w, h;
  const uint8_t *pixels;
  size_t bytes() const { return size_t(this->w) * this->h * 3; }
};

inline size_t transfer_guard(size_t stock_size, size_t capacity) { return std::min<size_t>(4, capacity - stock_size); }

// CS can end a transfer before the DMA buffer fills. Clear old SBX1
// trailers and mark both sides of the headerless frame boundary.
inline void arm_transfer(uint8_t *rx, size_t stock_size, size_t capacity, uint8_t marker) {
  memset(rx, 0, capacity);
  rx[stock_size - 3] = marker;
  rx[stock_size - 2] = static_cast<uint8_t>(~marker);
  rx[stock_size - 1] = marker;
  memset(rx + stock_size, 0xA5, transfer_guard(stock_size, capacity));
}

inline bool marker_left(const uint8_t *rx, size_t stock_size, uint8_t marker) {
  return rx[stock_size - 3] == marker && rx[stock_size - 2] == static_cast<uint8_t>(~marker) &&
         rx[stock_size - 1] == marker;
}

// Length of the transfer, from the bytes that changed. Trailing zeros of a short transfer do not show.
inline size_t transfer_length(const uint8_t *rx, size_t stock_size, size_t capacity, uint8_t marker) {
  const size_t guard = transfer_guard(stock_size, capacity);
  size_t end = capacity;
  while (end > stock_size + guard && rx[end - 1] == 0)
    end--;
  if (end == stock_size + guard)
    while (end > stock_size && rx[end - 1] == 0xA5)
      end--;
  if (end == stock_size && marker_left(rx, stock_size, marker)) {
    end -= 3;
    while (end > 0 && rx[end - 1] == 0)
      end--;
  }
  return end;
}

inline Transfer read_transfer(const uint8_t *rx, size_t stock_size, size_t capacity, uint8_t marker, uint8_t stock_w,
                              uint8_t stock_h) {
  if (memcmp(rx, "SBG2", 4) == 0) {
    Transfer t{Transfer::PARTIAL, true, rx[4], rx[5], rx + SBG2_HEADER};
    if (rx[6] != static_cast<uint8_t>(~t.w) || rx[7] != static_cast<uint8_t>(~t.h) || !(rx[11] & 1) ||
        rx[12] != 0x5A || rx[13] != 0xA5 || rx[14] != 0xC3 || rx[15] != 0x3C || t.w > 48 || t.h > 27)
      return t;
    if (t.w == 0 || t.h == 0)
      t.kind = Transfer::STATUS;  // Must not keep the HDMI signal alive.
    else if (memcmp(t.pixels + t.bytes(), "SBX1", 4) == 0)
      t.kind = Transfer::PICTURE;
    return t;
  }
  Transfer t{Transfer::PARTIAL, false, stock_w, stock_h, rx};
  if (!marker_left(rx, stock_size, marker) && t.bytes() <= stock_size &&
      memcmp(rx + stock_size, "\xA5\xA5\xA5\xA5", transfer_guard(stock_size, capacity)) == 0)
    t.kind = Transfer::PICTURE;
  return t;
}

// One picture handed from the capture task to the main loop. The newest one wins: a busy loop must not show an old one.
// The capture task has the higher priority, so the loop never sees a half-written picture.
class FrameSlot {
 public:
  // Capture task. False while the loop is reading: this picture is lost.
  bool begin_write() {
    if (this->reading_)
      return false;
    this->replaced_ = this->ready_;
    this->ready_ = false;
    return true;
  }
  void end_write() { this->ready_ = true; }
  bool replaced() const { return this->replaced_; }
  // Main loop, with interrupts locked.
  bool take() {
    const bool ready = this->ready_;
    this->reading_ = ready;
    return ready;
  }
  // In this order: a picture written in between must not be thrown away.
  void release() {
    this->ready_ = false;
    this->reading_ = false;
  }

 private:
  volatile bool ready_{false}, reading_{false};
  bool replaced_{false};
};

inline bool checksum_ok(const Transfer &t, const uint8_t *rx) {
  if (!t.sbg2)
    return true;  // A bare grid carries none.
  uint32_t sum = 0;
  for (size_t i = 0; i < t.bytes(); ++i)
    sum += t.pixels[i];
  return static_cast<uint16_t>(sum) == (rx[9] | (rx[10] << 8));
}

}  // namespace esphome::hdmi_syncbox
