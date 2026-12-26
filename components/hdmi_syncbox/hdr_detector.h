#pragma once

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>

namespace esphome::hdmi_syncbox {

// The factory capture firmware sends 16x16 bare pixels and no HDR state, so the picture itself has to tell.
// Ordinary video regularly holds near-white or pure colours. HDR10 read as plain RGB almost never does: white sits
// near 148 and BT.2020 dulls every colour. Entering HDR needs stricter evidence than staying in it, and anything
// in between, black or nearly uniform keeps the current mode.
// Colours tell at any brightness: decoded as HDR10, ordinary video asks for colours that no screen or game can make.
class HdrDetector {
 public:
  HdrDetector() {
    for (int i = 0; i < 256; i++) {
      const float e = std::pow(i / 255.0f, 1 / 78.84375f);
      const float n = std::pow(std::max(e - 0.8359375f, 0.0f) / (18.8515625f - 18.6875f * e), 1 / 0.1593017578f);
      this->light_[i] = std::lround(n * 640000.0f);
    }
  }
  static constexpr uint32_t SAMPLE_MS = 95, GAP_MS = 700;
  static constexpr uint32_t ENTER_MS = 300, LEAVE_MS = 300;
  // After a hole in the picture (HDMI switch, console restarting the link) the source may be another one.
  static constexpr uint32_t FRESH_MS = 20000, FRESH_ENTER_MS = 90, FRESH_LEAVE_MS = 190, WEAK_LEAVE_MS = 300;  // 90: one picture, 190: two
  // This source has already shown ordinary video: a start-up logo costs little, a film or a real HDR exit the most.
  static constexpr uint32_t REENTER_MS = 60000, REENTER_PER_SDR = 2;
  static constexpr int LIT = 20, PART = 10;  // Colours count from this level, when a tenth of the lit cells agree.
  // Negative light once back in ordinary (BT.709) colours, in % of the strongest channel. The purest P3 green, the limit
  // of HDR games and films, reaches 22.
  static constexpr int BEYOND_SURE = 30, BEYOND_DOUBT = 23, BEYOND_PART = 20, BEYOND_LIT = 16;
  static constexpr int SEEN = 6;  // Dark cells prove nothing: a dark HDR game shows as many as a dark film.
  static constexpr int SPARK = 115, SPARKS = 4;  // A dark scene still counts with a few cells this bright.
  static constexpr int BRIGHT = 90, UNIFORM = 20;
  static constexpr int ENTER_PEAK = 175, ENTER_PURITY = 5;
  static constexpr int WEAK_PEAK = 184;  // Measured peaks: up to 185 in HDR, on a single cell; 185 to 193 from a dull SDR source.
  static constexpr int LEAVE_PEAK = 215;
  enum Verdict : uint8_t { IGNORED, DOUBT, LIKE_SDR, LIKE_HDR };

  bool hdr() const { return this->hdr_; }
  bool fresh() const { return this->fresh_; }  // Just after a hole: maybe another source.
  // Last sample, for diagnostics.
  uint8_t peak[3]{}, vivid[3]{};
  Verdict verdict{IGNORED};
  bool pure{false};  // Colours purer than HDR usually gives, not enough to be sure.
  uint16_t wide{0};  // Cells brighter than an HDR white page.

  // Returns true when the mode changes.
  bool observe(const uint8_t *p, size_t cells, uint8_t ir, uint8_t ig, uint8_t ib, uint32_t now) {
    if (now - this->last_frame_ > GAP_MS) {  // Consoles renegotiate the link when HDR is toggled: collect afresh.
      this->seen_sdr_ = this->unsure_ = false;
      this->sdr_ms_ = 0;
      this->enter_ = this->leave_ = 0;
      this->fresh_ = true;
      this->fresh_since_ = now;
    }
    if (now - this->fresh_since_ > FRESH_MS)
      this->fresh_ = false;
    this->last_frame_ = now;
    const uint32_t elapsed = now - this->last_sample_;
    if (elapsed < SAMPLE_MS)
      return false;
    this->last_sample_ = now;
    // The first picture after a hole counts once, not for the hole.
    const uint32_t dt = this->fresh_ && this->fresh_since_ == now ? SAMPLE_MS : std::min<uint32_t>(elapsed, 250);
    this->verdict = this->judge_(p, cells, ir, ig, ib);
    if (this->verdict == LIKE_SDR) {
      this->sdr_ms_ = std::min(this->sdr_ms_ + dt, uint32_t{REENTER_MS});
      this->enter_ = 0;
      this->unsure_ = false;
      if (!this->hdr_) {
        this->seen_sdr_ = true;
      } else if ((this->leave_ += dt) >= (this->fresh_ ? FRESH_LEAVE_MS : LEAVE_MS)) {
        this->hdr_ = false;
        if (!this->fresh_)  // Just after a hole it may only be a start-up logo.
          this->sdr_ms_ = REENTER_MS;
        this->seen_sdr_ = true;
        this->leave_ = 0;
        return true;
      }
    } else if (this->verdict == DOUBT && (this->pure || this->wide * 32 >= cells)) {
      // Too bright or too pure over a wide area for HDR, not enough to be sure. Not remembered as SDR: HDR may come back at once.
      this->enter_ = 0;
      if (this->hdr_ && this->fresh_ && (this->leave_ += dt) >= WEAK_LEAVE_MS) {
        this->hdr_ = false;
        this->unsure_ = true;  // Come back quickly if the picture looks like HDR after all.
        this->leave_ = 0;
        return true;
      }
    } else if (this->verdict == LIKE_HDR) {
      this->leave_ -= std::min(this->leave_, dt / 4);
      const uint32_t wait = this->seen_sdr_ ? std::min(ENTER_MS + REENTER_PER_SDR * this->sdr_ms_, uint32_t{REENTER_MS})
                            : this->fresh_ || this->unsure_ ? FRESH_ENTER_MS
                                                            : ENTER_MS;
      if (!this->hdr_ && (this->enter_ += dt) >= wait) {
        this->hdr_ = true;
        this->enter_ = 0;
        return true;
      }
    }
    return false;
  }

 protected:
  Verdict judge_(const uint8_t *p, size_t cells, uint8_t ir, uint8_t ig, uint8_t ib) {
    size_t bright = 0, near_sdr = 0, sure_sdr = 0, above = 0;
    size_t seen = 0, lit = 0, vivid_some = 0, beyond_sure = 0, beyond_doubt = 0;
    int top = -1, best = -1, low[3] = {255, 255, 255}, high[3] = {0, 0, 0};
    for (size_t i = 0; i < cells; i++, p += 3) {
      const int c[3] = {p[ir], p[ig], p[ib]};
      for (int k = 0; k < 3; k++) {
        low[k] = std::min(low[k], c[k]);
        high[k] = std::max(high[k], c[k]);
      }
      const int hi = std::max(c[0], std::max(c[1], c[2])), lo = std::min(c[0], std::min(c[1], c[2]));
      const int mid = c[0] + c[1] + c[2] - hi - lo;
      if (hi > top) {
        top = hi;
        std::copy(c, c + 3, this->peak);
      }
      seen += hi >= SEEN;
      if (hi < LIT)
        continue;
      // A wide-gamut HDR red also loses its blue entirely, but keeps about half as much green.
      const bool wide_red = hi == c[0] && mid * 20 >= hi * 8 && mid * 20 <= hi * 13;
      lit++;
      vivid_some += !wide_red && lo * 25 < hi * 9;  // Weakest channel under 36 % of the strongest.
      const int beyond = this->beyond_(c, hi);
      beyond_sure += beyond >= BEYOND_SURE;
      beyond_doubt += beyond >= BEYOND_DOUBT;
      if (hi < BRIGHT)
        continue;
      bright++;
      if (hi - lo > best) {
        best = hi - lo;
        std::copy(c, c + 3, this->vivid);
      }
      near_sdr += hi > ENTER_PEAK || (lo * ENTER_PURITY < hi && !wide_red);
      above += hi >= WEAK_PEAK;
      sure_sdr += hi >= LEAVE_PEAK;
    }
    this->wide = above;
    const int spread = std::max(high[0] - low[0], std::max(high[1] - low[1], high[2] - low[2]));
    this->pure = false;
    if (seen * 16 < cells || spread < UNIFORM)
      return IGNORED;
    const bool enough = bright * 8 >= cells;
    const bool coloured = lit >= BEYOND_LIT;
    if ((enough && sure_sdr >= 2) || (coloured && beyond_sure * BEYOND_PART >= lit))
      return LIKE_SDR;
    this->pure = coloured && beyond_doubt * BEYOND_PART >= lit;
    if (this->pure)
      return DOUBT;
    if (!enough && (top < SPARK || bright < SPARKS))
      return IGNORED;
    return near_sdr == 0 && vivid_some * PART < lit ? LIKE_HDR : DOUBT;
  }
  // How far a cell lies outside ordinary colours once decoded as HDR10, in %. Rounding is counted in favour of HDR.
  int beyond_(const int *c, int hi) const {
    int32_t l[3];
    for (int k = 0; k < 3; k++)
      l[k] = this->light_[c[k] == hi ? hi - 1 : c[k] + 1];
    const int32_t r = (1700 * l[0] - 602 * l[1] - 75 * l[2]) / 1024, g = (-128 * l[0] + 1160 * l[1] - 8 * l[2]) / 1024;
    const int32_t b = (-19 * l[0] - 103 * l[1] + 1146 * l[2]) / 1024;
    const int32_t most = std::max(r, std::max(g, b)), least = std::min(r, std::min(g, b));
    return least >= 0 || most <= 0 ? 0 : -least * 100 / most;
  }
  int32_t light_[256];  // Light of each HDR10 code, in 1/64 nit.
  uint32_t last_frame_{0}, last_sample_{0};
  uint32_t enter_{0}, leave_{0}, fresh_since_{0}, sdr_ms_{0};
  bool hdr_{false}, seen_sdr_{false}, fresh_{false}, unsure_{false};
};

}  // namespace esphome::hdmi_syncbox
