// Tests sur PC du code du boitier : veille, minuterie, coupures HDMI, puissance, blocs.
#include <string>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <vector>
#include "../components/hdmi_syncbox/animations.h"
#include "../components/hdmi_syncbox/input_activity.h"
#include "../components/hdmi_syncbox/frame_timing.h"
#include "../components/hdmi_syncbox/keeper.h"
#include "../components/hdmi_syncbox/picture.h"
#include "../components/hdmi_syncbox/strip_dither.h"
#include "../components/led_local/rules.h"
using namespace esphome::hdmi_syncbox;
static int bad = 0, done = 0;
#define OK(name, cond) do { done++; if (!(cond)) { bad++; printf("RATE %s (ligne %d)\n", name, __LINE__); } } while (0)

enum Side : uint8_t { SIDE_LEFT, SIDE_TOP, SIDE_RIGHT, SIDE_BOTTOM };
struct Segment { uint8_t side; float t0, t1; };
struct SyncBox {
  float strip_cm_ = 260, width_cm_ = 71, height_cm_ = 40, start_cm_ = 0;
  uint8_t strip_zones_ = 28;
  bool clockwise_ = true;
  uint32_t lit_zones_ = 0, zones_off_ = 0;
  std::vector<Segment> seq_;
  std::vector<float> hdmi_levels_ = std::vector<float>(84, 50.0f);
  void build_sequence_();
};
#include "build/sequence.inc"

using K = Keeper;
struct Box {  // Ce que fait le YAML avec les actions.
  Keeper k;
  K::Input in{true, K::FOLLOWS, 1, true, true, 5, false};
  K::Action last = K::NOTHING;
  void tick(int n = 1) {
    while (n--) {
      const auto a = k.tick(in);
      if (a != K::NOTHING) last = a;
      if (a == K::TURN_OFF) in.on = false;
      if (a == K::STANDBY) in.mode = K::STANDS_BY;
      if (a == K::FOLLOW) { in.on = true; in.mode = K::FOLLOWS; in.effect = 1; }
      if (a == K::END_TEST) { in.effect = k.before_effect(1); in.mode = in.effect == 1 ? K::FOLLOWS : K::OTHER; in.on = k.before_on(); }
    }
  }
  void test() { k.touch_test(); in.on = true; in.mode = K::TESTS; in.effect = 12; }
};

int main() {
  { Box b; b.tick(); b.k.set_sleep(30); b.tick(1799); OK("minuterie : encore allume", b.in.on && b.k.sleep_minutes() == 1); b.tick(); OK("minuterie : eteint", !b.in.on);
    b.tick(60); OK("minuterie : ne se rallume pas avec l'image", !b.in.on && !b.k.waiting()); }
  { Box b; b.tick(); b.k.set_sleep(30); b.tick(10); b.k.set_sleep(30); b.tick(1795); OK("minuterie relancee", b.in.on); b.k.set_sleep(0); b.tick(100); OK("minuterie annulee", b.in.on && b.k.sleep_minutes() == 0); }
  { Box b; b.tick(); b.k.set_sleep(1); b.in.mode = K::OTHER; b.in.effect = 0; b.tick(60); OK("minuterie en couleur fixe", !b.in.on); }
  { Box b; b.in.on = false; b.k.set_sleep(30); b.tick(); OK("minuterie sans lumiere", b.k.sleep_minutes() == 0); }
  { Box b; b.tick(); b.in.signal = b.in.picture = false; b.tick(299); OK("veille : attend 5 min", b.in.on); b.tick(); OK("veille : eteint", !b.in.on && b.k.waiting());
    b.in.signal = b.in.picture = true; b.tick(); OK("veille : reprend avec l'image", b.in.on && b.in.mode == K::FOLLOWS); }
  { Box b; b.tick(); b.in.picture = false; b.tick(599); OK("image noire : 10 min avec signal", b.in.on); b.tick(); OK("image noire : eteint apres 10 min", !b.in.on); }
  { Box b; b.k.set_waiting(true); b.in.on = false; b.in.picture = false; b.tick(5); OK("coupure de courant : attend", !b.in.on); b.in.picture = true; b.tick(); OK("coupure de courant : se rallume avec la console", b.in.on); }
  { Box b; b.tick(); b.in.on = false; b.tick(100); OK("eteint a la main : reste eteint", !b.in.on); }
  { Box b; b.in.standby = true; b.tick(); b.in.signal = b.in.picture = false; b.tick(300); OK("veilleuse", b.in.on && b.in.mode == K::STANDS_BY); b.in.picture = true; b.tick(); OK("veilleuse : reprend", b.in.mode == K::FOLLOWS); }
  { Box b; b.in.off_minutes = 0; b.in.signal = b.in.picture = false; b.tick(20000); OK("jamais", b.in.on); }
  { Box b; b.in.mode = K::OTHER; b.in.effect = 0; b.in.signal = b.in.picture = false; b.tick(20000); OK("couleur fixe : pas d'extinction", b.in.on); }
  { Box b; b.in.mode = K::OTHER; b.in.effect = 5; b.tick(); b.test(); b.tick(899); OK("test : dure", b.in.mode == K::TESTS); b.tick(); OK("test : revient a l'effet d'avant", b.in.on && b.in.effect == 5); }
  { Box b; b.tick(); b.test(); b.tick(800); b.k.touch_test(); b.tick(800); OK("test : l'appli ouverte le prolonge", b.in.mode == K::TESTS); }
  { Box b; b.in.on = false; b.tick(); b.k.touch_test(); b.tick(); b.in.on = true; b.in.mode = K::TESTS; b.in.effect = 12; b.tick(3); OK("test lance eteint : tient", b.in.mode == K::TESTS); b.tick(900); OK("test lance eteint : se reteint", !b.in.on); }
  { Box b; b.tick(); b.test(); b.tick(5); b.in.on = false; b.tick(5); b.in.on = true; b.tick(); OK("test coupe puis rallume : pas repris", b.in.mode != K::TESTS); }
  { Box b; b.in.mode = K::OTHER; b.in.effect = 5; b.tick(); b.test(); b.k.set_sleep(1); b.tick(60); OK("minuterie pendant le test : eteint", !b.in.on); b.in.on = true; b.tick(); OK("minuterie pendant le test : pas repris", b.in.mode != K::TESTS && b.in.effect == 5); }
  { Box b; b.k.touch_test(); b.in.mode = K::TESTS; b.in.effect = 12; b.tick(); OK("demarrage en plein test", b.in.mode == K::FOLLOWS); }

  { HdmiActivity h; bool lost = false; uint32_t t = 1000;
    for (int i = 0; i < 20; i++, t += 100) h.update(t, true, true, 15000);
    for (int i = 0; i < 400; i++, t += 10) lost |= !h.update(t, false, true, 15000);
    OK("coupure de 4 s : signal garde", !lost); for (int i = 0; i < 1200; i++, t += 10) lost |= !h.update(t, false, true, 15000); OK("console eteinte : signal perdu", lost); }
  { BlackHold b; uint32_t t = 1000; int shown = 0; for (int i = 0; i < 10; i++, t += 100) b.skip(t, false);
    for (int i = 0; i < 3; i++, t += 100) shown += !b.skip(t, true); t += 3300; for (int i = 0; i < 15; i++, t += 100) shown += !b.skip(t, true);
    OK("noir autour d'une coupure ignore", shown == 0); OK("l'image revient tout de suite", !b.skip(t, false)); t += 100;
    int wait = 0; while (b.skip(t, true)) { t += 100; wait += 100; } OK("vrai noir affiche apres 0,5 s", wait == 500); }

  { CutCounter c; uint32_t t = 1000; for (int i = 0; i < 50; i++, t += 100) c.frames(t, 1); OK("aucune coupure", c.count() == 0);
    t += 3000; c.frames(t, 1); t += 100; c.frames(t, 1); OK("coupure comptee une fois", c.count() == 1);
    for (int i = 0; i < 50; i++, t += 100) c.frames(t, 1);
    t += 60000; c.frames(t, 1); OK("console eteinte : pas une coupure", c.count() == 1); for (int i = 0; i < 50; i++) c.frames(t += 100, 1); t += 1000; c.frames(t, 9); OK("boitier occupe : pas une coupure", c.count() == 1);
    for (int i = 0; i < 60; i++) c.frames(t += 1000, 1); OK("image isolee sans console : pas une coupure", c.count() <= 2);
    CutCounter d; for (int i = 0; i < 60; i++) d.frames(t += 1000, 1); OK("demarrage sans console : zero", d.count() == 0); }

  { using namespace esphome::led_local; auto ip = [](int a, int b, int c, int d) { return uint32_t(a) << 24 | b << 16 | c << 8 | d; }; const auto box = ip(192,168,1,50), mask = ip(255,255,255,0);
    OK("meme Wi-Fi", same_network(ip(192,168,1,7), box, mask)); OK("Internet refuse", !same_network(ip(8,8,8,8), box, mask) && !same_network(ip(192,168,2,7), box, mask)); OK("adresse inconnue refusee", !same_network(0, box, mask) && !same_network(ip(192,168,1,7), 0, mask) && !same_network(ip(8,8,8,8), box, 0));
    for (const char *h : {"hdmi-syncbox.local", "192.168.0.50", "192.168.0.50:80", "hdmi-syncbox", "led.lan", "LED.LOCAL:80", "x.fritz.box"}) OK(h, home_name(h));
    for (const char *h : {"", "exemple.com", "192.168.0.50.exemple.com", "local.exemple.com", ".local", "xlocal.fr"}) OK(h, !home_name(h));
    OK("nuit 22h-7h", is_night(1320, 1320, 420) && is_night(0, 1320, 420) && is_night(419, 1320, 420) && !is_night(420, 1320, 420) && !is_night(1319, 1320, 420)); OK("nuit 1h-6h", is_night(60, 60, 360) && !is_night(360, 60, 360)); OK("nuit : jamais", !is_night(-1, 1320, 420) && !is_night(5, 5, 5));
    float v = 1; int s = 0; while (v > .3f && s < 100) v = night_step(v, .3f), s++; OK("nuit : baisse en douceur", v == .3f && s >= 40 && s <= 44); while (v < 1 && s < 200) v = night_step(v, 1), s++; OK("matin : remonte", v == 1); }
  for (float p : {.5f, 1.f, 1.5f, 3.f}) for (int k = 0; k <= 255; k++) { const float g = power_gain(p, k); OK("puissance du suivi", k * g <= 255.01f && (p < 1 || g >= 1) && (p != 1 || g == 1)); }
  { // Temps pour atteindre 90 % d'un passage du noir au blanc, a 10 images par seconde, apres l'arrivee de l'image.
    auto delay = [](float smooth, uint32_t fade) { StripTransition t; std::vector<uint16_t> v(84, 0); t.retarget(v, 0, 0, smooth * 1000); v.assign(84, 65280); t.retarget(v, 100000, fade, smooth * 1000);
      uint32_t now = 100000; while (t.level(0) < 58752 && now < 2000000) t.advance(now += 1250); return (now - 100000) / 1000; };
    const uint32_t before = delay(120, 100000), middle = delay(45, fade_us(100000, 45)), direct = delay(0, fade_us(100000, 0));
    fprintf(stderr, "retard ajoute : douceur 120 = %u ms, 45 = %u ms, 0 = %u ms\n", before, middle, direct);
    OK("retard : douceur 0 immediate", direct == 0); OK("retard : ordre", middle > 50 && before > middle);
    OK("fondu 45 ms : une image", fade_us(100000, 45) >= 99000 && fade_us(100000, 200) == 100000 && fade_us(0, 45) == 0); OK("centre", centre_rise(100000, 0) == 1 && centre_rise(0, 0) == 1 && std::abs(centre_rise(100000, 45) - .5f) < .001f && centre_rise(100000, 300) == .5f); }
  { Wall w; OK("mur : neutre au depart", w.gain(true, 0) == 1 && w.gain(false, 2) == 1); w.sides[2] = .86f; w.top = .85f;
    OK("mur : le haut garde sa teinte", w.gain(true, 0) == .85f && w.gain(true, 1) == .85f && w.gain(true, 2) == .85f); OK("mur : cotes a part", w.gain(false, 0) == 1 && w.gain(false, 2) == .86f); }
  { // Glissement : doux si l'image change peu, nul des qu'un seul bloc change fort.
    std::vector<float> a(84, 100), b = a; auto g = [&](float v, bool one = false) { b = a; if (one) b[30] = v; else b.assign(84, v); return glide_us(a, b, 100000); };
    OK("glisse : calme", g(105) == 60000 && g(100) == 60000); OK("glisse : grand changement immediat", g(200) == 0 && g(20) == 0 && g(200, true) == 0);
    uint32_t last = 60000; bool falls = true; for (float v = 100; v < 200; v += 1) { const uint32_t n = g(v); falls &= n <= last; last = n; } OK("glisse : diminue sans saut", falls);
    OK("glisse : cadence", glide_us(a, a, 0) == 0 && glide_us(a, a, 16667) <= 10001 && glide_us(a, a, 900000) == 60000 && glide_us(a, {}, 100000) == 0);
    a.assign(84, 0); OK("glisse : noir vers blanc immediat", g(255) == 0); OK("glisse : bruit sombre", g(3) == 60000);
    // Lent mouvement de camera, +8 par image : la plus grande marche vue sur les LED, et l'arrivee avant l'image suivante.
    for (bool on : {false, true}) { StripTransition t; std::vector<float> p(84, 100), n = p; std::vector<uint16_t> q(84, 25600); t.retarget(q, 0, 0, 0); int step = 0, late = 0; uint32_t now = 0;
      for (int i = 1; i <= 10; i++) { n.assign(84, 100 + 8 * i); const uint32_t us = on ? glide_us(p, n, 100000) : 0; p = n; q.assign(84, n[0] * 256); int before = t.level(0); t.retarget(q, now, us, 0); 
        for (int k = 0; k <= 80; k++) { step = std::max(step, std::abs(t.level(0) - before)); before = t.level(0); if (k < 80) t.advance(now += 1250); } late = std::max(late, std::abs(t.level(0) - int(n[0] * 256))); }
      fprintf(stderr, "camera lente %s : marche de %.2f\n", on ? "avec glisse" : "sans glisse", step / 256.0); OK("glisse : plus d'escalier", on ? step < 60 : step > 2000); OK("glisse : arrive a temps", late == 0); } }
  { // Anti-scintillement : tremblement calme, grand changement immediat, valeur exacte atteinte.
    Steady s; std::vector<float> v(9, 100); s.apply(v, true); float lo = 999, hi = 0;
    for (int i = 0; i < 200; i++) { v.assign(9, i % 2 ? 102 : 98); s.apply(v, false); if (i > 50) lo = std::min(lo, v[0]), hi = std::max(hi, v[0]); }
    fprintf(stderr, "tremblement de 4 : reste %.2f\n", hi - lo); OK("scintillement calme", hi - lo < 1.f);
    v.assign(9, 200); s.apply(v, false); OK("grand changement immediat", v[0] == 200); v.assign(9, 0); s.apply(v, false); OK("noir immediat", v[0] == 0);
    for (int i = 0; i < 60; i++) v.assign(9, 2), s.apply(v, false); OK("valeur atteinte", std::abs(v[0] - 2) < .01f);
    for (int k = 0; k < 256; k++) for (int j = 0; j < 256; j += 5) { std::vector<float> a(3, k), b{float(j), float(j) / 2, 0}; Steady t; t.apply(a, true); t.apply(b, false); OK("entre les deux", b[0] >= std::min(k, j) - .001f && b[0] <= std::max(k, j) + .001f); }
    v.assign(6, 7); s.apply(v, false); OK("taille changee", v[0] == 7); }
  { // Fondu lent : suivi sans retard apres 4 images. Bruit au hasard : toujours calme.
    for (float rate : {.5f, 1.f, 2.f, 4.f}) for (int way : {1, -1}) { Steady s; std::vector<float> v(6, 128); s.apply(v, true); for (int i = 1; i <= 25; i++) { const float t = 128 + way * i * rate; v.assign(6, t); s.apply(v, false); if (i >= 4) OK("fondu lent sans retard", v[0] == t); } }
    Steady s; std::vector<float> v(3, 100); s.apply(v, true); uint32_t r = 7; double in = 0, out = 0; float a = 100, b = 100;
    for (int i = 0; i < 20000; i++) { r = r * 1664525u + 1013904223u; const float t = 98 + (r >> 16) % 5; v.assign(3, t); s.apply(v, false); in += std::abs(t - a); out += std::abs(v[0] - b); a = t; b = v[0]; } OK("bruit au hasard calme", out < in * .25); }
  { BlackHold b; uint32_t t = 1000; b.skip(t, false, true); OK("noir : une image seule ignoree", b.skip(t += 100, true, true) && !b.skip(t += 100, false, true)); b.skip(t += 100, true, true); OK("noir : suivi en 0,1 s", !b.skip(t += 100, true, true));
    t += 3000; OK("retour d'une coupure : noir encore ignore", b.skip(t, true, true) && b.skip(t += 1000, true, true) && !b.skip(t += 100, false, true)); }
  { // Puissance automatique : lente, bornee, le noir ne change rien.
    AutoPower a; std::vector<float> dark(9, 20), bright(9, 250), black(9, 0); uint32_t t = 0; float g = a.update(dark, t += 100), p = g;
    for (int i = 0; i < 300; i++) { g = a.update(i < 150 ? dark : bright, t += 100); OK("puissance auto lente", std::abs(g - p) < .011f && g >= .899f && g <= 1.251f); p = g; if (i == 149) OK("scene sombre", g > 1.2f); }
    OK("scene claire", g < .92f); OK("noir ignore", a.update(black, t += 100) == g); }
  { using namespace esphome::led_local; OK("programmation", reached(599, 600, 600) && !reached(600, 600, 600) && !reached(-1, 600, 600) && !reached(599, 600, 601) && reached(1439, 0, 0) && !reached(5, -1, 5)); }
  { const char *t = "ff0000" "00Ff7a" "12x456" "0000"; const size_t l = 22;
    OK("peinture : rouge", paint_colour(t, l, 0) == 0xff0000); OK("peinture : majuscules", paint_colour(t, l, 1) == 0x00ff7a);
    OK("peinture : lettre fausse", paint_colour(t, l, 2) == -1); OK("peinture : texte coupe", paint_colour(t, l, 3) == -1); OK("peinture : vide", paint_colour("", 0, 0) == -1); }
  for (auto &[t, r] : std::initializer_list<std::pair<const char *, bool>>{{"[]", true}, {"[{}]", true}, {"[", false}, {"", false}, {"[{\"name\":", false}, {"{}", false}}) OK("liste complete", esphome::led_local::whole_list(t) == r);
  { using namespace esphome::led_local; const uint8_t a[] = {1, 2, 3}, b[] = {1, 2, 4}; char x[11], y[11], z[11]; fingerprint(a, 3, x); fingerprint(a, 3, y); fingerprint(b, 3, z);
    OK("empreinte stable, 10 signes entre guillemets", !strcmp(x, y) && strlen(x) == 10 && x[0] == '"' && x[9] == '"'); OK("empreinte change avec l'appli", strcmp(x, z));
    OK("copie du telephone reconnue", same_copy(x, x) && same_copy((std::string("W/") + x + ", " + z).c_str(), x)); OK("vieille copie refusee", !same_copy(z, x) && !same_copy("", x)); }
  { InputLog j; OK("journal : depart", j.update(36000, false, false, 0) && j.text() == "10:00:00 off, 10:00:00 start"); OK("journal : rien de neuf", !j.update(36001, false, true, 0));
    OK("journal : HDR", j.update(36005, true, true, 0) && j.text().rfind("10:00:05 HDR, ", 0) == 0); OK("journal : coupure sans changer d'etat", j.update(36010, true, true, 1) && j.text().rfind("10:00:10 cut, 10:00:05 HDR", 0) == 0);
    bool tout = true; for (int i = 0; i < 500; i++) tout &= j.update(86395 + i, true, i % 2, 1); OK("journal : chaque changement compte", tout); const auto x = j.text(); OK("journal : 16 lignes, moins de 256 signes", std::count(x.begin(), x.end(), ',') == 15 && x.size() < 256); OK("journal : minuit", x.rfind("00:08:14 HDR, 00:08:13 SDR", 0) == 0); }
  { using namespace esphome::hdmi_syncbox;
    const uint32_t p[4] = {0xFF0000, 0x00FF00, 0x0000FF, 0x000000};
    for (int i = 0; i < 4; i++) {
      OK("dessin fixe", moving_paint(STILL, 7.3f, p, i, 4) == p[i]); OK("tourne : depart", moving_paint(SPIN, 0, p, i, 4) == p[i]);
      OK("tourne : un bloc", moving_paint(SPIN, 1, p, i, 4) == p[(i + 3) % 4]); OK("tourne : un tour", moving_paint(SPIN, 4, p, i, 4) == p[i]);
      OK("respire : plein puis bas", moving_paint(BREATHE, 0, p, i, 4) == p[i] && moving_paint(BREATHE, 4, p, i, 4) == dim_colour(p[i], .15f)); }
    OK("tourne : entre deux", moving_paint(SPIN, .5f, p, 1, 4) == 0x808000); OK("hors du ruban", moving_paint(SPIN, 1, p, -1, 4) == 0 && moving_paint(STILL, 1, p, 4, 4) == 0 && moving_paint(SPIN, 1, p, 0, 0) == 0);
    for (int v = 1; v < 9; v++) OK("vitesse", paint_rate(v) < paint_rate(v + 1));
    for (int n : {1, 16, 28}) for (int i = 0; i < n; i++) { int flashes = 0; bool high = false; uint32_t black = 0, w[28]; std::fill(w, w + 28, 0xFFFFFFu);
      for (uint32_t ms = 0; ms < 64000; ms += 16) { const uint32_t c = storm(ms, i, n) & 0xFF; if (c > 0x90 && !high) flashes++; high = c > 0x60 && (high || c > 0x90); black += comet(ms, 0xFFFFFF, i, n) == 0;
        const uint32_t t = moving_paint(TWINKLE, ms / 1000.f, w, i, n) & 0xFF; OK("scintille : jamais eteint", t >= 50); OK("aurore : jamais noire", aurora(ms, i, n) != 0); OK("24 bits", (police(ms, i, n) | aurora(ms, i, n) | storm(ms, i, n)) <= 0xFFFFFF); }
      OK("orage : au plus 2 eclairs par 3,2 s", flashes <= 41); OK("comete : passe et s'en va", black > 100 && black < 4000); }
    for (int i = 0; i < 16; i++) { int most = 0; for (uint32_t ms = 4200000000u; ms < 4200020000u; ms += 32) most = std::max(most, std::abs((int) (aurora(ms, i, 16) >> 8 & 0xFF) - (int) (aurora(ms + 32, i, 16) >> 8 & 0xFF))); OK("aurore : douce apres 48 jours", most <= 6); }
    OK("police : un cote a la fois", police(0, 0, 16) != 0 && police(0, 15, 16) == 0 && police(600, 0, 16) == 0 && police(600, 15, 16) != 0); }
  for (int n : {1, 16, 28}) { float last = 0; for (int p = 0; p <= 100; p++) { float sum = 0; for (int i = 0; i < n; i++) { const float l = bar_level(p / 100.f, i, n); OK("barre : bornes", l >= 0 && l <= 1); sum += l; } OK("barre : avance", sum >= last - .001f); last = sum; } OK("barre : pleine a la fin", std::abs(last - n) < .001f && bar_level(0, 0, n) > 0); }
  OK("puissance : 16 blocs blancs inchanges", strip_power_scale(16 * 765) == 256);
  for (uint32_t n = 0; n <= 28 * 765; n += 5) OK("puissance limitee", n * strip_power_scale(n) / 256 * STRIP_CHANNEL_MA / 255 <= STRIP_BUDGET_MA);

  { SyncBox s; s.width_cm_ = 144; s.height_cm_ = 81; s.build_sequence_(); std::fill(s.hdmi_levels_.begin(), s.hdmi_levels_.end(), 90.0f); s.width_cm_ = 71; s.height_cm_ = 40; s.build_sequence_();
    OK("blocs retires : oublies", s.seq_.size() == 16 && std::all_of(s.hdmi_levels_.begin() + 48, s.hdmi_levels_.end(), [](float v) { return v == 0; }));
    s.zones_off_ = 5; s.build_sequence_(); OK("blocs eteints a la main", !(s.lit_zones_ & 5) && (s.lit_zones_ & 2)); }
  fprintf(stderr, "%d controles, %d rates\n", done, bad);
  // Blocs de toutes les tailles, compares a l'appli par app.mjs.
  FILE *f = fopen("build/blocs.txt", "w");
  for (int w = 20; w <= 160; w += 7) for (int h = 12; h <= 95; h += 6) for (int st = -30; st <= 60; st += 15) for (int len : {200, 260, 320}) for (int r = 0; r < 2; r++) {
    SyncBox s; s.width_cm_ = w; s.height_cm_ = h; s.start_cm_ = st; s.strip_cm_ = len; s.clockwise_ = !r; s.build_sequence_();
    fprintf(f, "%d %d %d %d %d", w, h, st, len, r);
    for (auto &q : s.seq_) fprintf(f, " %c %.4f %.4f", q.t1 > q.t0 ? "LTR"[q.side] : '-', q.t0, q.t1);
    fputc('\n', f);
  }
  fclose(f);
  return bad != 0;
}
