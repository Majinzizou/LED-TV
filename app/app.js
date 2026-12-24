// Appli LED TV : servie par le boitier lui-meme (web_server js_include).
const L = 'light/TV Backlight', N = n => 'number/' + n, ZONES = 28;
const S = {}, sent = {};
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const FX = [['Rainbow', 'Arc-en-ciel'], ['Rainbow fast', 'Arc-en-ciel rapide'], ['Color wipe', 'Balayage'],
  ['Scan', 'Va-et-vient'], ['Twinkle', 'Scintillement'], ['Random twinkle', 'Étoiles'],
  ['Fireworks', 'Feux d’artifice'], ['Flicker', 'Bougie'], ['Breathing', 'Respiration'], ['Wave', 'Vague']];
const TINTS = ['#ffffff', '#ffb46b', '#ff3b30', '#ff9500', '#ffd60a', '#34c759', '#00c7be', '#0a84ff', '#5e5ce6', '#ff2d92'];
const TUNE = [['Color: saturation', 'Intensité des couleurs, hors HDR', 1.5], ['Color: white balance R', 'Rouge', 1],
  ['Color: white balance G', 'Vert', 1], ['Color: white balance B', 'Bleu', .85],
  ['Ambilight smoothing', 'Douceur des changements', 45],
  ['HDMI: sampling depth', 'Bord de l’image utilisé', 2]];
const LIM = {'Color: saturation': [.5, 2.5, .1], 'Color: white balance R': [.5, 1.5, .02],
  'Color: white balance G': [.5, 1.5, .02], 'Color: white balance B': [.5, 1.5, .02], 'Ambilight smoothing': [0, 500, 5], 'HDMI: sampling depth': [1, 6, 1]};
// Taille en cm : nom dans le boitier, texte, depart, mini, maxi.
const DIMS = {width: ['Layout width', 'Largeur du ruban en haut', 71, 20, 160], height: ['Layout height', 'Hauteur des côtés', 40, 12, 95],
  start: ['Layout start', 'Départ au-dessus du coin du bas', 0, -30, 60], len: ['Layout strip length', 'Longueur totale du ruban', 260, 200, 320]};
const dim = k => { const v = num(DIMS[k][0]); return isNaN(v) ? DIMS[k][2] : v; };

const TEST = 'Placement test';
const BL = 'Ambilight brightness', SM = 'Ambilight smoothing', SA = 'Color: saturation', HS = 'HDR saturation';
// Ambiances : effet, luminosite, et reglages du suivi ou couleur fixe.
const MOODS = [
  {name: 'Jeu', icon: 'game', dot: '#2f7cf6', fx: 'Ambilight', n: {[BL]: 100, [SM]: 15, [SA]: 1.5, [HS]: 1.2}},
  {name: 'Film', icon: 'film', dot: '#a24bd8', fx: 'Ambilight', n: {[BL]: 60, [SM]: 120, [SA]: 1.3, [HS]: 1}},
  {name: 'Nuit', icon: 'moon', dot: '#c75b12', fx: 'None', c: '#ff7a2e', b: 26}];
const WB = 'Color: white balance ';
const WHITE = [['Trop violet', {R: -.04, B: -.04}], ['Trop bleu', {B: -.06}], ['Trop jaune', {B: .06}],
  ['Trop rouge', {R: -.06}], ['Trop vert', {G: -.06}]];
const SIRI = [['Allume les LED', 'turn_on'], ['Éteins les LED', 'turn_off'], ['Suivi écran', 'turn_on?effect=Ambilight'],
  ['LED rouges', 'turn_on?effect=None&r=255&g=59&b=48'], ['LED bleues', 'turn_on?effect=None&r=10&g=132&b=255'], ['LED vertes', 'turn_on?effect=None&r=52&g=199&b=89'],
  ['LED violettes', 'turn_on?effect=None&r=94&g=92&b=230'], ['LED blanches', 'turn_on?effect=None&r=255&g=255&b=255'],
  ['LED mode nuit', 'turn_on?effect=None&r=255&g=122&b=46&brightness=26'], ['LED arc-en-ciel', 'turn_on?effect=Rainbow']];
const siriUrl = i => 'http://hdmi-syncbox.local/light/TV%20Backlight/' + SIRI[i][1];
const SAVED = () => [...TUNE.map(t => t[0]), BL, 'HDR reference white', 'HDR saturation', 'HDR contrast', 'Auto off delay', 'Standby level', 'Standby hue', ...Object.values(DIMS).map(d => d[0]), 'Layout zones off A', 'Layout zones off B'];
// Valeurs acceptees par le boitier : controle des sauvegardes et des ambiances.
const RANGE = {...LIM, 'Ambilight brightness': [1, 100], 'HDR reference white': [80, 400], 'HDR saturation': [.5, 2.5], 'HDR contrast': [1, 2], 'Auto off delay': [0, 60],
  'Standby level': [0, 40], 'Standby hue': [0, 359], ...Object.fromEntries(Object.values(DIMS).map(d => [d[0], d.slice(3)])), 'Layout zones off A': [0, 16383], 'Layout zones off B': [0, 16383]};
const okNum = (n, v) => typeof v === 'number' && Number.isFinite(v) && !!RANGE[n] && v >= RANGE[n][0] && v <= RANGE[n][1];
const MAX_MOODS = 12;
const cut = t => [...String(t).replace(/\s+/g, ' ').trim()].slice(0, 20).join('').trim();
// Une ambiance lue dans un fichier ou dans le telephone : ne garde que ce qui est connu et valable.
function cleanMood(o) {
  if (!o || typeof o.name !== 'string' || !cut(o.name) || !(['Ambilight', 'None'].includes(o.fx) || FX.some(f => f[0] === o.fx))) return null;
  const m = {name: cut(o.name), fx: o.fx};
  if (o.fx === 'Ambilight') m.n = Object.fromEntries([BL, SM, SA, HS].filter(n => okNum(n, o.n?.[n])).map(n => [n, o.n[n]]));
  else {
    m.b = Number.isFinite(o.b) ? Math.min(255, Math.max(3, Math.round(o.b))) : 255;
    m.c = /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '#ffffff';
  }
  return m;
}
// Nom vide ou deja pris : « Perso 2 », « Course 2 »...
function freeName(wanted, taken) {
  const base = cut(wanted) || 'Perso';
  for (let i = 1; ; i++) { const n = i === 1 && cut(wanted) ? base : cut([...base].slice(0, 17).join('')) + ' ' + i; if (!taken.includes(n)) return n; }
}
const checksum = t => { let h = 0; for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
const backupSum = d => checksum(JSON.stringify([d.cable_right, d.hdr, SAVED().map(n => d.n[n]), d.moods]));
// Tout est controle avant de toucher au moindre reglage. Rend le message d'erreur, ou les donnees.
function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { return 'Ce fichier est abîmé. Rien n’a été changé.'; }
  if (d?.led_tv === 1) return 'Cette sauvegarde vient d’une ancienne version. Rien n’a été changé : refais une sauvegarde.';
  if (d?.led_tv !== 2) return 'Ce fichier n’est pas une sauvegarde LED TV. Rien n’a été changé.';
  const ok = typeof d.cable_right === 'boolean' && ['Auto', 'HDR', 'SDR'].includes(d.hdr) && Array.isArray(d.moods) && d.n && SAVED().every(n => okNum(n, d.n[n]));
  if (!ok || d.sum !== backupSum(d)) return 'Ce fichier est incomplet ou abîmé. Rien n’a été changé.';
  return {cable_right: d.cable_right, hdr: d.hdr, n: d.n, moods: d.moods.map(cleanMood).filter(Boolean).slice(0, MAX_MOODS)};
}
const store = {get: () => { try { const l = JSON.parse(localStorage.moods || '[]'); return Array.isArray(l) ? l.map(cleanMood).filter(Boolean) : []; } catch { return []; } }, set: v => { try { localStorage.moods = JSON.stringify(v); } catch {} }};

const head = (t, a) => document.head.append(Object.assign(document.createElement(t), a));
document.documentElement.lang = 'fr';
document.title = 'LED TV';
head('meta', {name: 'viewport', content: 'width=device-width,initial-scale=1,viewport-fit=cover'});
head('meta', {name: 'apple-mobile-web-app-capable', content: 'yes'});
head('meta', {name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent'});
head('meta', {name: 'theme-color', content: '#f2f2f7', media: '(prefers-color-scheme: light)'});
head('meta', {name: 'theme-color', content: '#000000', media: '(prefers-color-scheme: dark)'});
const LOGO = rx => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="f" x2="0" y2="1"><stop stop-color="#23233a"/><stop offset="1" stop-color="#08080d"/></linearGradient><linearGradient id="l" gradientUnits="userSpaceOnUse" x1="96" y1="0" x2="416" y2="0"><stop stop-color="#19b5ff"/><stop offset=".35" stop-color="#7a5cff"/><stop offset=".68" stop-color="#ff3d9a"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient><linearGradient id="e" x2="0" y2="1"><stop stop-color="#1b1b26"/><stop offset="1" stop-color="#050508"/></linearGradient><filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="34"/></filter></defs><rect width="512" height="512" rx="${rx}" fill="url(#f)"/><g fill="none" stroke="url(#l)" stroke-linecap="round" stroke-linejoin="round"><path d="M98 338V188a44 44 0 0 1 44-44h228a44 44 0 0 1 44 44v150" stroke-width="64" filter="url(#b)"/><path d="M98 338V188a44 44 0 0 1 44-44h228a44 44 0 0 1 44 44v150" stroke-width="24"/></g><rect x="134" y="180" width="244" height="160" rx="20" fill="url(#e)" stroke="#fff" stroke-opacity=".22" stroke-width="3"/><path d="M212 384h88" stroke="#fff" stroke-opacity=".85" stroke-width="16" stroke-linecap="round"/></svg>`);
document.querySelector('link[rel=icon]')?.remove();
head('link', {rel: 'icon', href: LOGO(114)});
// L'ecran d'accueil de l'iPhone veut un PNG carre : il arrondit lui-meme.
{
  const i = new Image();
  i.onload = () => {
    const c = Object.assign(document.createElement('canvas'), {width: 180, height: 180});
    c.getContext('2d').drawImage(i, 0, 0, 180, 180);
    head('link', {rel: 'apple-touch-icon', href: c.toDataURL()});
  };
  i.src = LOGO(0);
}
head('style', {textContent: `
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{color-scheme:light dark;--bg:#f2f2f7;--card:#fff;--sheet:#f2f2f7;--ctl:rgba(118,118,128,.14);--thumb:#fff;--tx:#000;--mut:rgba(60,60,67,.78);--sep:rgba(60,60,67,.18);--ac:#0071e3;--link:#0066cc;--red:#d70015;--glass:rgba(255,255,255,.72);--edge:rgba(255,255,255,.7);--bar:#d9d9df}
@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--sheet:#161618;--ctl:rgba(118,118,128,.3);--thumb:#636366;--tx:#fff;--mut:rgba(235,235,245,.68);--sep:rgba(120,120,128,.32);--link:#4da3ff;--red:#ff6961;--glass:rgba(44,44,48,.66);--edge:rgba(255,255,255,.16);--bar:#2c2c2e}}
html{-webkit-text-size-adjust:100%}html,.body{scrollbar-width:none}html::-webkit-scrollbar,.body::-webkit-scrollbar{display:none}
body{margin:0;background:var(--bg);color:var(--tx);font:1.0625rem/1.35 -apple-system,system-ui,sans-serif;font-optical-sizing:auto}
main{max-width:30rem;margin:auto;padding:max(1.25rem,env(safe-area-inset-top)) 1rem calc(7.5rem + env(safe-area-inset-bottom));display:grid;gap:1.25rem}
main>*,.view>*{min-width:0}
[hidden]{display:none!important}
header{display:flex;align-items:center;justify-content:space-between;gap:1rem}
h1{font-size:2.125rem;line-height:1.1;letter-spacing:-.022em;margin:0}
h2{font-size:1.375rem;line-height:1.2;letter-spacing:-.015em;margin:0}
p{margin:0}.mut{color:var(--mut);font-size:.9375rem}
button,input,select{font:inherit;color:inherit}
button{border:0;background:var(--ctl);border-radius:.875rem;min-height:2.75rem;padding:.5rem 1rem;cursor:pointer;font-weight:500;transition:transform .35s cubic-bezier(.2,.9,.3,1),background-color .2s;touch-action:manipulation;user-select:none;-webkit-user-select:none}
button *{pointer-events:none}
button:active{transform:scale(.96);transition-duration:.08s}
button:disabled,input:disabled,select:disabled{opacity:.4;cursor:default}
:focus-visible{outline:3px solid var(--link);outline-offset:2px}
svg.i{width:1.5rem;height:1.5rem;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;display:block}
#pw{width:3.5rem;height:3.5rem;border-radius:50%;padding:0;display:grid;place-items:center;flex:none}
#pw[aria-pressed=true]{background:var(--ac);color:#fff}
#msg{background:var(--card);border-radius:1.25rem;padding:.75rem .75rem .75rem 1rem;font-size:.9375rem;display:flex;align-items:center;gap:.75rem;justify-content:space-between}
#msg button{flex:none;font-size:.9375rem}
#hdrb{position:absolute;top:.875rem;right:.875rem;padding:.1875rem .625rem;border-radius:1rem;background:#fff;color:#000;font-size:.8125rem;font-weight:700;letter-spacing:.04em;animation:in .3s ease-out}
#stage{position:relative;background:#0b0b0e;border-radius:1.75rem;overflow:hidden}
#tv{display:block;width:100%}
#tv path{fill:none}#tv path,#tv rect{transition:stroke .35s,fill .35s,opacity .35s}
#tv.ed [data-i]{cursor:pointer}#tv:not(.ed) [data-i]{pointer-events:none}
.view{display:grid;gap:1.75rem;animation:in .22s ease-out}
.view>section{display:grid;gap:.75rem}
@keyframes in{from{opacity:0}}
.seg{position:relative;display:flex;background:var(--ctl);border-radius:.875rem;padding:.1875rem}
.seg button{position:relative;flex:1;background:none;border-radius:.75rem;padding:.375rem;font-size:.9375rem}
.seg [aria-pressed=true]{font-weight:600}
.th{position:absolute;left:0;top:.1875rem;bottom:.1875rem;width:0;border-radius:.75rem;background:var(--thumb);box-shadow:0 2px 8px rgba(0,0,0,.16)}
.list{background:var(--card);border-radius:1.25rem;padding:0 1rem}
.li{display:flex;align-items:center;justify-content:space-between;gap:.75rem;min-height:3.25rem;padding:.375rem 0;width:100%;text-align:left;border-radius:0;background:none;font-weight:400}
.li+.li{border-top:1px solid var(--sep)}
button.li:active{transform:none;opacity:.55}
.li>span:first-child{flex:1;min-width:0}
.mood{padding:.75rem 0}.mood+.mood{border-top:1px solid var(--sep)}.mood .txt{background:var(--ctl)}.mood .row{margin-top:.25rem}
.li small{display:block;color:var(--mut);font-size:.8125rem;letter-spacing:.005em}
.li svg.i{width:1.125rem;height:1.125rem;color:var(--mut);flex:none}
output{color:var(--mut);font-variant-numeric:tabular-nums}
#moods{display:flex;gap:.75rem;overflow-x:auto;margin:0 -1rem;padding:.25rem 1rem;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:1rem}
#moods::-webkit-scrollbar{display:none}
#moods button{flex:0 0 6.25rem;scroll-snap-align:start;min-height:6rem;background:var(--card);border-radius:1.25rem;padding:.75rem;display:grid;align-content:space-between;justify-items:start;text-align:left;font-size:.9375rem;line-height:1.15;overflow:hidden;overflow-wrap:anywhere}
.dot{width:2.25rem;height:2.25rem;border-radius:50%;display:grid;place-items:center;color:#fff;background:var(--c,#6e6e73)}
.dot svg.i{width:1.25rem;height:1.25rem}
#bar{position:relative;height:4rem;border-radius:1.375rem;background:var(--bar);overflow:hidden;touch-action:pan-y;cursor:pointer;user-select:none;-webkit-user-select:none}
#bar:focus-within:has(:focus-visible){outline:3px solid var(--link);outline-offset:2px}
#bar input{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;margin:0}
#fill{position:absolute;inset:0;background:#fff;transform:translateX(calc(var(--p,0)*1% - 100%));box-shadow:1px 0 6px rgba(0,0,0,.25)}
#bar .lab{position:absolute;inset:0;display:flex;align-items:center;gap:.625rem;padding:0 1.125rem;font-weight:600;color:#1c1c1e;pointer-events:none}
#bar .lab.b{color:var(--tx);clip-path:inset(0 0 0 calc(var(--p,0)*1%))}#bar .lab.a{clip-path:inset(0 calc(100% - var(--p,0)*1%) 0 0)}
#bar .lab span{margin-left:auto;font-variant-numeric:tabular-nums}
#bar.off{opacity:.4;pointer-events:none}
label.sl{display:grid;gap:.25rem;padding:.75rem 0}label.sl+label.sl{border-top:1px solid var(--sep)}
.row{display:flex;align-items:center;justify-content:space-between;gap:.75rem}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:2.25rem;margin:0;background:none;cursor:pointer;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:.375rem;border-radius:1rem;background:var(--track,linear-gradient(90deg,var(--ac) calc(var(--p)*1%),var(--ctl) 0))}
input[type=range]::-moz-range-track{height:.375rem;border-radius:1rem;background:var(--track,linear-gradient(90deg,var(--ac) calc(var(--p)*1%),var(--ctl) 0))}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:1.75rem;height:1.75rem;margin-top:-.6875rem;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25),0 4px 10px rgba(0,0,0,.2)}
input[type=range]::-moz-range-thumb{width:1.75rem;height:1.75rem;border:0;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25),0 4px 10px rgba(0,0,0,.2)}
#dh{--track:linear-gradient(90deg,#ed3b3b,#eded3b,#3bed3b,#3beded,#3b3bed,#ed3bed,#ed3b3b)}
#tints{display:grid;grid-template-columns:repeat(5,1fr);gap:.75rem;justify-items:center;padding:1rem 0}
#tints button{width:3rem;height:3rem;border-radius:50%;padding:0;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}
#tints [aria-pressed=true]{box-shadow:0 0 0 3px var(--card),0 0 0 5.5px var(--link)}
#pick{width:3.5rem;height:2.25rem;border:0;border-radius:.75rem;background:none;padding:0}
#fx{display:grid;grid-template-columns:1fr 1fr;gap:.625rem}
#fx button{background:var(--card);min-height:3.25rem}
#fx [aria-pressed=true],#test.on,#marks.on{background:var(--ac);color:#fff}
.step{display:flex;align-items:center;flex:none}
.step output{width:3.9rem;text-align:center;color:var(--tx)}
.step button{width:2.75rem;padding:0;font-size:1.375rem;line-height:1;font-weight:400}
.chips{display:flex;flex-wrap:wrap;gap:.625rem}.chips button{flex:1 1 28%}
#sleep button{flex-basis:20%;padding:.5rem .25rem}
#sleep [aria-pressed=true]{background:var(--ac);color:#fff}
.sheet .chips button{background:var(--card)}
.link{color:var(--link);background:none}.del{color:var(--red);background:none;padding:.5rem}
.key{display:inline-block;width:.75rem;height:.75rem;border-radius:.25rem;margin-right:.5rem;vertical-align:-.0625rem}
table{border-collapse:collapse;width:100%;font-size:.9375rem}
td,th{padding:.75rem .25rem;text-align:left;vertical-align:top}tr+tr>*{border-top:1px solid var(--sep)}
th{font-weight:600;white-space:nowrap}td:last-child{text-align:right;color:var(--mut);white-space:nowrap}
ol{margin:0;padding:0;list-style:none;counter-reset:n}
ol li{counter-increment:n;display:grid;grid-template-columns:2rem 1fr;column-gap:.75rem;row-gap:.25rem;padding:1rem 0}ol li+li{border-top:1px solid var(--sep)}
ol li::before{content:counter(n);grid-row:span 2;width:2rem;height:2rem;border-radius:50%;background:var(--ctl);display:grid;place-items:center;font-weight:600;font-size:.9375rem}
ol strong{white-space:nowrap}
ol b{align-self:center;font-weight:600}
select,.txt{background:var(--ctl);border:0;border-radius:.875rem;min-height:2.75rem;padding:0 .875rem;min-width:0;max-width:100%}
.txt{width:100%;background:var(--card)}
#file{display:none}
nav{position:fixed!important;z-index:2;left:50%;bottom:max(.875rem,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(calc(100% - 2rem),24rem);border-radius:2rem!important;padding:.25rem!important;background:var(--glass)!important;-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);box-shadow:0 10px 32px rgba(0,0,0,.24),inset 0 1px 0 var(--edge)}
nav button{border-radius:1.75rem!important;font-size:.75rem!important;letter-spacing:.01em;display:grid;justify-items:center;gap:.0625rem;min-height:3.25rem;font-weight:600}
nav .th{top:.25rem;bottom:.25rem;border-radius:1.75rem;background:var(--ctl);box-shadow:none}
nav [aria-pressed=true]{color:var(--link)}
.fade{position:fixed;inset:auto 0 0;height:7rem;pointer-events:none;z-index:1;background:linear-gradient(transparent,var(--bg) 85%)}
#undo{position:fixed;z-index:5;left:50%;translate:-50%;bottom:calc(max(.875rem,env(safe-area-inset-bottom)) + 4.5rem);min-width:8rem;border-radius:2rem;background:var(--tx);color:var(--bg);box-shadow:0 6px 24px rgba(0,0,0,.3);animation:in .2s ease-out}
#warn{background:var(--card);border-radius:1.25rem;padding:.9rem 1rem;margin-bottom:1rem}
#warn div{display:flex;gap:.5rem;margin-top:.75rem}#warn button{flex:1}#warnfix{background:var(--ac);color:#fff}
#scrim{position:fixed;inset:0;z-index:3;background:rgba(0,0,0,.5);opacity:0}
.sheet{position:fixed;z-index:4;left:50%;bottom:0;width:min(100%,32rem);max-height:88dvh;display:flex;flex-direction:column;background:var(--sheet);border-radius:1.75rem 1.75rem 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.3);transform:translate(-50%,100%);outline:0}
.sheet::after{content:'';position:absolute;top:100%;left:0;right:0;height:12rem;background:var(--sheet)}
.grab{touch-action:none;cursor:grab;padding:.5rem 1rem .75rem;display:grid;grid-template-columns:1fr auto;align-items:center;gap:.5rem .75rem;user-select:none;-webkit-user-select:none}
.grab::before{content:'';grid-column:1/-1;justify-self:center;width:2.25rem;height:.3125rem;border-radius:1rem;background:var(--mut);opacity:.6}
.body{overflow-y:auto;overscroll-behavior:contain;padding:.25rem 1rem calc(2rem + env(safe-area-inset-bottom));display:grid;gap:1rem}
.body>*{min-width:0}
@media(prefers-reduced-motion:reduce){*{animation-duration:.01s!important}button:active{transform:none;opacity:.6}.sheet{animation:in .2s!important;animation-duration:.2s!important}}
@media(prefers-reduced-transparency:reduce){nav{background:var(--card)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}
@media(prefers-contrast:more){:root{--mut:var(--tx);--sep:var(--tx)}nav{background:var(--card)!important;border:1px solid var(--tx)}.list,#moods button{outline:1px solid var(--tx)}}
`});

const ic = p => `<svg class=i viewBox="0 0 24 24" aria-hidden=true>${p}</svg>`;
const I = {
  power: '<path d="M12 3v8M6.8 6.6a7.8 7.8 0 1 0 10.4 0"/>', sun: '<circle cx=12 cy=12 r=4 /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  game: '<path d="M7.5 7h9a5 5 0 0 1 5 5.6l-.4 3a2.4 2.4 0 0 1-4.2 1.2L15 14.5H9l-1.9 2.3a2.4 2.4 0 0 1-4.2-1.2l-.4-3A5 5 0 0 1 7.5 7zM8 9.5v2.5M6.750 10.750h2.5M16 10.750h.01"/>',
  film: '<rect x=3 y=5 width=18 height=14 rx=2.5 /><path d="M8 5v14M16 5v14M3 12h18"/>', moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  tv: '<rect x=3 y=5 width=18 height=12 rx=2 /><path d="M8 20.5h8"/>', dial: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx=15 cy=7 r=2 /><circle cx=9 cy=17 r=2 />'};
const sheet = (id, title, html) => `<div class=sheet id=s-${id} role=dialog aria-modal=true aria-label="${title}" tabindex=-1 hidden><div class=grab><h2>${title}</h2><button class=x aria-label=Fermer style="border-radius:50%;width:2.75rem;padding:0;display:grid;place-items:center">${ic(I.close)}</button></div><div class=body>${html}</div></div>`;
const go = (id, title, sub) => `<button class=li data-sheet=${id}><span>${title}${sub ? `<small>${sub}</small>` : ''}</span>${ic(I.next)}</button>`;
const seg = (id, items) => `<div class=seg id=${id}><i class=th></i>${items.map(([a, t]) => `<button ${a}>${t}</button>`).join('')}</div>`;
const stepper = (a, b, id, t) => `<span class=step><button ${a} aria-label="${t} : moins">−</button><output id=${id}></output><button ${b} aria-label="${t} : plus">+</button></span>`;

document.body.innerHTML = `<main>
<header><div><h1>LED TV</h1><p class=mut id=st role=status>Connexion…</p></div><button id=pw aria-label="Allumer ou éteindre les LED">${ic(I.power)}</button></header>
<div id=msg hidden></div>
<p class=mut id=off hidden>Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison. L’appli réessaie toute seule.</p>
<div id=warn role=status hidden><span></span><div><button id=warnfix></button><button id=warnno>Ignorer</button></div></div>
<div id=stage><span id=hdrb hidden>HDR</span><svg id=tv viewBox="0 0 320 212" role=group aria-label="Blocs allumés autour de la TV"></svg></div>
<div class=view id=v-ctl>
<section><div id=bar><div id=fill></div><div class="lab b" aria-hidden=true>${ic(I.sun)}Luminosité<span class=bv></span></div><div class="lab a" aria-hidden=true>${ic(I.sun)}Luminosité<span class=bv></span></div><input type=range id=br min=1 max=100 step=1 aria-label=Luminosité></div>
${seg('mode', [['data-m=hdmi', 'Suivi écran'], ['data-m=color', 'Couleur'], ['data-m=fx', 'Effets']])}
<p class=mut id=hint></p>
<div id=color class=list hidden><div id=tints></div><div class=li><label for=pick>Autre couleur</label><input type=color id=pick></div></div>
<div id=fx hidden></div></section>
<section><h2>Ambiances</h2><div id=moods></div></section>
<section><div class=row><h2>Minuterie</h2><output id=slp></output></div><div class=chips id=sleep><button data-s=0>Arrêt</button><button data-s=30>30 min</button><button data-s=60>1 h</button><button data-s=120>2 h</button></div></section>
</div>
<div class=view id=v-place hidden>
<section>${seg('side', [['data-b=0', 'Vue de face'], ['data-b=1', 'Vue de dos']])}<p class=mut id=sidehint></p>
<div class=chips><button id=test></button><button id=marks></button></div><p class=mut id=testhint></p>
<div class=list><div class=li><span>Un seul bloc</span>${stepper('id=prev', 'id=nextb', 'blk', 'Bloc')}</div></div><p class=mut id=where></p></section>
<section><h2>Pose</h2><div class=list>${go('guide', 'Guide de pose', '11 étapes, avec tes mesures')}${go('map', 'Où va chaque bloc')}</div></section>
<section id=size><h2>Taille du ruban</h2><div class=list><div class=li><span>Taille de la TV</span>${stepper('data-in=-1', 'data-in=1', 'inch', 'Pouces')}</div></div>
<p class=mut>Commence par là, puis ajuste au centimètre. Garde le doigt appuyé pour aller plus vite.</p>
<div class=list>${Object.entries(DIMS).map(([k, d]) => `<div class=li><span>${d[1]}</span>${stepper(`data-k=${k} data-d=-1`, `data-k=${k} data-d=1`, 'd-' + k, d[1])}</div>`).join('')}</div>
<p id=short hidden></p>
<p class=mut>Arrivée du câble, TV vue de face</p>${seg('cab', [['data-c=0', 'En bas à gauche'], ['data-c=1', 'En bas à droite']])}</section>
<section><h2>Blocs</h2><p class=mut>Touche un bloc sur le dessin de la TV pour l’éteindre ou le rallumer.</p><p class=mut id=zs></p><button id=allon>Rallumer tous les blocs</button></section>
</div>
<div class=view id=v-set hidden>
<section><h2>Image</h2><div class=list>${go('white', 'Corriger le blanc', 'Si le blanc paraît violet, bleu ou jaune')}${go('tune', 'Couleurs et douceur')}</div></section>
<section><h2>Mode HDR</h2>${seg('hdrm', [['data-r=Auto', 'Auto'], ['data-r=HDR', 'HDR'], ['data-r=SDR', 'SDR']])}
<div class=list><div class=li><span>Utilisé en ce moment</span><output id=hdrnow></output></div><label class=sl><span class=row>Blanc de référence<output id=hwo></output></span><input type=range id=hw min=80 max=400 step=1></label><label class=sl><span class=row>Intensité des couleurs en HDR<output id=hso></output></span><input type=range id=hs min=.5 max=2.5 step=.1></label><label class=sl><span class=row>Contraste en HDR<output id=hco></output></span><input type=range id=hc min=1 max=2 step=.05></label></div>
<p class=mut id=hdrh></p></section>
<section><h2>Quand la console s’éteint</h2>${seg('idle', [['data-q=off', 'S’éteindre'], ['data-q=dim', 'Veilleuse'], ['data-q=no', 'Rien']])}
<div class=list id=autorow><div class=li><label for=auto>Sans image depuis</label><select id=auto><option value=1>1 min</option><option value=2>2 min</option><option value=5>5 min</option><option value=10>10 min</option><option value=30>30 min</option></select></div></div>
<div class=list id=dim><label class=sl><span class=row>Intensité<output id=dlo></output></span><input type=range id=dl min=1 max=40></label><label class=sl><span class=row>Couleur<span id=dhk style="width:1.75rem;height:1.75rem;border-radius:50%"></span></span><input type=range id=dh min=0 max=359></label></div>
<p class=mut id=idleh></p></section>
<section><h2>Appareils</h2><div class=list>${go('phone', 'iPhone et Siri')}${go('backup', 'Sauvegarde')}${go('diag', 'Diagnostic', 'Si quelque chose ne va pas')}</div></section>
</div></main>
<div class=fade></div>
<nav class=seg id=nav aria-label=Onglets><i class=th></i><button data-v=ctl>${ic(I.sun)}Contrôle</button><button data-v=place>${ic(I.tv)}Placement</button><button data-v=set>${ic(I.dial)}Réglages</button></nav>
<div id=scrim hidden></div>
<button id=undo hidden>Annuler</button>
${sheet('moods', 'Mes ambiances', `<p class=mut>Garde les réglages actuels pour les retrouver en un appui.</p><input class=txt id=mname maxlength=20 placeholder="Nom, par exemple Course" aria-label="Nom de l’ambiance"><button id=savemood style="background:var(--ac);color:#fff">Enregistrer</button><p class=mut id=mhint></p><div class=list id=mlist></div>`)}
${sheet('guide', 'Guide de pose', '<div class=list><ol id=steps></ol></div>')}
${sheet('map', 'Où va chaque bloc', '<div class=list><table id=map></table></div>')}
${sheet('white', 'Corriger le blanc', `<p class=mut>Affiche une image toute blanche sur la console, mets « Suivi écran », puis regarde le mur sans passer par la caméra du téléphone. Appuie jusqu’à ce que ce soit blanc.</p><div class=chips id=white>${WHITE.map(([t], i) => `<button data-w=${i}>${t}</button>`).join('')}</div><p class=mut id=wnow></p><button id=wreset style="background:var(--card)">Remettre à zéro</button>`)}
${sheet('tune', 'Couleurs et douceur', `<p class=mut>Ces réglages agissent sur le suivi de l’écran.</p><div class=list>${TUNE.map(([n, t], i) => `<label class=sl><span class=row>${t}<output id=t${i}></output></span><input type=range data-t=${i} min=${LIM[n][0]} max=${LIM[n][1]} step=${LIM[n][2]}></label>`).join('')}</div><p class=mut>Bord fin : les LED suivent mieux les détails. Bord large : les couleurs bougent moins. La taille affichée est celle des côtés gauche et droit.</p><button id=rst style="background:var(--card)">Remettre les réglages de départ</button>`)}
${sheet('phone', 'iPhone et Siri', `<p class=mut>Pour l’avoir comme une appli : ouvre cette page dans Safari, touche Partager, puis « Sur l’écran d’accueil ».</p><h2>Avec Siri</h2><p class=mut>Choisis une action et copie son adresse.</p><div class=row><select id=sirisel aria-label="Action pour Siri" style="flex:1">${SIRI.map(([t], i) => `<option value=${i}>${t}</option>`).join('')}</select><button id=siricopy>Copier</button></div><p class=mut id=sirimsg role=status style="overflow-wrap:anywhere"></p><p class=mut>Dans l’appli Raccourcis : crée un raccourci, ajoute « Obtenir le contenu de l’URL » et colle l’adresse. Déplie l’action, puis mets la méthode sur POST. Donne-lui un nom, par exemple « <span id=siriname></span> », puis dis « Dis Siri » et ce nom. Fais un raccourci par action. Ça marche seulement sur le Wi-Fi de la maison.</p>`)}
${sheet('diag', 'Diagnostic', '<div class=list><table id=dg></table></div><p class=mut id=dgh></p>')}
${sheet('backup', 'Sauvegarde', `<p class=mut>Garde la taille, les couleurs et tes ambiances dans un fichier.</p><div class=chips><button id=exp>Enregistrer</button><button id=imp>Restaurer</button></div><input type=file id=file accept=".json,application/json"><p class=mut id=bk role=status></p>`)}`;
$('#tints').innerHTML = TINTS.map(c => `<button data-h="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('');
$('#fx').innerHTML = FX.map(([k, t]) => `<button data-e="${k}">${t}</button>`).join('');

// Une seule requete a la fois : le boitier est petit. Seule la derniere valeur de chaque commande compte.
const drag = new Set();
let live = false, failed = false, sending = false, lostCmd = false;
const waiting = new Map();
// Une requete sans reponse est abandonnee : sinon elle bloquerait toutes les commandes suivantes.
const flying = new Set();
async function call(url, method) {
  const a = new AbortController(), t = setTimeout(() => a.abort(), 4000);
  flying.add(a);
  try {
    const r = await fetch(url, {method, signal: a.signal});
    return {ok: r.ok, text: await r.text()};
  } finally { clearTimeout(t); flying.delete(a); }
}
// Toutes les commandes peuvent etre repetees sans risque.
async function send(url) {
  for (let i = 0; i < 3; i++) {
    try { return (await call(url, 'POST')).ok; } catch { await new Promise(r => setTimeout(r, 400)); }
  }
  return false;
}
async function post(id, act, q = {}) {
  const key = id + '|' + act, opposite = {turn_on: 'turn_off', turn_off: 'turn_on'}[act];
  if (opposite) waiting.delete(id + '|' + opposite);
  waiting.set(key, {id, act, q: {...waiting.get(key)?.q, ...q}});
  sent[id] = Date.now();
  if (sending) return;
  sending = true;
  while (waiting.size) {
    const [k, c] = waiting.entries().next().value;
    waiting.delete(k);
    const url = '/' + c.id.split('/').map(encodeURIComponent).join('/') + '/' + c.act + '?' + new URLSearchParams(c.q);
    failed = !await send(url);
    sent[c.id] = Date.now();
    if (waiting.size) await new Promise(r => setTimeout(r, 60));  // Laisse respirer le boitier pendant un glissement.
    if (failed) {  // Boitier perdu : on oublie les vieilles commandes et on relit son etat reel.
      waiting.clear();
      lostCmd = true;
      connect();
      setTimeout(() => { failed = false; draw(); }, 4000);
    }
  }
  sending = false;
  draw();
}
const num = n => S[N(n)] ? +S[N(n)].value : NaN;
// Annuler : garde les valeurs d'avant le dernier changement. Un glissement ou une ambiance compte pour un seul.
let past = null, pastT, quiet = false;
function note(id, back) {
  if (quiet) return;
  if (!past || Date.now() - past.at > 1500 && !drag.size) past = {m: new Map()};
  past.at = Date.now();
  if (!past.m.has(id)) past.m.set(id, back);
  $('#undo').hidden = false;
  clearTimeout(pastT);
  pastT = setTimeout(() => { $('#undo').hidden = true; past = null; }, 8000);
}
const setNum = (n, v, always) => {
  const old = num(n);
  if (!isNaN(old) && old !== v && (always || view !== 'ctl') && n !== 'Test block' && n !== 'Sleep timer') note(n, () => setNum(n, old));
  (S[N(n)] ||= {}).value = v; post(N(n), 'set', {value: v});
  draw();
};
const light = q => { post(L, 'turn_on', q); };
const li = () => S[L] || {};
const HW = 'HDR reference white', HC = 'HDR contrast', hdrMode = () => S['select/HDR mode']?.state || 'Auto';
const mode = () => li().effect === 'Ambilight' ? 'hdmi' : !li().effect || li().effect === 'None' ? 'color' : 'fx';
const hex = c => '#' + ['r', 'g', 'b'].map(k => (c?.[k] ?? 255).toString(16).padStart(2, '0')).join('');
const rgb = h => ({r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5), 16)});
const right = () => S['switch/Layout cable right']?.state === 'ON';
const offMask = () => (num('Layout zones off A') || 0) + (num('Layout zones off B') || 0) * 16384;
// Meme calcul que build_sequence_() dans le boitier : [cote, debut, fin] en cm.
function zones() {
  const w = dim('width'), h = dim('height'), z = dim('len') / ZONES, out = [];
  for (let i = 0; i < ZONES; i++) {
    const a = dim('start') + i * z, b = a + z, mid = (a + b) / 2;
    if (mid >= 2 * h + w) break;
    if (mid < 0) { out.push(null); continue; }
    let [s, lo, hi, max] = mid < h ? ['L', h - b, h - a, h] : mid < h + w ? ['T', a - h, b - h, w] : ['R', a - h - w, b - h - w, h];
    if (right()) s === 'T' ? [lo, hi] = [w - hi, w - lo] : s = s === 'L' ? 'R' : 'L';
    out.push([s, Math.max(lo, 0), Math.min(hi, max)]);
  }
  return out;
}
function on(patch, q) { Object.assign(S[L] ||= {}, {state: 'ON'}, patch); light(q); draw(); }
const tint = h => on({effect: 'None', color: rgb(h)}, {effect: 'None', ...rgb(h)});

function draw() {
  const l = li(), isOn = l.state === 'ON', m = mode(), ready = live && !!S[L];
  const sig = S['binary_sensor/HDMI signal']?.state === 'ON';
  const hdr = live && isOn && m === 'hdmi' && sig && S['binary_sensor/HDR picture']?.state === 'ON';
  $('#hdrb').hidden = !hdr || view !== 'ctl';
  $('#st').textContent = !live ? 'Boîtier injoignable' : failed ? 'Commande non reçue, réessaie' : !isOn ? 'Éteintes' :
    m === 'hdmi' ? (sig ? 'Suivent l’écran' + (hdr && hdrMode() === 'Auto' ? ' · HDR détecté' : '') : 'Pas d’image HDMI') : m === 'color' ? 'Couleur fixe' : l.effect === TEST ? 'Test de placement' : l.effect === 'Standby' ? 'Veilleuse' : (FX.find(f => f[0] === l.effect) || [, l.effect])[1];
  all('button,input,select').forEach(e => e.disabled = !ready && !e.closest('#nav,#side,.grab') && !e.dataset.sheet);
  $('#pw').setAttribute('aria-pressed', isOn);
  const press = (sel, f) => all(sel).forEach(b => b.setAttribute('aria-pressed', !!f(b)));
  press('#mode button', b => isOn && b.dataset.m === m);
  press('#tints button', b => m === 'color' && b.dataset.h === hex(l.color));
  press('#fx button', b => b.dataset.e === l.effect);
  $('#color').hidden = !isOn || m !== 'color';
  $('#fx').hidden = !isOn || m !== 'fx';
  $('#hint').hidden = !isOn || m !== 'hdmi';
  $('#hint').textContent = `Les LED reprennent les couleurs du bord de l’image.${sig && S['binary_sensor/HDR picture'] ? ` Rendu ${S['binary_sensor/HDR picture'].state === 'ON' ? 'HDR' : 'SDR'} utilisé.` : ''}`;
  if (document.activeElement !== $('#pick')) $('#pick').value = hex(l.color);
  const b = m === 'hdmi' ? num('Ambilight brightness') : Math.round((l.brightness ?? 255) / 2.55);
  if (!drag.has('br')) $('#br').value = b;
  $('#bar').classList.toggle('off', !ready || !isOn);
  $('#br').disabled = !ready || !isOn;
  $('#off').hidden = live;
  $('#stage').style.opacity = live ? '' : .4;
  if ($('#msg button')) $('#msg button').textContent = sig ? 'Couper l’image' : 'Remettre l’image';
  if (!drag.has('br')) fill(b || 0);
  TUNE.forEach(([n], i) => {
    const e = $(`[data-t="${i}"]`), v = num(n);
    if (!drag.has('t' + i)) e.value = v;
    $('#t' + i).textContent = isNaN(v) ? '' : i === 4 ? v + ' ms' : i === 5 ? 'environ ' + Math.round(dim('width') * v / 16) + ' cm' : Math.round(v * 100) + ' %';
  });
  odd(isOn, m, sig);
  diag();
  $('#wnow').textContent = `Chaque appui corrige un peu. En ce moment : rouge ${Math.round(num(WB + 'R') * 100)} %, vert ${Math.round(num(WB + 'G') * 100)} %, bleu ${Math.round(num(WB + 'B') * 100)} %.`.replaceAll('NaN', '–');
  const z = zones(), off = offMask(), lit = z.filter((s, i) => s && !(off >> i & 1)).length;
  for (const [k, [, , , min, max]] of Object.entries(DIMS)) {
    $('#d-' + k).textContent = dim(k) + ' cm';
    $(`[data-k=${k}][data-d="-1"]`).disabled = !ready || dim(k) <= min;
    $(`[data-k=${k}][data-d="1"]`).disabled = !ready || dim(k) >= max;
  }
  $('#inch').textContent = inch() + ' po';
  $('#zs').textContent = `${lit} blocs allumés, ${ZONES - lit} éteints.`;
  all('#sleep button').forEach(b => { b.disabled = !ready || !isOn; });
  $('#allon').disabled = !ready || !off;
  press('#cab button', c => (c.dataset.c === '1') === right());
  extra(z, off, isOn, m, l);
  tv(z, off, isOn, m, l);
  paint();
}
// L'image recue ne va pas avec le mode choisi a la main : cable, prise ou reglage de la console.
// Attend 30 s, car le boitier met un moment a reconnaitre une nouvelle image.
let oddAt = 0, oddT, oddNo = '';
function odd(isOn, m, sig) {
  const want = hdrMode(), looks = /auto (HDR|SDR)$/.exec(S['text_sensor/Picture stats']?.state || '')?.[1];
  const bad = live && isOn && m === 'hdmi' && sig && looks && want !== 'Auto' && looks !== want;
  if (!bad) { oddAt = 0; oddNo = ''; } else if (!oddAt) { oddAt = Date.now(); clearTimeout(oddT); oddT = setTimeout(draw, 30100); }
  const show = bad && Date.now() - oddAt >= 30000 && oddNo !== looks;
  $('#warn').hidden = !show || view !== 'ctl';
  if (!show) return;
  $('#warn span').textContent = `L’image semble être en ${looks}, mais l’appli est réglée sur ${want}. Les couleurs peuvent être fausses.` + (want === 'HDR' ? ' Si tu veux du HDR, vérifie le câble HDMI et le réglage de la console.' : '');
  $('#warnfix').textContent = 'Passer en ' + looks;
  $('#warnfix').onclick = () => setHdr(looks);
  $('#warnno').onclick = () => { oddNo = looks; draw(); };
}
const VERSION = '2.1.1';
// Etat du boitier en mots simples, avec quoi faire quand quelque chose ne va pas.
function diag() {
  const v = id => S['sensor/' + id]?.value, wifi = v('WiFi signal'), mem = v('Free memory'), fps = v('Input FPS'), cuts = v('Picture cuts'), sig = S['binary_sensor/HDMI signal']?.state === 'ON';
  const up = boot ? (Date.now() - boot) / 60000 : NaN, has = x => typeof x === 'number' && isFinite(x);
  const rows = [['Boîtier', live ? 'Répond' : 'Injoignable'], ['Wi-Fi', !has(wifi) ? '–' : (wifi > -60 ? 'Très bon' : wifi > -72 ? 'Bon' : 'Faible') + ` (${wifi} dBm)`],
    ['Image HDMI', sig ? 'Reçue' : 'Aucune'], ['Images par seconde', sig && has(fps) ? String(fps).replace('.', ',') : '–'], ['Rendu', $('#hdrnow').textContent],
    ['Coupures d’image', has(cuts) ? String(cuts) : '–'], ['Mémoire libre', has(mem) ? Math.round(mem) + ' Ko' : '–'], ['Allumé depuis', !has(up) ? '–' : up < 60 ? Math.floor(up) + ' min' : up < 2880 ? Math.floor(up / 60) + ' h' : Math.floor(up / 1440) + ' jours'], ['Version', VERSION]];
  setHTML('#dg', rows.map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join(''));
  $('#dgh').textContent = !live ? 'Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison.' : has(wifi) && wifi <= -72 ? 'Le Wi-Fi est faible : rapproche la box, ou le boîtier.' : !sig ? 'Allume la console et vérifie que son câble HDMI passe par le boîtier.' : cuts >= 5 && cuts / Math.max(up / 60, 1) >= 3 ? 'L’image coupe souvent : essaie un autre câble HDMI, court et marqué « Ultra High Speed ».' : 'Tout va bien.';
}
const inch = () => Math.round(Math.hypot(dim('width'), dim('height')) / 2.54);

const BORN = Date.now();
let boot = 0;  // Heure du dernier demarrage du boitier.
let drawn = '', view = 'ctl', back = false, block = 0;
const MARKS = 29, END = 30, KC = {L: '#2f6bff', T: '#34c759', R: '#ff3b30'};
// Milieu du haut : deux blocs quand il tombe pres d'une jonction (comme dans le boitier).
function middle() {
  const p = (dim('height') + dim('width') / 2 - dim('start')) * ZONES / dim('len'), j = Math.floor(p + .5);
  return Math.abs(p - j) < .25 ? [j - 1, j] : [Math.floor(p)];
}
function markCol(z, i) {
  if (!z[i]) return '';
  if (middle().includes(i)) return KC.T;
  const s = z[i][0], other = q => q && q[0] !== s;
  if (other(z[i - 1]) || other(z[i + 1])) return '#ffffff';
  return i === z.findIndex(Boolean) || i === z.length - 1 ? KC[s] : '';
}
const testCol = (z, i) => {
  if (num('Test block') === MARKS) return markCol(z, i) || '#3a3e47';
  if (num('Test block') > 0) return i + 1 === num('Test block') ? '#ffffff' : '#3a3e47';
  const side = z[i][0], other = q => q && q[0] !== side;
  return other(z[i - 1]) || other(z[i + 1]) ? '#ffffff' : {L: '#2f6bff', T: '#34c759', R: '#ff3b30'}[side];
};
const hue = () => `hsl(${num('Standby hue') || 0} 85% 58%)`;
const cm = v => Math.round(v) + ' cm';
// En vue de dos, le dessin est inverse mais les textes parlent toujours de la face.
const FRONT = () => back ? ' (TV vue de face)' : '';
function place(seg) {
  if (!seg) return 'Avant le coin du bas : reste éteint.';
  const [s, lo, hi] = seg;
  return s === 'T' ? `En haut, de ${Math.round(lo)} à ${cm(hi)} du coin gauche${FRONT()}.`
    : `Côté ${s === 'L' ? 'gauche' : 'droit'}, de ${Math.round(dim('height') - hi)} à ${cm(dim('height') - lo)} au-dessus du coin du bas${FRONT()}.`;
}
function setHTML(sel, h) { const e = $(sel); if (e.src_ !== h) e.innerHTML = e.src_ = h; }
const esc = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
function extra(z, off, isOn, m, l) {
  const press = (sel, f) => all(sel).forEach(b => b.setAttribute('aria-pressed', !!f(b)));
  press('#nav button', b => b.dataset.v === view);
  press('#side button', b => (b.dataset.b === '1') === back);
  $('#sidehint').textContent = back ? 'Ce que tu vois quand tu colles, derrière la TV. La gauche et la droite sont inversées.' : 'Ce que tu vois depuis le canapé.';
  for (const v of ['ctl', 'place', 'set']) $('#v-' + v).hidden = v !== view;
  $('#stage').style.display = view === 'set' ? 'none' : '';
  $('#tv').classList.toggle('ed', view === 'place');
  const mine = store.get();
  setHTML('#moods', [...MOODS, ...mine].map((o, i) => `<button data-o=${i}><span class=dot style="--c:${esc(o.dot || (/^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '#7d7aff'))}">${ic(I[o.icon] || I.star)}</span>${esc(o.name)}</button>`).join('') +
    `<button data-sheet=moods><span class=dot>${ic(I.plus)}</span>Ajouter</button>`);
  setHTML('#mlist', mine.map((o, i) => `<div class=mood><input class=txt data-n=${i} maxlength=20 value="${esc(o.name)}" aria-label="Renommer ${esc(o.name)}"><div class=row><button class=link data-u=${i} aria-label="Mettre à jour ${esc(o.name)}">Mettre à jour</button><button class=del data-x=${i} aria-label="Supprimer ${esc(o.name)}">Supprimer</button></div></div>`).join(''));
  $('#mlist').hidden = !mine.length;
  const can = isOn && live && l.effect !== TEST;
  $('#savemood').disabled = !can || mine.length >= MAX_MOODS;
  all('[data-u]').forEach(b => { b.disabled = !can; });
  $('#mhint').textContent = !isOn ? 'Allume d’abord les LED comme tu veux les retrouver.' : mine.length >= MAX_MOODS ? `${MAX_MOODS} ambiances au maximum : supprimes-en une.` : 'Touche un nom pour le changer. « Mettre à jour » remplace l’ambiance par les réglages actuels.';
  const t = num('Sleep timer') || 0;
  $('#slp').textContent = t ? `Encore ${t} min` : '';
  press('#sleep button', b => +b.dataset.s === t);
  press('#hdrm button', b => b.dataset.r === hdrMode());
  $('#hdrnow').textContent = {ON: 'HDR', OFF: 'SDR'}[S['binary_sensor/HDR picture']?.state] || '–';
  $('#hdrh').textContent = (hdrMode() === 'Auto' ? 'Le boîtier devine d’après l’image et attend quelques secondes avant de changer. S’il se trompe, choisis HDR ou SDR.' : 'Ce choix reste, même après un redémarrage.') + ' Baisse le blanc de référence si les LED sont trop sombres en HDR.';
  if (!drag.has('hw')) $('#hw').value = num(HW) || 203;
  if (!drag.has('hs')) $('#hs').value = num(HS) || 1.1;
  $('#hso').textContent = Math.round($('#hs').value * 100) + ' %';
  if (!drag.has('hc')) $('#hc').value = num(HC) || 1.2;
  $('#hco').textContent = Math.round($('#hc').value * 100) + ' %';
  $('#hwo').textContent = $('#hw').value + ' nits';
  const a = num('Auto off delay'), lv = num('Standby level') || 0, act = !a ? 'no' : lv ? 'dim' : 'off';
  press('#idle button', b => b.dataset.q === act);
  $('#autorow').style.display = act === 'no' ? 'none' : '';
  $('#dim').style.display = act === 'dim' ? 'grid' : 'none';
  $('#idleh').textContent = {no: 'Les LED restent allumées sur la dernière couleur fixe.', off: 'Les LED s’éteignent, puis se rallument quand l’image revient.',
    dim: 'Une lumière douce reste allumée, puis le suivi reprend quand l’image revient.'}[act] + ' Marche pendant le suivi de l’écran. Un écran tout noir compte comme éteint.';
  if (!drag.has('dl')) $('#dl').value = lv || 8;
  if (!drag.has('dh')) $('#dh').value = num('Standby hue');
  $('#dlo').textContent = $('#dl').value + ' %';
  $('#dhk').style.background = hue();
  if (a && document.activeElement !== $('#auto')) {
    if (![...$('#auto').options].some(q => +q.value === a)) $('#auto').add(new Option(a + ' min', a));
    $('#auto').value = a;
  }
  // Tableau des blocs, dans l'ordre du ruban.
  const parts = [];
  for (let i = 0; i < ZONES; i++) {
    const k = i < z.length ? z[i] ? z[i][0] : '-' : 'X', p = parts.at(-1);
    p && p.k === k ? p.b = i + 1 : parts.push({k, a: i + 1, b: i + 1});
  }
  const up = right() ? 'R' : 'L';
  const txt = {'-': 'Avant le coin du bas, éteints', X: 'Surplus, rangé derrière, éteint', T: right() ? 'En haut, de droite à gauche' : 'En haut, de gauche à droite',
    L: `Côté gauche, ${up === 'L' ? 'de bas en haut' : 'de haut en bas'}`, R: `Côté droit, ${up === 'R' ? 'de bas en haut' : 'de haut en bas'}`};
  const kc = {L: '#2f6bff', T: '#34c759', R: '#ff3b30'}, step = dim('len') / ZONES;
  setHTML('#map', parts.map(p => `<tr><th><span class=key style="background:${kc[p.k] || '#3a3e47'}"></span>${p.a === p.b ? p.a : p.a + ' à ' + p.b}</th><td>${txt[p.k]}</td><td>${cm((p.b - p.a + 1) * step)}</td></tr>`).join('') +
    '<caption class=mut style="caption-side:bottom;text-align:left;padding-top:8px">Gauche et droite : TV vue de face. Le bloc 1 est celui du câble.</caption>');
  const w = dim('width'), h = dim('height'), st = dim('start'), c1 = h - st, c2 = c1 + w, end = c2 + h, rest = dim('len') - end;
  $('#short').hidden = rest >= -step / 2;
  $('#short').textContent = `Ruban trop court : il manque environ ${cm(-rest)}. Le bas du côté ${right() ? 'gauche' : 'droit'} restera sans lumière.`;
  const first = right() ? 'droit' : 'gauche', second = right() ? 'gauche' : 'droit';
  setHTML('#steps', [
    ['Prépare la TV', 'Éteins et débranche la TV et le boîtier. Laisse refroidir, puis essuie le dos avec un chiffon sec.'],
    ['Mesure le trajet', 'Le ruban passe à 2 ou 3 cm du bord, pour qu’on voie la lumière mais pas les LED. Mesure ce trajet : largeur en haut et hauteur d’un côté. Mets ces deux valeurs dans « Taille du ruban ».'],
    ['Fais deux marques sur le ruban', `Mesure depuis la première LED, côté câble, et mets un bout de scotch à <b class=n>${cm(c1)}</b> puis à <b class=n>${cm(c2)}</b>. Ce sont les deux coins du haut. Le trajet finit à ${cm(end)}.`],
    ['Place-le sans coller', `Commence en bas du côté ${first} (TV vue de face)${st > 0 ? `, ${cm(st)} au-dessus du coin` : st < 0 ? `, ${cm(-st)} sous le coin` : ''}. Monte, passe en haut, redescends du côté ${second}. Rien en bas. Tiens-le avec un peu de scotch, la première marque dans le premier coin et la deuxième dans l’autre.`],
    ['Tourne doucement dans les coins', 'Fais un petit arrondi, sans plier net ni tirer. Ne fais plus de grosse boucle : elle décalerait tous les blocs suivants.'],
    ['Range le surplus', rest > 0 ? `Il reste environ ${cm(rest)}. Pose-le à plat au milieu du dos, en grand arrondi, loin des grilles d’aération de la TV et des consoles.` : 'Avec cette taille, il n’y a pas de surplus : le ruban est même trop court ou juste. Vérifie tes mesures.'],
    ['Aligne avec les repères', 'Rebranche et appuie sur « Montrer les repères » dans Placement. Mets le vert au centre du haut de la TV, les blancs dans les deux coins, le bleu en bas à gauche et le rouge en bas à droite.'],
    ['Lance le test', 'Appuie sur « Lancer le test ». De face, tu dois voir bleu à gauche, vert en haut, rouge à droite, et du blanc dans les deux coins du haut.'],
    ['Corrige', 'Bleu et rouge inversés : change le côté du câble. Blanc avant ou après le coin : fais glisser le ruban, ou change « Départ » de quelques centimètres. Un bloc gêne : touche-le sur le dessin pour l’éteindre.'],
    ['Colle', 'Quand le test est bon, retire le scotch par petits bouts et colle au fur et à mesure, sans étirer. Appuie bien quelques secondes à chaque endroit.'],
    ['Règle la lumière', 'Laisse si possible 10 à 20 cm entre la TV et le mur. Un mur blanc et mat rend le mieux. Corrige le blanc dans « Réglages », puis choisis l’ambiance Jeu ou Film. Couleurs fausses en HDR : choisis le « Mode HDR » dans Réglages.'],
  ].map(([a, b]) => `<li><b>${a}</b><span class=mut>${b.replaceAll(' class=n', ' style="color:var(--tx)"')}</span></li>`).join('').replaceAll(/<b style="color:var\(--tx\)">(.*?)<\/b>/g, '<strong style="color:var(--tx)">$1</strong>'));
  const run = isOn && l.effect === TEST, marks = run && num('Test block') === MARKS, testing = run && !marks, one = marks ? 0 : num('Test block') || 0;
  $('#marks').classList.toggle('on', marks);
  $('#marks').textContent = marks ? 'Éteindre les repères' : 'Montrer les repères';
  if (testing && one) block = one;
  $('#test').classList.toggle('on', testing);
  $('#test').textContent = testing ? 'Arrêter le test' : 'Lancer le test';
  const mid = middle().map(i => i + 1);
  $('#testhint').textContent = marks ? `Vert : le milieu du haut (${mid.length > 1 ? `entre les blocs ${mid[0]} et ${mid[1]}` : 'bloc ' + mid[0]}), à mettre au centre de la TV. Blanc : les deux coins du haut. Bleu : le bas à gauche. Rouge : le bas à droite${FRONT()}. Depuis le début du ruban : ${[c1, c1 + w / 2, c2].map(v => String(Math.round(v * 2) / 2).replace('.', ',')).join(', ')} cm pour le premier coin, le milieu et le deuxième coin.` : testing && one ? 'Seul ce bloc est allumé, en blanc.' : `Bleu à gauche, vert en haut, rouge à droite, blanc dans les coins du haut${FRONT()}.`;
  $('#blk').textContent = testing && one ? one : '–';
  $('#where').textContent = testing && one ? (one > z.length ? 'Surplus : reste éteint, rangé derrière la TV.' : place(z[one - 1])) : 'Appuie sur + pour suivre les blocs un par un et voir où chacun doit aller.';
}
function tv(z, off, isOn, m, l) {
  const w = dim('width'), h = dim('height'), k = Math.min(230 / w, 130 / h), W = w * k, H = h * k, X = (320 - W) / 2, Y = 42 + (130 - H) / 2;
  const col = i => !isOn || off >> i & 1 ? '#3a3e47' : l.effect === TEST ? testCol(z, i) : l.effect === 'Standby' ? hue() : m === 'color' ? hex(l.color) : `hsl(${205 + i * 190 / Math.max(1, z.length - 1)} 85% 62%)`;
  // Le ruban est dessine d'un seul trait, en px depuis le bas du cote cable, coins arrondis.
  const flip = right() !== back, total = 2 * H + W, R = 12;
  const flat = d => d < H ? [0, H - d] : d < H + W ? [d - H, 0] : [W, d - H - W];
  const at = d => {
    let p = flat(d);
    for (const c of [H, H + W]) if (Math.abs(d - c) < R) {
      const u = (d - c + R) / (2 * R), a = flat(c - R), q = flat(c), b = flat(c + R);
      p = [0, 1].map(n => (1 - u) ** 2 * a[n] + 2 * u * (1 - u) * q[n] + u * u * b[n]);
    }
    return [X + (flip ? W - p[0] : p[0]), Y + p[1]];
  };
  // Un bout qui manque de moins d'un bloc est rattrape : les deux cotes finissent a la meme hauteur.
  const z1 = dim('len') / ZONES * k, from = i => dim('start') * k + i * z1;
  const s0 = Math.max(0, from(Math.max(0, z.findIndex(Boolean)))), e0 = Math.min(total, from(z.length));
  const s1 = s0 < z1 ? 0 : s0, e1 = total - e0 < z1 ? total : e0;
  const pos = d => s1 + (Math.min(e0, Math.max(s0, d)) - s0) / (e0 - s0) * (e1 - s1);
  const lines = [], hits = [], nums = [];
  z.forEach((seg, i) => {
    if (!seg) return;
    const o = off >> i & 1, a = pos(from(i)), b = pos(from(i + 1)), gap = Math.min(4, (b - a) / 4);
    const pts = [];
    for (let d = a + gap; d < b - gap; d += 2) pts.push(d);
    const d = 'M' + [...pts, b - gap].map(q => at(q).map(n => n.toFixed(1)).join(' ')).join('L');
    lines.push(`<path d="${d}" stroke="${col(i)}"${o ? ' stroke-dasharray="1 7"' : ''}/>`);
    hits.push(`<path data-i="${i}" role="button" aria-label="Bloc ${i + 1}, ${o ? 'éteint' : 'allumé'}" d="${d}" stroke="#fff" stroke-opacity="0" stroke-width="34"/>`);
    const m = (a + b) / 2, [mx, my] = at(m), top = m > H && m < H + W;
    if (view === 'place') nums.push(`<text x="${top ? mx : mx + (mx < 160 ? -14 : 14)}" y="${top ? Y - 10 : my + 4}" fill="#fff" font-size="11" text-anchor="middle">${i + 1}</text>`);
  });
  // Halo sur le mur : les memes blocs, tres flous, derriere la TV.
  const lum = !isOn ? 0 : Math.min(1, .25 + .75 * ((m === 'hdmi' ? num(BL) : (l.brightness ?? 255) / 2.55) || 0) / 100);
  const pic = isOn && m === 'hdmi' && S['binary_sensor/HDMI signal']?.state === 'ON';
  const html = `<defs><filter id="glow" x="-60" y="-60" width="440" height="332" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="17"/></filter><linearGradient id="pic"><stop stop-color="#2d7fc4"/><stop offset=".5" stop-color="#8a3fc0"/><stop offset="1" stop-color="#d6603f"/></linearGradient></defs>
<g filter="url(#glow)" stroke-width="30" opacity="${lum}">${lines.join('')}</g>
<g stroke-width="5" stroke-linecap="round" opacity="${isOn ? 1 : .7}">${lines.join('')}</g>
<rect x="${X + 11}" y="${Y + 11}" width="${Math.max(0, W - 22)}" height="${Math.max(0, H - 11)}" rx="7" fill="#050506" stroke="#3a3a3f"/>
<rect x="${X + 14}" y="${Y + 14}" width="${Math.max(0, W - 28)}" height="${Math.max(0, H - 17)}" rx="4.5" fill="url(#pic)" opacity="${pic ? .55 : 0}"/>
<text x="160" y="${Y + H / 2 + 6}" fill="#fff" fill-opacity=".75" font-size="12" text-anchor="middle">${view === 'place' ? (back ? 'Dos de la TV' : 'Écran') : ''}</text>
<text x="${flip ? X + W : X}" y="${Y + H + 19}" fill="#fff" fill-opacity=".7" font-size="11" text-anchor="middle">${view === 'place' ? 'câble' : ''}</text>${nums.join('')}${hits.join('')}`;
  if (html !== drawn) morph($('#tv'), drawn = html);
}
// Garde les memes elements quand la forme ne change pas : les couleurs peuvent fondre.
function morph(el, html) {
  const next = el.cloneNode(false);
  next.innerHTML = html;
  const a = [...el.querySelectorAll('*')], b = [...next.querySelectorAll('*')];
  if (a.length !== b.length || a.some((n, i) => n.tagName !== b[i].tagName)) { el.replaceChildren(...next.childNodes); return; }
  a.forEach((n, i) => {
    for (const t of [...n.attributes]) if (!b[i].hasAttribute(t.name)) n.removeAttribute(t.name);
    for (const t of b[i].attributes) if (n.getAttribute(t.name) !== t.value) n.setAttribute(t.name, t.value);
    if (n.tagName === 'text' && n.textContent !== b[i].textContent) n.textContent = b[i].textContent;
  });
}

// Ressort : repart toujours de la position et de la vitesse actuelles. ratio 1 = sans rebond.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function spring(set, x = 0) {
  let v = 0, to = x, w = 0, ratio = 1, raf = 0, last = 0, end;
  const tick = now => {
    const dt = Math.min(.032, (now - last) / 1000) / 4;
    last = now;
    for (let i = 0; i < 4; i++) { v += (-w * w * (x - to) - 2 * ratio * w * v) * dt; x += v * dt; }
    if (Math.abs(x - to) < .3 && Math.abs(v) < 8) { x = to; v = 0; raf = 0; set(x); end?.(); return; }
    set(x);
    raf = requestAnimationFrame(tick);
  };
  return {
    get x() { return x; },
    jump(p) { cancelAnimationFrame(raf); raf = 0; x = to = p; v = 0; set(p); },
    go(p, o = {}) {
      to = p; end = o.done; ratio = o.ratio ?? 1; w = 2 * Math.PI / (o.response ?? .35);
      if (o.v !== undefined) v = o.v;
      if (calm.matches) { this.jump(p); end?.(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }};
}
const rubber = (over, size) => over * size * .55 / (size + .55 * Math.abs(over));

// Remplissage des curseurs et pastille glissante des selecteurs.
function paint() {
  all('input[type=range]').forEach(e => e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100));
  all('.seg').forEach(g => {
    const b = g.querySelector('[aria-pressed=true]'), t = g.querySelector('.th');
    if (!b || !b.offsetWidth) { t.style.opacity = b ? 1 : 0; g.ready_ = false; return; }
    t.style.opacity = 1;
    t.sx_ ||= spring(x => { t.style.transform = `translateX(${x}px)`; });
    t.style.width = b.offsetWidth + 'px';
    if (g.ready_) t.sx_.go(b.offsetLeft, {response: .3}); else t.sx_.jump(b.offsetLeft);
    g.ready_ = true;
  });
}
addEventListener('resize', () => { all('.seg').forEach(g => { g.ready_ = false; }); paint(); });
document.addEventListener('input', e => { if (e.target.type === 'range') paint(); });
document.addEventListener('touchstart', () => {}, {passive: true}); // active :active sur iPhone

function fill(p) {
  $('#bar').style.setProperty('--p', p);
  all('.bv').forEach(e => { e.textContent = Math.round(p) + ' %'; });
}
// Barre de luminosite : suit le doigt depuis l'endroit touche, resiste aux extremites.
{
  const bar = $('#bar'), br = $('#br');
  let g = null;
  const stretch = spring(x => { bar.style.transform = x ? `scaleX(${1 + Math.abs(x) / bar.offsetWidth})` : ''; });
  const set = (p, type) => { br.value = p; br.dispatchEvent(new Event(type, {bubbles: true})); };
  bar.addEventListener('pointerdown', e => {
    if (e.button || bar.classList.contains('off')) return;
    bar.setPointerCapture(e.pointerId);
    g = {x: e.clientX, from: +br.value, moved: false, w: bar.offsetWidth, left: bar.getBoundingClientRect().left};
  });
  bar.addEventListener('pointermove', e => {
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 4) return;
    g.moved = true;
    const raw = g.from + dx / g.w * 100, p = Math.min(100, Math.max(1, raw)), old = br.value;
    drag.add('br');
    br.value = p;
    if (br.value !== old) set(p, 'input');
    fill(p);
    bar.style.transformOrigin = raw > 100 ? 'left' : 'right';
    stretch.jump(raw === p ? 0 : rubber((raw - p) / 100 * g.w, g.w) * .25);
  });
  const up = e => {
    if (!g) return;
    if (!g.moved && e.type === 'pointerup') br.value = Math.max(1, (e.clientX - g.left) / g.w * 100);
    if (g.moved || e.type === 'pointerup') { set(br.value, 'change'); fill(+br.value); }
    g = null;
    stretch.go(0, {response: .3});
  };
  bar.addEventListener('pointerup', up);
  bar.addEventListener('pointercancel', up);
}

// Panneaux : montent du bas, se ferment en tirant, et peuvent etre rattrapes en plein mouvement.
let cur = null, opener = null;
const sheets = {};
function panel(id) {
  if (sheets[id]) return sheets[id];
  const el = $('#s-' + id), y = spring(v => {
    el.style.transform = `translate(-50%,${v}px)`;
    $('#scrim').style.opacity = Math.max(0, Math.min(1, 1 - v / (el.offsetHeight || 1)));
  });
  const o = sheets[id] = {el, y}, grab = el.querySelector('.grab');
  let g = null;
  grab.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    grab.setPointerCapture(e.pointerId);
    g = {at: e.clientY - y.x, h: [[e.timeStamp, e.clientY]]};
    y.jump(y.x);
  });
  grab.addEventListener('pointermove', e => {
    if (!g) return;
    g.h = [...g.h.filter(q => e.timeStamp - q[0] < 90), [e.timeStamp, e.clientY]];
    const v = e.clientY - g.at;
    y.jump(v < 0 ? rubber(v, el.offsetHeight) : v);
  });
  const up = e => {
    if (!g) return;
    const [t0, y0] = g.h[0], dt = e.timeStamp - t0, v = dt > 8 ? (e.clientY - y0) / dt * 1000 : 0;
    g = null;
    // Ou le geste irait s'il continuait sur sa lancee.
    if (y.x + v / 1000 * .998 / .002 > el.offsetHeight / 2) closeSheet(v); else y.go(0, {v, ratio: .85, response: .32});
  };
  grab.addEventListener('pointerup', up);
  grab.addEventListener('pointercancel', up);
  return o;
}
function openSheet(id, from) {
  const o = panel(id), fresh = o.el.hidden;
  cur = id; opener = from;
  o.el.hidden = $('#scrim').hidden = false;
  if (fresh) o.y.jump(o.el.offsetHeight);
  $('main').inert = $('#nav').inert = true;
  document.body.style.overflow = 'hidden';
  paint();
  o.y.go(0, {response: .36});
  o.el.focus({preventScroll: true});
}
function closeSheet(v) {
  if (!cur) return;
  const id = cur, o = sheets[id];
  cur = null;
  $('main').inert = $('#nav').inert = false;
  document.body.style.overflow = '';
  opener?.isConnected && opener.focus({preventScroll: true});
  o.y.go(o.el.offsetHeight + 24, {v, response: .32, done: () => { if (cur !== id) o.el.hidden = true; if (!cur) $('#scrim').hidden = true; }});
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-sheet],.x');
  if (b) b.dataset.sheet ? openSheet(b.dataset.sheet, b) : closeSheet();
});
$('#scrim').onclick = () => closeSheet();
document.addEventListener('keydown', e => {
  if (!cur) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key !== 'Tab') return;
  const f = [...sheets[cur].el.querySelectorAll('button,input,select')].filter(q => !q.disabled && q.offsetWidth), i = f.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0).focus(); }
});

function slider(el, id, fn) {
  let t;
  el.addEventListener('input', () => { clearTimeout(t); drag.add(id); fn(el.value); });
  el.addEventListener('change', () => { clearTimeout(t); drag.add(id); fn(el.value); t = setTimeout(() => { drag.delete(id); draw(); }, 600); });
}
$('#pw').onclick = () => { const o = li().state === 'ON'; (S[L] ||= {}).state = o ? 'OFF' : 'ON'; post(L, o ? 'turn_off' : 'turn_on'); draw(); };
let lastFx = 'Rainbow';
$('#mode').onclick = e => {
  const m = e.target.dataset.m;
  if (!m) return;
  const fx = m === 'hdmi' ? 'Ambilight' : m === 'color' ? 'None' : lastFx;
  on({effect: fx}, {effect: fx});
};
$('#fx').onclick = e => { const f = e.target.dataset.e; if (f) { lastFx = f; on({effect: f}, {effect: f}); } };
$('#tints').onclick = e => { if (e.target.dataset.h) tint(e.target.dataset.h); };
$('#pick').oninput = e => tint(e.target.value);
slider($('#br'), 'br', v => {
  if (mode() === 'hdmi') setNum('Ambilight brightness', +v);
  else { const b = Math.round(v * 2.55); on({brightness: b}, {brightness: b}); }
});
TUNE.forEach(([n], i) => slider($(`[data-t="${i}"]`), 't' + i, v => setNum(n, +v)));
$('#rst').onclick = () => TUNE.forEach(([n, , v]) => setNum(n, v));
$('#undo').onclick = () => {
  const p = past;
  past = null;
  quiet = true;
  p?.m.forEach(back => back());
  quiet = false;
  $('#undo').hidden = true;
  draw();
};
// Un appui = un pas ; appui long = defilement.
function hold(b, step) {
  let t, rep = false;
  const stop = () => clearTimeout(t);
  const again = () => { rep = true; if (b.disabled) return; step(); t = setTimeout(again, 90); };
  b.addEventListener('pointerdown', () => { rep = false; stop(); t = setTimeout(again, 450); });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('click', () => { if (!rep) step(); rep = false; });
}
const setDim = (k, v) => { const [n, , , min, max] = DIMS[k]; setNum(n, Math.min(max, Math.max(min, Math.round(v)))); };
all('[data-k]').forEach(b => hold(b, () => setDim(b.dataset.k, dim(b.dataset.k) + +b.dataset.d)));
all('[data-in]').forEach(b => hold(b, () => {
  const d = Math.min(65, Math.max(15, inch() + +b.dataset.in)) * 2.54;
  setDim('width', d * 16 / Math.hypot(16, 9)); setDim('height', d * 9 / Math.hypot(16, 9));
}));
const setOff = m => { setNum('Layout zones off A', m & 16383); setNum('Layout zones off B', m >> 14); };
$('#tv').onclick = e => { const i = e.target.dataset.i; if (i && live) setOff(offMask() ^ 1 << i); };
$('#allon').onclick = () => setOff(0);
function cable(r) {
  const old = right();
  if (old !== r) note('cable', () => cable(old));
  (S['switch/Layout cable right'] ||= {}).state = r ? 'ON' : 'OFF';
  post('switch/Layout cable right', r ? 'turn_on' : 'turn_off');
  draw();
}
$('#cab').onclick = e => { if (e.target.dataset.c) cable(e.target.dataset.c === '1'); };

$('#nav').onclick = e => { if (e.target.dataset.v) { view = e.target.dataset.v; draw(); scrollTo(0, 0); } };
$('#side').onclick = e => { if (e.target.dataset.b) { back = e.target.dataset.b === '1'; draw(); } };
$('#sleep').onclick = e => { if (e.target.dataset.s) setNum('Sleep timer', +e.target.dataset.s); };
$('#auto').onchange = e => { const v = +e.target.value; e.target.blur(); setNum('Auto off delay', v); };
let lastDelay = 5, lastDim = 8;
$('#idle').onclick = e => {
  const q = e.target.dataset.q;
  if (!q) return;
  lastDelay = num('Auto off delay') || lastDelay;
  lastDim = num('Standby level') || lastDim;
  setNum('Standby level', q === 'dim' ? lastDim : 0);
  setNum('Auto off delay', q === 'no' ? 0 : lastDelay);
};
slider($('#hw'), 'hw', v => setNum(HW, +v));
slider($('#hs'), 'hs', v => setNum(HS, +v));
slider($('#hc'), 'hc', v => setNum(HC, +v));
$('#hdrm').onclick = e => {
  const v = e.target.dataset.r;
  if (!v) return;
  setHdr(v);
};
function setHdr(v) {
  const old = hdrMode();
  if (old !== v) note('hdr', () => setHdr(old));
  (S['select/HDR mode'] ||= {}).state = v;
  post('select/HDR mode', 'set', {option: v});
  draw();
}
slider($('#dl'), 'dl', v => setNum('Standby level', +v));
slider($('#dh'), 'dh', v => setNum('Standby hue', +v));
$('#white').onclick = e => {
  const w = WHITE[e.target.dataset.w];
  if (!w || 'RGB'.split('').some(c => isNaN(num(WB + c)))) return;
  const v = 'RGB'.split('').map(c => Math.max(.5, num(WB + c) + (w[1][c] || 0))), top = Math.max(...v);
  // La couleur la plus forte reste a 100 % : sinon les LED baissent un peu a chaque appui.
  'RGB'.split('').forEach((c, i) => setNum(WB + c, Math.max(.5, Math.round(v[i] / top * 100) / 100)));
};
$('#wreset').onclick = () => TUNE.forEach(([n, , v]) => { if (n.startsWith(WB)) setNum(n, v); });

function apply(o) {
  if (li().state === 'ON' && li().effect !== TEST) { const old = snapshot('avant'); note(L, () => apply({...old, n: {}})); }
  const s = {...o.n};
  // Les ambiances enregistrees avant le mode HDR n'ont que l'intensite SDR.
  if (s[SA] && !s[HS]) s[HS] = Math.round(s[SA] * 8) / 10;
  for (const [n, v] of Object.entries(s)) setNum(n, v, true);
  const p = {effect: o.fx}, q = {effect: o.fx};
  if (o.b) p.brightness = q.brightness = o.b;
  if (o.c) { p.color = rgb(o.c); Object.assign(q, rgb(o.c)); }
  on(p, q);
}
const snapshot = name => {
  const l = li(), fx = l.effect === 'Standby' ? 'Ambilight' : !l.effect || l.effect === TEST ? 'None' : l.effect;
  return fx === 'Ambilight' ? {name, fx, n: Object.fromEntries([BL, SM, SA, HS].map(n => [n, num(n)]))} : {name, fx, b: l.brightness, c: hex(l.color)};
};
$('#moods').onclick = e => {
  const o = [...MOODS, ...store.get()][e.target.dataset.o];
  if (o) apply(o);
  draw();
};
$('#savemood').onclick = () => {
  const l = store.get(), n = $('#mname').value.trim();
  if (l.length >= MAX_MOODS) return;
  store.set([...l, snapshot(freeName(n, [...MOODS, ...l].map(o => o.name)))]);
  $('#mname').value = '';
  draw();
};
$('#mlist').onclick = e => {
  const {x, u} = e.target.dataset, l = store.get();
  if (x) { note('ambiances', () => store.set(l)); store.set(l.filter((_, k) => k !== +x)); }
  if (u) { l[u] = snapshot(l[u].name); store.set(l); e.target.textContent = 'C’est fait'; setTimeout(() => { e.target.textContent = 'Mettre à jour'; }, 1500); }
  if (x || u) draw();
};
$('#mlist').onchange = e => {
  const i = e.target.dataset.n, l = store.get();
  if (!i || !l[i]) return;
  const others = [...MOODS, ...l.filter((_, k) => k !== +i)].map(o => o.name);
  l[i].name = cut(e.target.value) ? freeName(e.target.value, others) : l[i].name;
  e.target.value = l[i].name;
  store.set(l);
  $('#mlist').src_ = '';
  draw();
};

// Test : le boitier revient a l'affichage d'avant sur la commande END, ou seul apres 15 min sans nouvelles de l'appli.
function startTest(n) {
  setNum('Test block', n);
  on({effect: TEST}, {effect: TEST});
}
function stopTest() {
  // Le boitier retient ce qui etait affiche avant et y revient tout seul.
  post(N('Test block'), 'set', {value: END});
}
const testOn = () => li().effect === TEST && li().state === 'ON', marksOn = () => testOn() && num('Test block') === MARKS;
setInterval(() => { if (testOn() && live && !document.hidden) post(N('Test block'), 'set', {value: num('Test block') || 0}); }, 120000);
addEventListener('pagehide', () => { if (testOn()) navigator.sendBeacon('/' + N('Test block').split('/').map(encodeURIComponent).join('/') + '/set?value=' + END); });
$('#test').onclick = () => testOn() && !marksOn() ? stopTest() : startTest(0);
$('#marks').onclick = () => marksOn() ? stopTest() : startTest(MARKS);
$('#prev').onclick = () => startTest(block = Math.max(1, block - 1));
$('#nextb').onclick = () => startTest(block = Math.min(ZONES, block + 1));

$('#sirisel').onchange = e => { $('#siriname').textContent = SIRI[e.target.value][0]; $('#sirimsg').textContent = ''; };
$('#siriname').textContent = SIRI[0][0];
$('#siricopy').onclick = () => {
  // navigator.clipboard est refuse en http : copie a l'ancienne.
  const t = Object.assign(document.createElement('textarea'), {value: siriUrl($('#sirisel').value), readOnly: true});
  document.body.append(t);
  t.select();
  t.setSelectionRange(0, 999);
  const ok = document.execCommand('copy');
  $('#sirimsg').textContent = ok ? 'Adresse copiée.' : t.value;
  t.remove();
};
$('#exp').onclick = () => {
  const d = {led_tv: 2, cable_right: right(), hdr: hdrMode(), n: Object.fromEntries(SAVED().map(n => [n, num(n)])), moods: store.get()};
  if (!SAVED().every(n => okNum(n, d.n[n]))) { $('#bk').textContent = 'Le boîtier n’a pas encore tout envoyé. Réessaie dans quelques secondes.'; return; }
  d.sum = backupSum(d);
  const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], {type: 'application/json'})), download: 'led-tv-reglages.json'});
  a.click();
  setTimeout(URL.revokeObjectURL, 5000, a.href);
  $('#bk').textContent = 'Fichier enregistré dans tes téléchargements.';
};
$('#imp').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  const f = e.target.files[0], say = t => { $('#bk').textContent = t; };
  if (!f) return;
  const d = f.size > 100000 ? readBackup('') : readBackup(await f.text().catch(() => ''));
  e.target.value = '';
  if (typeof d === 'string') { say(d); return; }
  say('Restauration…');
  lostCmd = false;
  for (const n of SAVED()) setNum(n, d.n[n]);
  cable(d.cable_right);
  setHdr(d.hdr);
  while (sending) await new Promise(r => setTimeout(r, 100));
  if (lostCmd) say('Coupure pendant la restauration. Recommence avec le même fichier.');
  else { store.set(d.moods); say('Réglages restaurés.'); }
  draw();
};

// Le navigateur ne se reconnecte pas toujours seul (veille du telephone, changement de reseau).
let es, retry, lost, seen = Date.now();
function connect() {
  clearTimeout(retry);
  es?.close();
  es = new EventSource('/events');
  seen = Date.now();
  retry = setTimeout(connect, 8000);
  // Une courte coupure ne doit pas griser l'appli.
  lost ||= setTimeout(() => { live = false; draw(); }, 5000);
  es.onopen = () => { clearTimeout(retry); clearTimeout(lost); lost = 0; seen = Date.now(); live = true; draw(); };
  es.onerror = () => { clearTimeout(retry); lost ||= setTimeout(() => { live = false; draw(); }, 5000); retry = setTimeout(connect, 1000); };
  es.addEventListener('ping', onPing);
  es.addEventListener('state', onState);
}
// Retour dans l'appli : tout ce qui etait en cours est mort, on repart a neuf.
function wake() {
  if (document.hidden) { es?.close(); clearTimeout(retry); clearTimeout(lost); lost = 0; return; }
  flying.forEach(a => a.abort());
  connect();
}
document.addEventListener('visibilitychange', wake);
addEventListener('pageshow', e => { if (e.persisted) wake(); });
addEventListener('online', wake);
// Le boitier parle au moins toutes les 10 s : un long silence veut dire que la connexion est morte.
setInterval(() => { if (!document.hidden && Date.now() - seen > 22000) wake(); }, 3000);
function onPing(e) {
  seen = Date.now();
  if (!e.data) return;
  try {
    const d = JSON.parse(e.data), demo = d.title === 'Simulateur';
    if (d.uptime >= 0) boot = Date.now() - d.uptime * 1000;
    // Le boitier a redemarre depuis l'ouverture de la page : il a peut-etre une appli plus recente.
    if (d.uptime < (Date.now() - BORN) / 1000 - 5) { location.reload(); return; }
    $('#msg').hidden = !demo;
    if (demo && !$('#msg button')) {
      $('#msg').innerHTML = '<span>Démo, sans vraies LED</span><button>Couper l’image</button>';
      $('#msg button').onclick = () => send('/demo/signal');
    }
  } catch {}
}
function onState(e) {
  seen = Date.now();
  const d = JSON.parse(e.data);
  // Ignore les echos d'avant notre derniere commande.
  if (Date.now() - (sent[d.id] || 0) < 400) { setTimeout(resync, 500, d.id); return; }
  S[d.id] = {...S[d.id], ...d};
  draw();
}
async function resync(id) {
  if (Date.now() - (sent[id] || 0) < 400) return;
  try {
    const r = await call('/' + id.split('/').map(encodeURIComponent).join('/'), 'GET');
    if (r.ok) { S[id] = {...S[id], ...JSON.parse(r.text)}; draw(); }
  } catch {}
}
draw();
connect();
