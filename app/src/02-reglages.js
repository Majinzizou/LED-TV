const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const FX = [['Rainbow', tr('Arc-en-ciel')], ['Rainbow fast', tr('Arc-en-ciel rapide')], ['Color wipe', tr('Balayage')],
  ['Scan', tr('Va-et-vient')], ['Twinkle', tr('Scintillement')], ['Random twinkle', tr('Étoiles')],
  ['Fireworks', tr('Feux d’artifice')], ['Flicker', tr('Bougie')], ['Breathing', tr('Respiration')], ['Wave', tr('Vague')], ['Loading', tr('Chargement')],
  ['Police', tr('Police')], ['Aurora', tr('Aurore boréale')], ['Storm', tr('Orage')], ['Comet', tr('Comète')]];
const TINTS = ['#ffffff', '#ffb46b', '#ff3b30', '#ff9500', '#ffd60a', '#34c759', '#00c7be', '#0a84ff', '#5e5ce6', '#ff2d92'];
const TUNE = [['Color: saturation', tr('Intensité des couleurs, hors HDR'), 1.5], ['Color: white balance R', tr('Rouge'), 1],
  ['Color: white balance G', tr('Vert'), 1], ['Color: white balance B', tr('Bleu'), .85],
  ['Ambilight smoothing', tr('Douceur des changements'), 0],
  ['HDMI: sampling depth', tr('Bord de l’image utilisé'), 2]];
const LIM = {'Color: saturation': [.5, 2.5, .1], 'Color: white balance R': [.5, 1.5, .02],
  'Color: white balance G': [.5, 1.5, .02], 'Color: white balance B': [.5, 1.5, .02], 'Ambilight smoothing': [0, 500, 5], 'HDMI: sampling depth': [1, 6, 1]};
// Couleur du mur : corrige les cotes et le haut a part.
const WALL = [['Wall sides R', tr('Côtés : rouge')], ['Wall sides G', tr('Côtés : vert')], ['Wall sides B', tr('Côtés : bleu')], ['Wall top level', tr('Haut : lumière')]];
// Taille en cm : nom dans le boitier, texte, depart, mini, maxi.
const DIMS = {width: ['Layout width', tr('Largeur du ruban en haut'), 71, 20, 160], height: ['Layout height', tr('Hauteur des côtés'), 40, 12, 95],
  start: ['Layout start', tr('Départ au-dessus du coin du bas'), 0, -30, 60], len: ['Layout strip length', tr('Longueur totale du ruban'), 260, 200, 320]};
const dim = k => { const v = num(DIMS[k][0]); return isNaN(v) ? DIMS[k][2] : v; };

const TEST = 'Placement test';
const BL = 'Ambilight brightness', SM = 'Ambilight smoothing', SA = 'Color: saturation', HS = 'HDR saturation';
// Ambiances : effet, luminosite, et reglages du suivi ou couleur fixe.
const PW = 'Ambilight power', DP = 'HDMI: sampling depth';
const MOODS = [
  {name: tr('Jeu'), icon: 'game', dot: '#2f7cf6', fx: 'Ambilight', n: {[BL]: 100, [SM]: 0, [SA]: 1.5, [HS]: 1.2, [PW]: 130, [DP]: 2}},
  {name: tr('Film'), icon: 'film', dot: '#a24bd8', fx: 'Ambilight', n: {[BL]: 60, [SM]: 45, [SA]: 1.3, [HS]: 1, [PW]: 100, [DP]: 2}},
  {name: tr('Sport'), icon: 'ball', dot: '#1f9d55', fx: 'Ambilight', n: {[BL]: 100, [SM]: 0, [SA]: 1.7, [HS]: 1.3, [PW]: 160, [DP]: 3}},
  {name: tr('Nuit'), icon: 'moon', dot: '#c75b12', fx: 'None', c: '#ff7a2e', b: 26},
  {name: tr('Lecture'), icon: 'book', dot: '#b7791f', fx: 'None', c: '#ffc98a', b: 204},
  {name: tr('Détente'), icon: 'leaf', dot: '#d1495b', fx: 'Breathing', c: '#ff8a4a', b: 128},
  {name: tr('Cheminée'), icon: 'fire', dot: '#e4572e', fx: 'Flicker', c: '#ff5a14', b: 179},
  {name: tr('Océan'), icon: 'wave', dot: '#0077b6', fx: 'Wave', c: '#0091ff', b: 179},
  {name: tr('Étoiles'), icon: 'star', dot: '#5a54d6', fx: 'Random twinkle', b: 153},
  {name: tr('Fête'), icon: 'party', dot: '#d6257d', fx: 'Rainbow fast', b: 255}];
const WB = 'Color: white balance ';
const WHITE = [[tr('Trop violet'), {R: -.04, B: -.04}], [tr('Trop bleu'), {B: -.06}], [tr('Trop jaune'), {B: .06}],
  [tr('Trop rouge'), {R: -.06}], [tr('Trop vert'), {G: -.06}]];
// Reglage guide : couleur du carre, puis boutons. Une couleur pure se corrige en y melant un peu d'une autre ; l'inverse retire d'abord l'ancien melange.
const mix = (a, b) => `Color: mix ${a} into ${b}`, GB = 'Color: gamma B', MIX = ['RG', 'RB', 'GR', 'GB', 'BR', 'BG'].map(m => mix(...m));
const COLOURS = [[tr('Blanc'), '#ffffff', WHITE],
  [tr('Gris'), '#6e6e6e', [[tr('Trop bleu'), .05], [tr('Trop jaune'), -.05]]],
  [tr('Rouge'), '#ff0000', [[tr('Trop rose'), mix('R', 'G'), mix('R', 'B')], [tr('Trop orange'), mix('R', 'B'), mix('R', 'G')]]],
  [tr('Vert'), '#00ff00', [[tr('Trop turquoise'), mix('G', 'R'), mix('G', 'B')], [tr('Trop jaune'), mix('G', 'B'), mix('G', 'R')]]],
  [tr('Bleu'), '#0000ff', [[tr('Trop violet'), mix('B', 'G'), mix('B', 'R')], [tr('Trop turquoise'), mix('B', 'R'), mix('B', 'G')]]]];
const SIRI = [[tr('Allume les LED'), 'turn_on'], [tr('Éteins les LED'), 'turn_off'], [tr('Suivi écran'), 'turn_on?effect=Ambilight'],
  [tr('LED rouges'), 'turn_on?effect=None&r=255&g=59&b=48'], [tr('LED bleues'), 'turn_on?effect=None&r=10&g=132&b=255'], [tr('LED vertes'), 'turn_on?effect=None&r=52&g=199&b=89'],
  [tr('LED violettes'), 'turn_on?effect=None&r=94&g=92&b=230'], [tr('LED blanches'), 'turn_on?effect=None&r=255&g=255&b=255'],
  [tr('LED mode nuit'), 'turn_on?effect=None&r=255&g=122&b=46&brightness=26'], [tr('LED arc-en-ciel'), 'turn_on?effect=Rainbow']];
const siriUrl = i => 'http://hdmi-syncbox.local/light/TV%20Backlight/' + SIRI[i][1];
const NL = 'Night level', NS = 'Night start', NE = 'Night end', SO = 'Schedule on', SF = 'Schedule off', TC = 'Test colour';
const SWS = ['Ambilight auto power', 'Ambilight steady', 'Schedule'];
const SAVED = (version = 6) => [...(version > 5 ? WALL.map(w => w[0]) : []), ...(version > 4 ? [GB, ...MIX, SO, SF] : []), ...(version > 2 ? [PW, NL, NS, NE] : []), ...TUNE.map(t => t[0]), BL, 'HDR reference white', 'HDR saturation', 'HDR contrast', 'Auto off delay', 'Standby level', 'Standby hue', ...Object.values(DIMS).map(d => d[0]), 'Layout zones off A', 'Layout zones off B'];
// Valeurs acceptees par le boitier : controle des sauvegardes et des ambiances.
const RANGE = {...LIM, ...Object.fromEntries(WALL.map(w => [w[0], [30, 100]])), [PW]: [50, 300], [PS]: [1, 9], [NL]: [0, 100], [NS]: [0, 1439], [NE]: [0, 1439], [SO]: [0, 1439], [SF]: [0, 1439], [GB]: [.6, 2.5], ...Object.fromEntries(MIX.map(m => [m, [0, 40]])), 'Ambilight brightness': [1, 100], 'HDR reference white': [80, 400], 'HDR saturation': [.5, 2.5], 'HDR contrast': [1, 2], 'Auto off delay': [0, 60],
  'Standby level': [0, 40], 'Standby hue': [0, 359], ...Object.fromEntries(Object.values(DIMS).map(d => [d[0], d.slice(3)])), 'Layout zones off A': [0, 16383], 'Layout zones off B': [0, 16383]};
const okNum = (n, v) => typeof v === 'number' && Number.isFinite(v) && !!RANGE[n] && v >= RANGE[n][0] && v <= RANGE[n][1];
const MAX_MOODS = 12;
// Ce qu'une ambiance de suivi retient. Dans le boitier, les valeurs sont rangees dans cet ordre : ajouter a la fin seulement.
const KEPT = [BL, SM, SA, HS, PW, DP];
// Le dessin : 28 couleurs a la suite, sans #. Dans une ambiance il est envoye en base64, plus court, pour que 12 tiennent dans le boitier.
const isPaint = t => typeof t === 'string' && t.length === ZONES * 6 && /^[0-9a-f]*$/.test(t);
const packPaint = t => btoa(String.fromCharCode(...t.match(/../g).map(h => parseInt(h, 16))));
const openPaint = t => { if (isPaint(t)) return t; try { const h = [...atob(t)].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(''); return isPaint(h) ? h : null; } catch { return null; } };
// Dessins faits par l'appli, pour les blocs allumes, de gauche a droite. bands : larges bandes ; alt : un sur deux ou trois ; grad : degrade.
const ART = [
  {name: tr('Coucher de soleil'), k: 'grad', c: ['#ff3b1f', '#ff9500', '#ff2d92', '#5e5ce6']},
  {name: tr('Arc-en-ciel'), k: 'grad', c: ['#ff0000', '#ffd000', '#00ff40', '#00c8ff', '#4030ff', '#ff00c0']},
  {name: tr('Noël'), k: 'alt', c: ['#ff1a1a', '#00c030', '#ffc83c']},
  {name: tr('Halloween'), k: 'alt', c: ['#ff6a00', '#7a1cff']},
  {name: 'PSG', k: 'bands', c: ['#001eff', '#ff1030', '#ffffff', '#ff1030', '#001eff']},
  {name: tr('France'), k: 'bands', c: ['#0a3cff', '#ffffff', '#ff1a1a']},
  {name: tr('Espagne'), k: 'bands', c: ['#ff1a1a', '#ffc800', '#ff1a1a']},
  {name: tr('Italie'), k: 'bands', c: ['#00a040', '#ffffff', '#ff1a1a']}];
function artColour({k, c}, p, n) {
  if (k === 'alt') return c[p % c.length];
  if (k === 'bands') return c[Math.min(c.length - 1, Math.floor(p * c.length / n))];
  const x = n < 2 ? 0 : p / (n - 1) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(x));
  return '#' + [1, 3, 5].map(j => { const a = parseInt(c[i].slice(j, j + 2), 16), b = parseInt(c[i + 1].slice(j, j + 2), 16); return Math.round(a + (b - a) * (x - i)).toString(16).padStart(2, '0'); }).join('');
}
// '3.10' est plus recent que '3.9'.
const newer = (a, b) => { const [x, y] = [a, b].map(v => /^\d{1,4}\.\d{1,4}$/.test(v) ? v.split('.').map(Number) : null); return !!x && !!y && (x[0] - y[0] || x[1] - y[1]) > 0; };
const packMood = o => o.p ? {...o, p: packPaint(o.p)} : o.n ? {...o, n: KEPT.map(k => o.n[k] ?? null)} : o;
const cut = t => [...String(t).replace(/\s+/g, ' ').trim()].slice(0, 20).join('').trim();
// Une ambiance lue dans un fichier ou dans le telephone : ne garde que ce qui est connu et valable.
function cleanMood(o) {
  if (!o || typeof o.name !== 'string' || !cut(o.name) || !(['Ambilight', 'None'].includes(o.fx) || o.fx === PAINT && openPaint(o.p) || FX.some(f => f[0] === o.fx))) return null;
  const m = {name: cut(o.name), fx: o.fx};
  const v = Array.isArray(o.n) ? Object.fromEntries(KEPT.map((k, i) => [k, o.n[i]])) : o.n;
  if (o.fx === 'Ambilight') m.n = Object.fromEntries(KEPT.filter(n => okNum(n, v?.[n])).map(n => [n, v[n]]));
  else {
    m.b = Number.isFinite(o.b) ? Math.min(255, Math.max(3, Math.round(o.b))) : 255;
    if (o.fx === PAINT) { m.p = openPaint(o.p); if (Number.isInteger(o.a) && o.a > 10 && o.a < 40 && o.a % 10) m.a = o.a; }  // a : mouvement puis vitesse, 25 = respire, vitesse 5.
    else m.c = /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '#ffffff';
  }
  return m;
}
// Nom vide ou deja pris : « Perso 2 », « Course 2 »...
function freeName(wanted, taken) {
  const base = cut(wanted) || tr('Perso');
  for (let i = 1; ; i++) { const n = i === 1 && cut(wanted) ? base : cut([...base].slice(0, 17).join('')) + ' ' + i; if (!taken.includes(n)) return n; }
}
const checksum = t => { let h = 0; for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
const backupSum = d => checksum(JSON.stringify([d.cable_right, d.hdr, SAVED(d.led_tv).map(n => d.n[n]), d.moods, ...(d.led_tv > 3 ? [d.auto] : []), ...(d.led_tv > 4 ? [d.sw, d.profile] : [])]));
// Tout est controle avant de toucher au moindre reglage. Rend le message d'erreur, ou les donnees.
function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { return tr('Ce fichier est abîmé. Rien n’a été changé.'); }
  if (d?.led_tv === 1) return tr('Cette sauvegarde vient d’une ancienne version. Rien n’a été changé : refais une sauvegarde.');
  if (![2, 3, 4, 5, 6].includes(d?.led_tv)) return tr('Ce fichier n’est pas une sauvegarde LED TV. Rien n’a été changé.');
  const ok = typeof d.cable_right === 'boolean' && (d.led_tv < 4 || typeof d.auto === 'boolean') && (d.led_tv < 5 || Array.isArray(d.sw) && d.sw.length === SWS.length && d.sw.every(v => typeof v === 'boolean') && ['Game', 'Film', 'Auto'].includes(d.profile)) && ['Auto', 'HDR', 'SDR'].includes(d.hdr) && Array.isArray(d.moods) && d.n && SAVED(d.led_tv).every(n => okNum(n, d.n[n]));
  if (!ok || d.sum !== backupSum(d)) return tr('Ce fichier est incomplet ou abîmé. Rien n’a été changé.');
  return {led_tv: d.led_tv, auto: d.auto === true, sw: d.sw, profile: d.profile, cable_right: d.cable_right, hdr: d.hdr, n: d.n, moods: d.moods.map(cleanMood).filter(Boolean).slice(0, MAX_MOODS)};
}
const store = {get: () => { try { const l = JSON.parse(localStorage.moods || '[]'); return Array.isArray(l) ? l.map(cleanMood).filter(Boolean) : []; } catch { return []; } }, keep: v => { try { localStorage.moods = JSON.stringify(v); } catch {} }, set: v => { store.keep(v); sendMoods(); }};

