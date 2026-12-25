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
