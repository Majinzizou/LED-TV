#include "led_local.h"

#include <WiFi.h>

#include "esphome/core/helpers.h"
#include "esphome/components/captive_portal/captive_portal.h"

namespace esphome::led_local {

void LedLocal::setup() {
  this->pref_ = global_preferences->make_preference<Stored>(fnv1_hash("led_moods_v1"), true);
  if (!this->pref_.load(&this->moods_))
    this->moods_ = {};
  this->moods_.text[MAX_MOODS] = 0;
  web_server_base::global_web_server_base->add_handler_without_auth(this);
}

bool LedLocal::allowed_(AsyncWebServerRequest *request) const {
  // The rescue Wi-Fi has its own password.
  if (captive_portal::global_captive_portal != nullptr && captive_portal::global_captive_portal->is_active())
    return true;
  const AsyncWebHeader *host = request->getHeader("Host");
  return host != nullptr && home_name(host->value().c_str()) &&
         same_network(uint32_t(request->client()->remoteIP()), uint32_t(WiFi.localIP()), uint32_t(WiFi.subnetMask()));
}

bool LedLocal::canHandle(AsyncWebServerRequest *request) const {
  return request->url() == "/moods" || !this->allowed_(request);
}

void LedLocal::handleBody(AsyncWebServerRequest *request, uint8_t *data, size_t len, size_t index, size_t total) {
  if (total > MAX_MOODS || index + len > total || request->url() != "/moods" || !this->allowed_(request))
    return;
  if (index == 0 && request->_tempObject == nullptr)
    request->_tempObject = calloc(1, MAX_MOODS + 1);  // Freed with the request.
  if (request->_tempObject != nullptr)
    memcpy(static_cast<char *>(request->_tempObject) + index, data, len);
}

void LedLocal::handleRequest(AsyncWebServerRequest *request) {
  if (!this->allowed_(request)) {
    request->send(403, "text/plain", "LED TV: home network only / uniquement sur le Wi-Fi de la maison");
    return;
  }
  if (request->method() == HTTP_GET) {
    AsyncWebServerResponse *response = request->beginResponse(200, "application/json", this->moods_.text);
    response->addHeader("Cache-Control", "no-store");
    request->send(response);
    return;
  }
  // Another site cannot send this header without a permission that the box never gives.
  const char *body = static_cast<const char *>(request->_tempObject);
  if (request->method() != HTTP_POST || request->getHeader("X-Led") == nullptr) {
    request->send(403);
  } else if (body == nullptr || !whole_list(body)) {
    request->send(400);
  } else {
    strncpy(this->moods_.text, body, MAX_MOODS);
    // Requests run in the network task; flash writes belong to the main loop.
    this->defer([this]() {
      this->pref_.save(&this->moods_);
      global_preferences->sync();
    });
    request->send(200);
  }
}

}  // namespace esphome::led_local
