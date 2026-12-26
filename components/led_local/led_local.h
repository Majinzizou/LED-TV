#pragma once

#include "rules.h"

#include "esphome/core/component.h"
#include "esphome/core/preferences.h"
#include "esphome/components/web_server_base/web_server_base.h"

namespace esphome::led_local {

// First in line on the web server: refuses visitors from outside the home network, serves /moods
// and the page's script, which phones may keep.
// Everything else goes on to ESPHome's own handlers.
class LedLocal : public Component, public AsyncWebHandler {
 public:
  void setup() override;
  // After Wi-Fi, before the web server registers its own handlers.
  float get_setup_priority() const override { return setup_priority::WIFI - 0.5f; }

  bool canHandle(AsyncWebServerRequest *request) const override;
  void handleRequest(AsyncWebServerRequest *request) override;
  void handleBody(AsyncWebServerRequest *request, uint8_t *data, size_t len, size_t index, size_t total) override;

 protected:
  static constexpr size_t MAX_MOODS = 3000;
  struct Stored {
    char text[MAX_MOODS + 1];
  };
  bool allowed_(AsyncWebServerRequest *request) const;

  char script_tag_[11]{};
  Stored moods_{};  // JSON written and checked by the page.
  ESPPreferenceObject pref_;
};

}  // namespace esphome::led_local
