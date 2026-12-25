// Barre de luminosite : suit le doigt depuis l'endroit touche, resiste aux extremites.
{
  const bar = $('#bar'), br = $('#br');
  let g = null;
  const stretch = spring(x => { bar.style.transform = x ? `scaleX(${1 + Math.abs(x) / bar.offsetWidth})` : ''; });
  const set = (p, type) => { br.value = p; br.dispatchEvent(new Event(type, {bubbles: true})); };
  bar.addEventListener('pointerdown', e => {
    if (e.button || bar.classList.contains('off')) return;
    bar.setPointerCapture(e.pointerId);
    g = {x: e.clientX, y: e.clientY, from: +br.value, moved: false, w: bar.offsetWidth, left: bar.getBoundingClientRect().left};
  });
  bar.addEventListener('pointermove', e => {
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - g.y))) return;  // Vers le bas : on fait defiler, on ne regle pas.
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
    if (e.type === 'pointercancel') br.value = g.from;  // Le geste est devenu un defilement.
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
  if (id === 'white') startColours();
}
function closeSheet(v) {
  if (!cur) return;
  const id = cur, o = sheets[id];
  cur = null;
  if (id === 'white') endColours();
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
function power() { const o = li().state === 'ON'; (S[L] ||= {}).state = o ? 'OFF' : 'ON'; post(L, o ? 'turn_off' : 'turn_on'); draw(); }
$('#pw').onclick = power;
$('#mode').onclick = e => {
  const m = e.target.dataset.m;
  if (!m) return;
  const fx = m === 'hdmi' ? 'Ambilight' : m === 'color' ? lastCol : lastFx;
  const p = {effect: fx, ...(m === mode() ? {} : lift())};
  on(p, p);
};
$('#fx').onclick = e => { const f = e.target.dataset.e; if (f) { lastFx = f; const p = {effect: f, ...lift()}; on(p, p); } };
const pickCol = h => { if (painting()) { brush = h; draw(); } else tint(h); };
$('#tints').onclick = e => { if (e.target.dataset.h) pickCol(e.target.dataset.h); };
$('#pick').oninput = e => pickCol(e.target.value);
$('#how').onclick = e => {
  const w = e.target.dataset.w;
  if (!w) return;
  if (w === 'paint' && !isPaint(S[PT]?.value)) setPaint(painted());  // La premiere fois, on part de la couleur affichee.
  const fx = w === 'paint' ? PAINT : 'None';
  on({effect: fx}, {effect: fx});
};
$('#tool').onclick = e => { if (e.target.dataset.t) { tool = e.target.dataset.t; draw(); } };
$('#pall').onclick = () => setPaint(brush.slice(1).repeat(ZONES));
$('#move').onclick = e => { if (e.target.dataset.v) setMove(+e.target.dataset.v); };
slider($('#ps'), 'ps', v => setNum(PS, +v));
$('#arts').onclick = e => { const b = e.target.closest('[data-a]'); if (b) fillArt(ART[+b.dataset.a]); };
$('#gfill').onclick = () => fillArt({k: 'grad', c: all('#grad input').map(e => e.value)});
$('#prub').onclick = () => { brush = '#000000'; draw(); };
{
  let stroke = null, was = null, last = null;
  // Un geste rapide saute des pixels : on regarde aussi le chemin entre deux points.
  const at = e => {
    const to = [e.clientX, e.clientY], from = last || to, n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 8) || 1;
    for (let k = 1; k <= n; k++) {
      const i = document.elementFromPoint(...to.map((v, j) => from[j] + (v - from[j]) * k / n))?.closest?.('#tv [data-i]')?.dataset.i;
      if (i && i !== was) dab(+(was = i));
    }
    last = to;
  };
  $('#tv').addEventListener('pointerdown', e => { if (e.button || stroke !== null || !live || view !== 'ctl' || !painting() || !e.target.closest('[data-i]')) return; stroke = e.pointerId; was = last = null; past = null; drag.add('brush'); at(e); });
  // Certains iPhone ignorent touch-action dans un dessin : sans ceci, la page defilerait sous le pinceau.
  $('#tv').addEventListener('touchstart', e => { if (e.cancelable && view === 'ctl' && painting() && e.target.closest('[data-i]')) e.preventDefault(); }, {passive: false});
  addEventListener('pointermove', e => { if (e.pointerId === stroke) at(e); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === stroke) { stroke = null; drag.delete('brush'); } });
}
slider($('#br'), 'br', v => {
  if (mode() === 'hdmi') setNum('Ambilight brightness', +v);
  else { const b = Math.round(v * 2.55); on({brightness: b}, {brightness: b}); }
});
TUNE.forEach(([n], i) => slider($(`[data-t="${i}"]`), 't' + i, v => setNum(n, +v)));
WALL.forEach(([n], i) => slider($(`[data-w-all="${i}"]`), 'w' + i, v => setNum(n, +v)));
$('#wallrst').onclick = () => WALL.forEach(([n]) => setNum(n, 100));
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
