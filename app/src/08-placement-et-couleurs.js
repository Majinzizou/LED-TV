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
$('#tv').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.i) { e.preventDefault(); $('#tv').onclick(e); } };
$('#tv').onclick = e => { const i = e.target.dataset.i; if (!i || !live) return; if (view === 'ctl') { if (painting()) dab(+i); return; } setOff(offMask() ^ 1 << i); };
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
slider($('#pwi'), 'pwi', v => setNum(PW, +v));
slider($('#nl'), 'nl', v => setNum(NL, +v));
let lastNight = 30;
$('#prof').onclick = e => { if (e.target.dataset.f) setProfile(e.target.dataset.f); };
$('#sched').onclick = e => { if (e.target.dataset.n) setSw('Schedule', e.target.dataset.n === '1'); };
all('[data-sw]').forEach(b => { b.onclick = () => setSw(b.dataset.sw, !isSw(b.dataset.sw)); });
$('#auto1').onclick = e => { if (e.target.dataset.a) setAuto(e.target.dataset.a === '1'); };
$('#night').onclick = e => {
  const q = e.target.dataset.n;
  if (!q) return;
  lastNight = num(NL) || lastNight;
  setNum(NL, +q ? lastNight : 0);
};
for (const [id, n] of TIMES) $(id).onchange = e => { const [h, m] = e.target.value.split(':').map(Number); if (e.target.value) setNum(n, h * 60 + m); };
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
let colour = 0, before = null;
function showColour(i) {
  colour = i;
  $('#tcol').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('#patch').style.background = COLOURS[i][1];
  $('#white').innerHTML = COLOURS[i][2].map(([t], k) => `<button data-w=${k}>${t}</button>`).join('');
  setNum(TC, i + 1);
}
// Les LED passent par le suivi, avec ses corrections ; en fermant, on revient a l'affichage d'avant.
function startColours() {
  const l = li();
  before = l.state === 'ON' && l.effect === 'Ambilight' ? null : {on: l.state === 'ON', effect: l.effect || 'None'};
  if (before) on({effect: 'Ambilight'}, {effect: 'Ambilight'});
  showColour(0);
}
function endColours() {
  setNum(TC, 0);
  // Eteintes entre-temps (minuterie, Siri) : on ne les rallume pas.
  if (before && li().state === 'ON') before.on ? on({effect: before.effect}, {effect: before.effect}) : power();
  before = null;
}
$('#tcol').onclick = e => { if (e.target.dataset.c) showColour(+e.target.dataset.c); };
$('#white').onclick = e => {
  const w = COLOURS[colour][2][e.target.dataset.w];
  if (w) setNum(TC, colour + 1);  // Le boitier arrete l'essai apres 3 minutes sans appui.
  if (w && colour === 1) { setNum(GB, Math.min(2.5, Math.max(.6, Math.round(((num(GB) || 1) + w[1]) * 100) / 100))); return; }
  if (w && colour > 1) { const back = num(w[2]) || 0; back > 0 ? setNum(w[2], Math.max(0, back - 2)) : setNum(w[1], Math.min(20, (num(w[1]) || 0) + 2)); return; }
  if (!w || 'RGB'.split('').some(c => isNaN(num(WB + c)))) return;
  const v = 'RGB'.split('').map(c => Math.max(.5, num(WB + c) + (w[1][c] || 0))), top = Math.max(...v);
  // La couleur la plus forte reste a 100 % : sinon les LED baissent un peu a chaque appui.
  'RGB'.split('').forEach((c, i) => setNum(WB + c, Math.max(.5, Math.round(v[i] / top * 100) / 100)));
};
$('#lang').onchange = e => { try { localStorage.lang = e.target.value; } catch {} location.reload(); };
$('#wreset').onclick = () => TUNE.forEach(([n, , v]) => { if (n.startsWith(WB)) setNum(n, v); }) || [GB, ...MIX].forEach(n => setNum(n, n === GB ? 1 : 0));

