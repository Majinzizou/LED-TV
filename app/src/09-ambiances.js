// La lumiere d'une ambiance (Nuit : 10 %) ne doit pas rester quand on passe a autre chose : on retient celle d'avant.
const lift = () => { const [b, was] = (memo('moodB') || '').split(',').map(Number), now = li().brightness; return b && was && now === b ? {brightness: was} : {}; };
function apply(o) {
  if (o.b && !quiet) { const was = lift().brightness || li().brightness || 255; memo('moodB', o.b + ',' + was); }
  if (li().state !== 'ON') note(L, () => { if (li().state === 'ON') power(); });  // Annuler doit aussi eteindre.
  else if (li().effect !== TEST) { const old = snapshot('avant'); note(L, () => apply({...old, n: old.n ? {[BL]: old.n[BL]} : {}})); }
  const s = {...o.n};
  // Les ambiances enregistrees avant le mode HDR n'ont que l'intensite SDR.
  if (s[SA] && !s[HS]) s[HS] = Math.round(s[SA] * 8) / 10;
  const p = {effect: o.fx}, q = {effect: o.fx};
  if (o.b) p.brightness = q.brightness = o.b;
  if (o.c) { p.color = rgb(o.c); Object.assign(q, rgb(o.c)); }
  if (o.p) { setPaint(o.p); setMove(o.a ? Math.floor(o.a / 10) : 0); if (o.a) setNum(PS, o.a % 10, true); }
  on(p, q);  // D'abord l'effet : le boitier remet le suivi a 100 % quand il demarre.
  for (const [n, v] of Object.entries(s)) setNum(n, v, true);
}
const snapshot = name => {
  const l = li(), fx = l.effect === 'Standby' ? 'Ambilight' : !l.effect || l.effect === TEST ? 'None' : l.effect;
  return fx === 'Ambilight' ? {name, fx, n: Object.fromEntries(KEPT.map(n => [n, num(n)]))} : fx === PAINT ? {name, fx, b: l.brightness, p: painted(), ...(moveOf() ? {a: moveOf() * 10 + (num(PS) || 5)} : {})} : {name, fx, b: l.brightness, c: hex(l.color)};
};
$('#moods').onclick = $('#mine').onclick = e => {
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
  if (u) { l[u] = snapshot(l[u].name); store.set(l); e.target.textContent = tr('C’est fait'); setTimeout(() => { e.target.textContent = tr('Mettre à jour'); }, 1500); }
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
// Page fermee pendant le reglage des couleurs : les LED reprennent quand meme leur affichage d'avant.
addEventListener('pagehide', () => {
  if (cur !== 'white') return;
  const go = (id, q) => navigator.sendBeacon('/' + id.split('/').map(encodeURIComponent).join('/') + '/' + q);
  go(N(TC), 'set?value=0');
  if (before && li().state === 'ON') go(L, before.on ? 'turn_on?effect=' + encodeURIComponent(before.effect) : 'turn_off');
  before = null;
});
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
  $('#sirimsg').textContent = ok ? tr('Adresse copiée.') : t.value;
  t.remove();
};
$('#exp').onclick = () => {
  const d = {led_tv: 5, auto: isAuto(), sw: SWS.map(isSw), profile: profile(), cable_right: right(), hdr: hdrMode(), n: Object.fromEntries(SAVED().map(n => [n, num(n)])), moods: store.get()};
  if (!SAVED().every(n => okNum(n, d.n[n]))) { $('#bk').textContent = tr('Le boîtier n’a pas encore tout envoyé. Réessaie dans quelques secondes.'); return; }
  d.sum = backupSum(d);
  const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], {type: 'application/json'})), download: 'led-tv-reglages.json'});
  a.click();
  setTimeout(URL.revokeObjectURL, 5000, a.href);
  $('#bk').textContent = tr('Fichier enregistré dans tes téléchargements.');
};
$('#imp').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  const f = e.target.files[0], say = t => { $('#bk').textContent = t; };
  if (!f) return;
  const d = f.size > 100000 ? readBackup('') : readBackup(await f.text().catch(() => ''));
  e.target.value = '';
  if (typeof d === 'string') { say(d); return; }
  say(tr('Restauration…'));
  lostCmd = false;
  quiet = true;  // Annuler ne reprendrait qu'une partie de la sauvegarde.
  past = null;
  $('#undo').hidden = true;
  if (d.profile) setProfile(d.profile);
  setAuto(d.auto);  // Avant les nombres : le boitier remet les siens quand on l'active.
  for (const n of SAVED(d.led_tv)) setNum(n, d.n[n]);
  if (d.led_tv > 4) SWS.forEach((n, i) => setSw(n, d.sw[i]));
  cable(d.cable_right);
  setHdr(d.hdr);
  quiet = false;
  while (sending) await new Promise(r => setTimeout(r, 100));
  if (lostCmd) say(tr('Coupure pendant la restauration. Recommence avec le même fichier.'));
  else { store.set(d.moods); say(tr('Réglages restaurés.')); }
  draw();
};

