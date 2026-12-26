#pragma once

#include <cstdint>
#include <cstring>

namespace esphome::led_local {

// No ESPHome dependency here: tested on a PC.

// Same network as the box. Addresses and mask in the same byte order.
inline bool same_network(uint32_t visitor, uint32_t box, uint32_t mask) {
  return visitor != 0 && box != 0 && mask != 0 && ((visitor ^ box) & mask) == 0;
}

// Names a home network can give to the box. A web site that points its own name at the box
// (DNS rebinding) arrives with that name, and is refused.
inline bool home_name(const char *host) {
  const size_t len = strcspn(host, ":");
  if (len == 0)
    return false;
  bool number = true, dot = false;
  for (size_t i = 0; i < len; i++) {
    number &= (host[i] >= '0' && host[i] <= '9') || host[i] == '.';
    dot |= host[i] == '.';
  }
  if (number || !dot)
    return true;
  for (const char *end : {".local", ".lan", ".home", ".home.arpa", ".internal", ".box"}) {
    const size_t n = strlen(end);
    if (len > n && strncasecmp(host + len - n, end, n) == 0)
      return true;
  }
  return false;
}

// A complete JSON list. One cut short would stop every page from reading the moods.
inline bool whole_list(const char *text) {
  const size_t len = strlen(text);
  return len >= 2 && text[0] == '[' && text[len - 1] == ']';
}

// Fingerprint of the page's script, quoted as a web browser expects it.
inline void fingerprint(const uint8_t *data, size_t size, char out[11]) {
  uint32_t hash = 2166136261u;
  for (size_t i = 0; i < size; i++)
    hash = (hash ^ data[i]) * 16777619u;
  out[0] = out[9] = '"';
  out[10] = 0;
  for (int i = 8; i > 0; i--, hash >>= 4)
    out[i] = "0123456789abcdef"[hash & 15];
}
// The phone already holds this exact script. It may name several copies.
inline bool same_copy(const char *held, const char *tag) { return strstr(held, tag) != nullptr; }

// Dim light at night. Minutes since midnight; the same start and end means never.
inline bool is_night(int now, int start, int end) {
  if (now < 0 || start == end)
    return false;
  return start < end ? now >= start && now < end : now >= start || now < end;
}
// True once, when the clock reaches the chosen minute. Never right after a start.
inline bool reached(int before, int now, int at) { return before >= 0 && now != before && now == at; }
// One step per second: a full change takes about a minute.
inline float night_step(float level, float target) {
  constexpr float STEP = 1.0f / 60;
  return level < target ? (level + STEP < target ? level + STEP : target) : level - STEP > target ? level - STEP : target;
}

}  // namespace esphome::led_local
