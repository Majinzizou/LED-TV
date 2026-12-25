// Une seule requete a la fois : le boitier est petit. Seule la derniere valeur de chaque commande compte.
const drag = new Set();
let lastFx = 'Rainbow', lastCol = 'None', brush = '#0a84ff';
let live = false, tried = false, failed = false, sending = false, lostCmd = false;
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
const memo = (k, v) => { try { if (v === undefined) return localStorage[k]; localStorage[k] = v; } catch {} };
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
  if (!isNaN(old) && old !== v && (always || view !== 'ctl') && n !== 'Test block' && n !== 'Sleep timer' && n !== TC) note(n, () => setNum(n, old));
  (S[N(n)] ||= {}).value = v; post(N(n), 'set', {value: v});
  draw();
};
const light = q => { post(L, 'turn_on', q); };
const li = () => S[L] || {};
const HW = 'HDR reference white', HC = 'HDR contrast', hdrMode = () => S['select/HDR mode']?.state || 'Auto';
const mode = () => li().effect === 'Ambilight' ? 'hdmi' : !li().effect || ['None', PAINT].includes(li().effect) ? 'color' : 'fx';
const hex = c => '#' + ['r', 'g', 'b'].map(k => (c?.[k] ?? 255).toString(16).padStart(2, '0')).join('');
const rgb = h => ({r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5), 16)});
const isSw = n => S['switch/' + n]?.state === 'ON';
function setSw(n, v) {
  const o = S['switch/' + n];
  if (!o || v === isSw(n)) return;
  o.state = v ? 'ON' : 'OFF';
  post('switch/' + n, v ? 'turn_on' : 'turn_off');
  draw();
}
const AU = 'Ambilight auto settings', AUTO = 'switch/' + AU, isAuto = () => isSw(AU), setAuto = v => setSw(AU, v);
const PROFILE = 'select/Ambilight profile', profile = () => ['Film', 'Auto'].includes(S[PROFILE]?.state) ? S[PROFILE].state : 'Game';
function setProfile(v) { (S[PROFILE] ||= {}).state = v; post(PROFILE, 'set', {option: v}); draw(); }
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
let tool = 'brush';  // Pinceau, dessins ou mouvement : un seul a la fois, pour que l'ecran reste court.
// Peindre : une couleur par bloc, envoyee en entier a chaque coup de pinceau.
const painting = () => li().state === 'ON' && li().effect === PAINT;
const painted = () => isPaint(S[PT]?.value) ? S[PT].value : hex(li().color).slice(1).repeat(ZONES);
function setPaint(t) {
  const old = S[PT]?.value;
  if (t === old) return;
  if (isPaint(old)) note(PT, () => setPaint(old));
  S[PT] = {...S[PT], value: t, state: t};
  post(PT, 'set', {value: t});
  draw();
}
const moveOf = () => Math.max(0, MOVES.indexOf(S[PM]?.state));
function setMove(i) {
  const old = moveOf();
  if (i === old) return;
  note(PM, () => setMove(old));
  (S[PM] ||= {}).state = MOVES[i];
  post(PM, 'set', {option: MOVES[i]});
  draw();
}
function fillArt(a) {
  const off = offMask(), at = zones().map((s, i) => s && !(off >> i & 1) ? i : -1).filter(i => i >= 0), t = painted().match(/.{6}/g);
  if (right()) at.reverse();
  at.forEach((i, p) => { t[i] = artColour(a, p, at.length).slice(1); });
  setPaint(t.join(''));
}
const dab = i => { const t = painted(); setPaint(t.slice(0, i * 6) + brush.slice(1) + t.slice(i * 6 + 6)); };
const tint = h => on({effect: 'None', color: rgb(h)}, {effect: 'None', ...rgb(h)});

