// Tests sur PC de la lecture de l'image : du transfert recu de la puce HDMI jusqu'a la couleur de chaque bloc.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>
#include "../components/hdmi_syncbox/frame_timing.h"
#include "../components/hdmi_syncbox/hdr.h"
#include "../components/hdmi_syncbox/hdr_detector.h"
#include "../components/hdmi_syncbox/input_activity.h"
#include "../components/hdmi_syncbox/picture.h"
#include "../components/hdmi_syncbox/transfer.h"
using namespace esphome::hdmi_syncbox;
static int bad = 0, done = 0;
#define OK(name, cond) do { done++; if (!(cond)) { if (bad++ < 20) printf("RATE %s (ligne %d)\n", name, __LINE__); } } while (0)

// Le strict necessaire pour compiler les vraies fonctions du boitier, extraites par lancer.sh.
static uint32_t now_ms_ = 1000;
static uint32_t millis() { return now_ms_; }
#define ESP_LOGI(...) ((void) 0)
template<typename T> static T clamp(T v, T a, T b) { return std::min(std::max(v, a), b); }
struct Color { uint8_t r, g, b; Color(uint8_t r = 0, uint8_t g = 0, uint8_t b = 0) : r(r), g(g), b(b) {} };
enum Side : uint8_t { SIDE_LEFT, SIDE_TOP, SIDE_RIGHT, SIDE_BOTTOM };
struct Segment { uint8_t side; float t0, t1; };
struct Crop { uint8_t x0, y0, x1, y1; bool operator==(const Crop &) const = default; };
struct SyncBox {
  float strip_cm_ = 260, width_cm_ = 71, height_cm_ = 40, start_cm_ = 0;
  uint8_t strip_zones_ = 28; bool clockwise_ = true; uint32_t lit_zones_ = 0, zones_off_ = 0;
  std::vector<Segment> seq_; std::vector<float> hdmi_levels_ = std::vector<float>(84, 0.0f);
  uint8_t grid_w_ = 16, grid_h_ = 16, frame_w_ = 16, frame_h_ = 16; bool grid_sbg2_ = false, frame_sbg2_ = false, grid_detected_ = false;
  uint8_t pix_order_[3]{0, 1, 2}, side_offset_[4]{0, 0, 0, 0}, depth_ = 2, pending_count_ = 0, level_black_ = 0, level_white_ = 255, lut_[3][256];
  Crop crop_{0, 0, 15, 15}, pending_crop_{0, 0, 15, 15};
  std::vector<float> mix_v_ = std::vector<float>(28, 0.0f), mix_d_ = mix_v_; std::vector<Color> seg_colors_ = std::vector<Color>(28);
  FrameCadence hdmi_cadence_; HdrDetector hdr_detector_; HdrConverter hdr_converter_;
  bool letterbox_ = true, lut_dirty_ = true, hdr_dirty_ = true, cmix_on_ = false, hdr_on = false;
  uint32_t hdmi_received_us_ = 0, hdr_blend_ms_ = 0; float lutf_[3][256], wb_[3]{1, 1, 1}, gamma_ch_[3]{1, 1, 1}, video_gamma_ = 1, saturation_ = 1, hdr_saturation_ = 1, video_brightness_ = 1;
  float hdr_white_ = 203, hdr_contrast_ = 1, hdr_blend_ = 0, inner_mix_ = 0, inner_dim_ = 0, smoothing_ms_ = 0;
  uint8_t *frame_buf_ = nullptr;
  bool is_hdr() const { return hdr_on; }
  void apply_cmix_(float &, float &, float &) const {}
  void build_sequence_(); void rebuild_lut_(); void apply_color_tuning_(float &, float &, float &, float, float) const;
  void update_crop_(const uint8_t *, const uint8_t *, const uint8_t *); void cell_range_(const Segment &, uint8_t &, uint8_t &, uint8_t &, uint8_t &) const;
  bool inner_range_(uint8_t, uint8_t &, uint8_t &, uint8_t &, uint8_t &) const; bool process_frame_();
};
#include "build/image.inc"

using Bytes = std::vector<uint8_t>;
static std::mt19937 rnd(7);
static int R(int n) { return int(rnd() % n); }
static constexpr size_t STOCK = 768, CAP = SBG2_TRANSFER;

struct Frame {
  int w, h; Bytes p;
  Frame(int w, int h) : w(w), h(h), p(size_t(w) * h * 3) {}
  void set(int x, int y, int c) { uint8_t *q = &p[(y * w + x) * 3]; q[0] = c >> 16; q[1] = c >> 8; q[2] = c; }
  template<typename F> Frame &paint(F f) { for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) set(x, y, f(x, y)); return *this; }
  Bytes packet() const {
    uint32_t sum = 0; for (auto v : p) sum += v;
    Bytes m{'S', 'B', 'G', '2', uint8_t(w), uint8_t(h), uint8_t(~w), uint8_t(~h), 0, uint8_t(sum), uint8_t(sum >> 8), 1, 0x5A, 0xA5, 0xC3, 0x3C};
    m.insert(m.end(), p.begin(), p.end()); for (char c : {'S', 'B', 'X', '1'}) m.push_back(c); return m;
  }
};
// Ce que voit la tache SPI : tampon prepare, puis recouvert par ce qui arrive.
static int receive(const Bytes &m, uint8_t marker = 0x5A, Transfer *out = nullptr) {
  static Bytes rx(CAP); arm_transfer(rx.data(), STOCK, CAP, marker); std::copy_n(m.begin(), std::min(m.size(), CAP), rx.begin());
  const Transfer t = read_transfer(rx.data(), STOCK, CAP, marker, 16, 16); if (out) *out = t;
  return t.kind == Transfer::PICTURE && !checksum_ok(t, rx.data()) ? Transfer::PARTIAL : t.kind;
}
static size_t length(const Bytes &m, uint8_t marker = 0x5A) {
  Bytes rx(CAP); arm_transfer(rx.data(), STOCK, CAP, marker); std::copy(m.begin(), m.end(), rx.begin()); return transfer_length(rx.data(), STOCK, CAP, marker);
}
struct Tv : SyncBox {  // Montre des images a 10 par seconde.
  Bytes buf;
  Tv() { build_sequence_(); }
  void show(const Frame &f, int times = 1) {
    buf = f.p; frame_buf_ = buf.data(); frame_w_ = f.w; frame_h_ = f.h; frame_sbg2_ = f.w != 16 || f.h != 16;
    while (times--) { hdmi_received_us_ += 100000; now_ms_ += 100; process_frame_(); }
  }
  template<typename F> bool all(F f) const { for (size_t i = 0; i < seq_.size(); i++) if (seq_[i].t1 > seq_[i].t0 && !f(seq_[i], &hdmi_levels_[i * 3])) return false; return true; }
};
static bool near(const float *v, int c, float e = 1) { return std::abs(v[0] - (c >> 16 & 255)) <= e && std::abs(v[1] - (c >> 8 & 255)) <= e && std::abs(v[2] - (c & 255)) <= e; }

int main() {
  { // Image simple de 768 octets.
    Bytes full(STOCK); for (auto &v : full) v = 1 + R(250);
    for (uint8_t m : {0x5A, 0xA5}) { OK("image complete", receive(full, m) == Transfer::PICTURE); OK("noir complet", receive(Bytes(STOCK, 0), m) == Transfer::PICTURE); OK("longueur", length(full, m) == STOCK); }
    for (size_t n = 0; n < STOCK - 2; n++) { Bytes cut(full.begin(), full.begin() + n); OK("image coupee refusee", receive(cut) == Transfer::PARTIAL); OK("longueur coupee", length(cut) == n); }
    for (size_t extra = 1; extra < 600; extra += 7) { Bytes more = full; more.resize(STOCK + extra, 9); OK("image trop longue refusee", receive(more) == Transfer::PARTIAL); OK("longueur trop longue", length(more) == STOCK + extra); } }
  for (int w = 1; w <= 48; w++) for (int h = 1; h <= 27; h++) { // Image SBG2 de toutes les tailles.
    Frame f(w, h); for (auto &v : f.p) v = R(256); Bytes m = f.packet(); Transfer t{};
    OK("SBG2 : bonne", receive(m, 0x5A, &t) == Transfer::PICTURE && t.w == w && t.h == h && t.bytes() == f.p.size() && std::equal(f.p.begin(), f.p.end(), t.pixels));
    for (int k = 0; k < 8; k++) { Bytes x = m; const size_t at = k < 4 ? R(16) : R(m.size()); if (at == 8) continue; const uint8_t was = x[at]; x[at] ^= at == 11 ? 1 : 1 + R(255); if (x[at] != was) OK("SBG2 : un octet faux refuse", receive(x) == Transfer::PARTIAL); }
    { Bytes x(m.begin(), m.begin() + R(m.size())); if (x.size() < 768 || x.size() > 771) OK("SBG2 : coupee refusee", receive(x) == Transfer::PARTIAL); } }
  { FrameSlot s; OK("rien a lire", !s.take()); s.release(); OK("ecrit", s.begin_write() && !s.take()); s.release(); s.begin_write(); s.end_write();
    OK("boucle occupee : la nouvelle image remplace l'ancienne", s.begin_write() && s.replaced()); s.end_write(); OK("lue", s.take()); OK("jamais ecrite pendant la lecture", !s.begin_write()); s.release(); OK("lue une seule fois", !s.take()); s.release(); OK("puis libre", s.begin_write() && !s.replaced()); }
  { Frame f(0, 0); OK("SBG2 : etat seul", receive(f.packet()) == Transfer::STATUS); }
  for (auto [w, h] : {std::pair{49, 27}, {48, 28}, {255, 255}}) OK("SBG2 : trop grande", receive(Frame(w, h).packet()) == Transfer::PARTIAL);
  for (int i = 0; i < 20000; i++) { Bytes m(R(CAP + 1)); for (auto &v : m) v = R(256); if (m.size() > 4 && R(2)) std::copy_n("SBG2", 4, m.begin()); receive(m, R(2) ? 0x5A : 0xA5); length(m); done++; }  // N'importe quoi : ne lit jamais hors du tampon.

  for (auto [w, h] : {std::pair{16, 16}, {48, 27}, {32, 18}, {20, 12}}) {
    for (int c : {0x000000, 0xffffff, 0xff0000, 0x123456, 0x0a84ff}) { Tv tv; tv.show(Frame(w, h).paint([=](int, int) { return c; }), 3); OK("couleur unie partout", tv.all([=](auto &, const float *v) { return near(v, c); })); }
    { Tv tv; tv.show(Frame(w, h).paint([=](int x, int) { return x < w / 2 ? 0xff0000 : 0x0000ff; }));
      OK("gauche rouge, droite bleue", tv.all([](auto &z, const float *v) { return z.side == SIDE_LEFT ? near(v, 0xff0000) : z.side == SIDE_RIGHT ? near(v, 0x0000ff) : z.t1 < .45f ? near(v, 0xff0000) : z.t0 > .55f ? near(v, 0x0000ff) : v[1] < 1; })); }
    { Tv tv; tv.show(Frame(w, h).paint([=](int, int y) { return y < h / 2 ? 0x00ff00 : 0xffffff; }));  // t va du haut vers le bas.
      OK("haut vert, bas blanc", tv.all([](auto &z, const float *v) { return z.side == SIDE_TOP || z.t1 < .45f ? near(v, 0x00ff00) : z.t0 > .55f ? near(v, 0xffffff) : v[1] > 254; })); }
    { // Bandes noires d'un film : retirees apres 90 images, rendues en 3, gardees sur un ecran noir.
      const int bar = std::max(1, h / 8); auto film = Frame(w, h).paint([=](int, int y) { return y < bar || y >= h - bar ? 0 : 0x40a0e0; }); Tv tv;
      tv.show(Frame(w, h).paint([](int, int) { return 0x808080; }), 210); tv.show(film, 60); OK("bandes : attend", tv.crop_.y0 == 0); tv.show(film, 60); OK("bandes : retirees", tv.crop_.y0 == bar && tv.crop_.y1 == h - 1 - bar); OK("bandes : le haut prend l'image", tv.all([](auto &, const float *v) { return near(v, 0x40a0e0); }));
      const Crop kept = tv.crop_; tv.show(Frame(w, h), 200); OK("noir : cadre garde", tv.crop_ == kept);
      tv.show(Frame(w, h).paint([](int, int) { return 0x808080; }), 5); OK("plein ecran : cadre rendu vite", tv.crop_ == Crop({0, 0, uint8_t(w - 1), uint8_t(h - 1)})); }
    { Tv tv; tv.show(Frame(w, h).paint([=](int, int y) { return y < h * 2 / 3 ? 0 : 0xffffff; }), 200); OK("scene sombre : pas une bande", tv.crop_.y0 == 0); } }
  { Tv tv; tv.show(Frame(48, 27).paint([](int, int) { return 0xffffff; })); tv.show(Frame(16, 16).paint([](int, int) { return 0xff0000; })); OK("changement de taille", tv.crop_ == Crop({0, 0, 15, 15}) && tv.all([](auto &, const float *v) { return near(v, 0xff0000); })); }
  { // Menu dont la premiere ligne tremble autour du noir : le cadre ne doit jamais bouger.
    Tv tv; bool moved = false; float lo = 999, hi = 0;
    for (int i = 0; i < 600; i++) { const int k = i % 200 < 150 ? 10 : 14; tv.show(Frame(16, 16).paint([=](int, int y) { return y == 0 ? k * 0x010101 : y == 1 ? 0x040404 : 0x99886a; })); moved |= tv.crop_.y0 != 0;
      for (size_t z = 0; z < tv.seq_.size(); z++) if (tv.seq_[z].side == SIDE_TOP) lo = std::min(lo, tv.hdmi_levels_[z * 3]), hi = std::max(hi, tv.hdmi_levels_[z * 3]); }
    OK("bord sombre : pas une bande de film", !moved); OK("bord sombre : le haut ne clignote pas", hi - lo < 6); }
  { // Sous-titres dans la bande du bas : le cadre reste, puis part avec le film.
    Tv tv; auto film = [](bool text) { return Frame(16, 16).paint([=](int x, int y) { return y < 2 || y > 13 ? (text && y == 14 && x > 4 && x < 11 ? 0xc0c0c0 : 0) : 0x40a0e0; }); };
    tv.show(film(false), 120); OK("film : cadre", tv.crop_.y0 == 2 && tv.crop_.y1 == 13); tv.show(film(true), 200); OK("sous-titres : cadre garde", tv.crop_.y0 == 2 && tv.crop_.y1 == 13);
    tv.show(Frame(16, 16).paint([](int, int) { return 0x808080; }), 5); OK("fin du film : cadre rendu", tv.crop_.y0 == 0 && tv.crop_.y1 == 15); }
  { Tv tv; tv.pix_order_[0] = 2; tv.pix_order_[2] = 0; tv.show(Frame(16, 16).paint([](int, int) { return 0xff0000; })); OK("ordre des couleurs", tv.all([](auto &, const float *v) { return near(v, 0x0000ff); })); }
  { Tv tv; tv.inner_mix_ = .5f; tv.show(Frame(48, 27).paint([](int x, int y) { return x < 3 || x > 44 || y < 3 || y > 23 ? 0 : 0xffffff; }), 20); OK("centre clair : eclaire les bords noirs", tv.all([](auto &z, const float *v) { const bool corner = z.t0 < .15f || z.t1 > .85f; return v[0] > (corner ? 0 : 60) && v[0] < 200; })); }
  for (int i = 0; i < 6000; i++) { // Images et reglages au hasard : toujours une vraie valeur entre 0 et 255.
    Tv tv; tv.width_cm_ = 20 + R(140); tv.height_cm_ = 12 + R(84); tv.start_cm_ = R(90) - 30; tv.clockwise_ = R(2); tv.build_sequence_();
    tv.hdr_on = R(2); tv.saturation_ = R(40) / 10.f; tv.hdr_saturation_ = R(30) / 10.f; tv.hdr_contrast_ = 1 + R(10) / 10.f; tv.inner_mix_ = R(101) / 100.f; tv.inner_dim_ = R(101) / 100.f; tv.depth_ = 1 + R(8); tv.smoothing_ms_ = R(300); tv.video_gamma_ = .5f + R(25) / 10.f; for (auto &s : tv.side_offset_) s = R(4);
    for (int k = 0; k < 3; k++) { Frame f(1 + R(48), 1 + R(27)); const int top = R(4) ? 256 : 1 + R(20); for (auto &v : f.p) v = R(top); tv.show(f, 1 + R(3)); }
    OK("valeurs possibles", tv.all([](auto &, const float *v) { return v[0] >= 0 && v[0] <= 255 && v[1] >= 0 && v[1] <= 255 && v[2] >= 0 && v[2] <= 255; })); }
  { // Changement de source (adaptateur HDMI) : le mode HDR suit vite ; sans coupure, la prudence reste.
    Bytes sdr(STOCK), hdr(STOCK);
    for (size_t i = 0; i < STOCK; i++) { sdr[i] = i % 2 ? 235 : 60; hdr[i] = i % 2 ? 140 : 100; }
    HdrDetector d; uint32_t now = 5000;
    const auto feed = [&](const Bytes &b, uint32_t limit) { const uint32_t from = now; while (now - from < limit) { now += 100; if (d.observe(b.data(), STOCK / 3, 0, 1, 2, now)) return now - from; } return uint32_t(0); };
    uint32_t t = feed(hdr, 30000); OK("HDR reconnu au depart", d.hdr() && t <= 6000);
    feed(hdr, 30000); t = feed(sdr, 30000); OK("sans coupure : HDR quitte en 0,4 s", !d.hdr() && t && t <= 400);
    OK("sans coupure : pas de retour rapide en HDR", feed(hdr, 30000) == 0 && !d.hdr());
    now += 1500; t = feed(hdr, 30000); OK("apres coupure : HDR en 0,4 s au plus", d.hdr() && t <= 400);
    now += 1500; t = feed(sdr, 30000); OK("apres coupure : SDR en 0,4 s au plus", !d.hdr() && t && t <= 400);
    Bytes terne(STOCK, 90), eclat(STOCK, 90); std::fill_n(terne.begin(), 60, 190); std::fill_n(eclat.begin(), 9, 190);
    now += 1500; feed(hdr, 30000); feed(hdr, 30000); OK("sans coupure : une image terne ne change rien", feed(terne, 30000) == 0 && d.hdr());
    now += 1500; OK("apres coupure : un petit eclat HDR ne change rien", feed(eclat, 30000) == 0 && d.hdr());
    now += 1500; t = feed(terne, 30000); OK("apres coupure : source SDR terne reconnue", !d.hdr() && t && t <= 6000);
    t = feed(hdr, 30000); OK("doute : le HDR peut revenir vite", d.hdr() && t <= 11000);
    now += 1500; feed(sdr, 30000);
    now += 1500; feed(hdr, 30000); Bytes page(STOCK, 90); std::fill_n(page.begin(), 600, 179);
    OK("apres coupure : page claire HDR (179) gardee en HDR", d.hdr() && feed(page, 15000) == 0 && d.hdr()); now += 1500; feed(sdr, 30000);
    { const std::array<float, 3> white{255, 255, 255}; OK("entree vide : LED noires", idle_color(true, white)[0] == 0); OK("couleur fixe gardee", idle_color(false, white) == white); }
    { // Scenes sombres : la purete des couleurs departage. Moitie grise, moitie coloree.
      const auto scene = [&](int r, int g, int b, int grey = 100) { Bytes x(STOCK, uint8_t(grey)); for (size_t i = 0; i < STOCK / 2; i += 3) { x[i] = r; x[i + 1] = g; x[i + 2] = b; } return x; };
      HdrDetector n; uint32_t at = 5000; const auto play = [&](const Bytes &x, uint32_t ms) { for (uint32_t k = 0; k < ms; k += 100) n.observe(x.data(), STOCK / 3, 0, 1, 2, at += 100); return n.hdr(); };
      OK("film sombre SDR : pas pris pour du HDR", !play(scene(30, 100, 40), 30000)); OK("SDR deja vu : une scene grise n'y change rien", !play(scene(140, 120, 100), 30000));
      at += 1500; OK("jeu HDR colore reconnu", play(scene(140, 110, 70), 8000)); OK("HDR : rouge vif garde", play(scene(140, 70, 0), 30000)); OK("HDR : bleu mesure sur la console garde", play(scene(67, 38, 159), 30000));
      at += 1500; OK("film tres sombre apres la console : SDR", !play(scene(12, 62, 20, 60), 4000));
      at += 1500; play(scene(140, 110, 70), 8000); at += 1500; OK("vert impossible en HDR apres la console : SDR", !play(scene(20, 80, 20), 1000));
      at += 1500; OK("console de retour", play(scene(140, 110, 70), 8000)); OK("jeu HDR de nuit, bleu fonce : HDR garde", play(scene(14, 60, 120), 30000));
      at += 1500; OK("meme chose apres une coupure", play(scene(6, 40, 80, 60), 30000)); }
    { // Couleurs P3 les plus vives, a toutes les lumieres : possibles en HDR, donc jamais une preuve de SDR.
      const auto pq = [](double n) { const double m = std::pow(std::max(n, 0.0) / 10000, .1593017578125); return uint8_t(std::lround(255 * std::pow((.8359375 + 18.8515625 * m) / (1 + 18.6875 * m), 78.84375))); };
      for (double nits : {2., 5., 12., 40., 120., 200.}) for (int k = 1; k < 7; k++) { const double r = k & 1, g = k >> 1 & 1, b = k >> 2; Bytes x(STOCK, pq(nits * .4));
        for (size_t i = 0; i < STOCK / 2; i += 3) { x[i] = pq(nits * (.7538 * r + .1986 * g + .0476 * b)); x[i + 1] = pq(nits * (.0457 * r + .9418 * g + .0125 * b)); x[i + 2] = pq(nits * (-.0012 * r + .0176 * g + .9836 * b)); }
        HdrDetector v; v.observe(x.data(), STOCK / 3, 0, 1, 2, 5000); OK("P3 vif : pas une preuve de SDR", v.verdict != HdrDetector::LIKE_SDR); } }
    { // Scene de jeu sombre avec quelques points clairs : le HDR revient quand meme, et vite.
      Bytes nuit(STOCK, 40); for (size_t i = 0; i < 40 * 3; i++) nuit[i] = 70; for (size_t i = 0; i < 6 * 3; i++) nuit[i] = 125;
      HdrDetector n; uint32_t at = 5000; for (int k = 0; k < 40; k++) n.observe(nuit.data(), STOCK / 3, 0, 1, 2, at += 100); OK("jeu sombre : HDR en 4 s", n.hdr());
      HdrDetector m; for (size_t i = 0; i < 6 * 3; i++) nuit[i] = 95; for (int k = 0; k < 300; k++) m.observe(nuit.data(), STOCK / 3, 0, 1, 2, at += 100); OK("scene sombre sans point clair : on ne decide rien", !m.hdr()); }
    OK("profil : choix", !film_profile(0, false) && !film_profile(0, true) && film_profile(1, true) && film_profile(1, false)); OK("profil Auto", film_profile(2, false) && !film_profile(2, true));
    { const auto film = [](int light) { Bytes b(STOCK, 0); for (int i = 0; i < 90; i++) { const int v = i < 70 ? 8 + i % 20 : light; b[i * 3] = v; b[i * 3 + 1] = v * 8 / 10; b[i * 3 + 2] = v * 6 / 10; } return b; };
      const auto hdr = [] { Bytes b(STOCK); for (int i = 0; i < 256; i++) { const int v = 40 + i % 100; b[i * 3] = v; b[i * 3 + 1] = v * 9 / 10; b[i * 3 + 2] = v * 8 / 10; } return b; };
      const auto play = [](HdrDetector &d, uint32_t &t, const Bytes &b, int ms) { for (int m = 0; m < ms; m += 100) d.observe(b.data(), 256, 0, 1, 2, t += 100); return d.hdr(); };
      Bytes pale(STOCK, 100); std::fill_n(pale.begin(), STOCK / 2, 190); Bytes vert(STOCK, 30); for (int i = 0; i < 60; i++) { vert[i * 3] = 20; vert[i * 3 + 1] = 80; vert[i * 3 + 2] = 20; }
      HdrDetector d; uint32_t t = 5000; OK("film sombre : HDR au depart", play(d, t, hdr(), 25000));
      OK("film sombre sans coupure : HDR garde", play(d, t, film(60), 60000)); t += 1500;
      OK("retour HDR apres coupure : HDR garde", play(d, t, hdr(), 15000)); t += 1500;
      OK("jeu HDR sombre apres coupure : HDR garde", play(d, t, film(60), 60000)); t += 1500;
      OK("film sombre aux couleurs SDR apres coupure : SDR tout de suite", !play(d, t, vert, 300)); t += 1500; OK("puis HDR de nouveau", play(d, t, hdr(), 1000));
      t += 1500; play(d, t, pale, 25000); OK("sortie peu sure, longtemps apres : HDR rendu en 4 s", !d.hdr() && play(d, t, hdr(), 4000));
      Bytes sdr(STOCK); for (int i = 0; i < 256; i++) { sdr[i * 3] = 240; sdr[i * 3 + 1] = i % 200; sdr[i * 3 + 2] = 5; }
      t += 1500; play(d, t, pale, 25000); play(d, t, sdr, 30000); OK("sortie confirmee par de vraies couleurs SDR : pas de retour rapide", !play(d, t, hdr(), 30000));
      HdrDetector l; uint32_t u = 5000; play(l, u, sdr, 1000); OK("logo SDR d'une seconde sans coupure : HDR en 4 s", play(l, u, hdr(), 4000));
      HdrDetector g; u = 5000; play(g, u, sdr, 60000); OK("long film SDR : une minute de protection", !play(g, u, hdr(), 58000));
      HdrDetector c; u = 5000; play(c, u, hdr(), 30000); u += 1500; play(c, u, sdr, 200); OK("eclair SDR apres une coupure : HDR rendu en 1 s", play(c, u, hdr(), 1000));
      u += 1500; play(c, u, sdr, 1000); OK("logo SDR apres une coupure : HDR rendu en 3 s", play(c, u, hdr(), 3000));
      u += 1500; OK("coupure : une image isolee ne suffit pas pour quitter le HDR", play(c, u, sdr, 100)); OK("coupure : SDR en deux images", !play(c, u, sdr, 100)); u += 1500; OK("coupure : HDR des la premiere image", play(c, u, hdr(), 100));
      HdrDetector q; u = 5000; OK("console au demarrage : HDR en 0,4 s", play(q, u, hdr(), 400)); }
    { Hello h; const uint32_t t0 = 60000; OK("signe : rien sans allumage", h.level(t0) == 0); h.arm(); OK("signe : tout de suite", h.level(t0) > 0.3f && h.level(t0 + 2400) > 0.3f);
      const float half = h.level(t0 + 2750); OK("signe : s'eteint en douceur", half > 0.1f && half < 0.3f); OK("signe : puis noir", h.level(t0 + 3000) == 0 && h.level(t0 + 90000) == 0);
      h.arm(); h.disarm(); OK("signe : pas quand l'image se perd", h.level(t0 + 100000) == 0); Hello b; b.arm(); OK("signe : pas au demarrage", b.level(3000) == 0 && b.level(20000) == 0);
      Hello w; w.arm(); w.level(4294967000u); OK("signe : compteur qui repasse a zero", w.level(4294967000u + 1000u) > 0.3f && w.level(4294967000u + 4000u) == 0);
      OK("signe : couleur fixe adoucie", idle_color(true, {200, 100, 0}, 0.4f)[0] == 80); }
    { Tv tv; const auto film = [] { return Frame(16, 16).paint([](int, int y) { return y < 2 || y > 13 ? 0 : 0x808080; }); };
      tv.show(film(), 5); now_ms_ += 1500; tv.show(film(), 40); OK("apres coupure : bandes du film retirees en 4 s", tv.crop_.y0 == 2 && tv.crop_.y1 == 13); }
    now += 1500; OK("noir apres coupure : on ne decide rien", feed(Bytes(STOCK, 0), 10000) == 0 && !d.hdr()); }
  printf("%d controles d'image, %d rates\n", done, bad);
  return bad != 0;
}
