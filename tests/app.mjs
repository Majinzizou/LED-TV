// Tests sur PC des calculs de l'appli : blocs, sauvegarde, ambiances.
import fs from 'fs';
const src = fs.readFileSync('../app/app.js', 'utf8');
const part = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error('introuvable : ' + a); return src.slice(i, j); };
const code = part('const L = ', 'const TINTS') + part('const TUNE', 'const MOODS = [') + part('const WB', 'const SIRI') + part('const NL = ', 'const store') +
  part('const num = n', 'const setNum') + part('const right = ', 'function on(') + part('const inch =', 'let drawn') + part('function middle()', 'const testCol') + `
return {ART, artColour, newer, packPaint, openPaint, S, DIMS, zones, dim, inch, middle, SAVED, readBackup, backupSum, cleanMood, packMood, KEPT, MAX_MOODS, freeName, cut, okNum, RANGE, TUNE};`;
const dico = src.slice(src.indexOf('const WORDS = `') + 15, src.indexOf('`;\nconst DICT')).trim().split('\n').map(l => l.split('|'));
const A = new Function('const tr = (s, ...a) => s.replace(/\\{(\\d)\\}/g, (_, i) => a[i]);' + 'const MARKS = 29, KC = {L: 1, T: 2, R: 3};' + code.replace('const MARKS', 'const MARKS_'))();
let n = 0, bad = 0;
const ok = (t, c) => { n++; if (!c) { bad++; if (bad < 20) console.log('RATE', t); } };
const size = (w, h, st = 0, len = 260, r = false) => { [['width', w], ['height', h], ['start', st], ['len', len]].forEach(([k, v]) => { A.S['number/' + A.DIMS[k][0]] = {value: v}; }); A.S['switch/Layout cable right'] = {state: r ? 'ON' : 'OFF'}; };

for (const line of fs.readFileSync('build/blocs.txt', 'utf8').trim().split('\n')) {
  const q = line.split(' '), [w, h, st, len, r] = q.slice(0, 5).map(Number), z = (size(w, h, st, len, !!r), A.zones()), seq = [];
  for (let i = 5; i < q.length; i += 3) seq.push([q[i], +q[i + 1], +q[i + 2]]);
  ok('nombre ' + line.slice(0, 20), z.length === seq.length);
  z.forEach((s, i) => { const f = seq[i], m = s?.[0] === 'T' ? w : h; ok('bloc ' + i + ' de ' + line.slice(0, 20), !s ? f[0] === '-' : s[0] === f[0] && Math.abs(s[1] / m - f[1]) < .002 && Math.abs(s[2] / m - f[2]) < .002); });
}
for (const [po, w, h] of [[32, 71, 40], [43, 95, 54], [55, 122, 68], [65, 144, 81]]) for (const r of [false, true]) {
  size(w, h, 0, 260, r); const z = A.zones(), top = z.filter(s => s?.[0] === 'T');
  ok(po + ' pouces', A.inch() === po);
  ok(po + ' : ordre', z[0][0] === (r ? 'R' : 'L') && (r ? top[0][1] > top.at(-1)[1] : top[0][1] < top.at(-1)[1]));
  ok(po + ' : haut couvert', Math.min(...top.map(s => s[1])) < 6 && Math.max(...top.map(s => s[2])) > w - 6);
  ok(po + ' : milieu', A.middle().every(i => z[i][0] === 'T' && z[i][1] <= w / 2 + 5 && z[i][2] >= w / 2 - 5));
}
// Le bouton + ou - des pouces avance toujours d'un seul pouce.
for (let p = 15; p < 65; p++) { const d = p * 2.54; size(Math.round(d * 16 / Math.hypot(16, 9)), Math.round(d * 9 / Math.hypot(16, 9))); ok('pouces ' + p, A.inch() === p); }

size(71, 40);
const good = () => { const d = {led_tv: 6, auto: true, sw: [true, false, true], profile: 'Film', cable_right: false, hdr: 'HDR', n: Object.fromEntries(A.SAVED().map(k => [k, A.RANGE[k][0]])), moods: [{name: 'Course', fx: 'Ambilight', n: {'Color: saturation': 1.5}}]}; d.sum = A.backupSum(d); return d; };
const load = f => { const d = good(); f(d); return A.readBackup(JSON.stringify(d)); }, refused = v => typeof v === 'string';
ok('sauvegarde bonne', !refused(load(() => {})) && load(() => {}).moods.length === 1);
for (const v of [2, 3, 4, 5]) { const d = {led_tv: v, auto: false, sw: [true, true, true], profile: 'Game', cable_right: false, hdr: 'SDR', n: Object.fromEntries(A.SAVED(v).map(k => [k, A.RANGE[k][0]])), moods: []}; d.sum = A.backupSum(d); const r = A.readBackup(JSON.stringify(d)); ok('sauvegarde de la version d’avant', !refused(r) && r.led_tv === v && r.auto === false); }
for (const f of [d => { d.sw = [1, 2, 3]; }, d => { d.sw = [true]; }, d => { delete d.sw; }, d => { d.profile = 'x'; }]) ok('interrupteurs ou profil abimes', refused(load(d => { f(d); d.sum = A.backupSum(d); })));
{ const n = Object.fromEntries(A.KEPT.map(k => [k, A.RANGE[k][1]])), m = {name: 'Soirée foot', fx: 'Ambilight', n};
  ok('ambiance rangee puis relue', JSON.stringify(A.cleanMood(JSON.parse(JSON.stringify(A.packMood(m))))) === JSON.stringify(m));
  ok('ambiance d’avant', JSON.stringify(A.cleanMood({name: 'x', fx: 'Ambilight', n: {'Color: saturation': 1.5}}).n) === '{"Color: saturation":1.5}');
  ok('ambiance incomplete', JSON.stringify(A.cleanMood(A.packMood({name: 'x', fx: 'Ambilight', n: {'HDR saturation': 1}})).n) === '{"HDR saturation":1}');
  const full = Array(A.MAX_MOODS).fill({...m, name: '🎮'.repeat(20)}); ok('12 ambiances tiennent dans le boitier', Buffer.byteLength(JSON.stringify(full.map(A.packMood))) <= 3000); }
{ const p = Array.from({length: 28}, (_, i) => (i * 599479).toString(16).padStart(6, '0')).join(''), m = {name: 'Dessin', fx: 'Paint', b: 200, p};
  ok('dessin range puis relu', JSON.stringify(A.cleanMood(JSON.parse(JSON.stringify(A.packMood(m))))) === JSON.stringify(m));
  for (const v of [undefined, null, 5, '', p.slice(6), p + '00', p.replace('0', 'x'), '"><img>', 'AAAA']) ok('dessin refuse ' + v, A.cleanMood({...m, p: v}) === null);
  const full = Array(A.MAX_MOODS).fill({...m, b: 255, a: 39, name: '🎮'.repeat(20)}); ok('12 dessins tiennent dans le boitier', Buffer.byteLength(JSON.stringify(full.map(A.packMood))) <= 3000); }
for (const [a, b, r] of [['3.10', '3.9', true], ['4.0', '3.9', true], ['3.1', '3.1', false], ['3.0', '3.1', false], ['', '3.1', false], ['<b>', '3.1', false], ['404: Not Found', '3.1', false], ['3.1.2', '3.0', false]]) ok('version ' + a, A.newer(a, b) === r);
for (const a of A.ART) for (const n of [1, 2, 16, 28]) for (let p = 0; p < n; p++) ok('dessin pret ' + a.name, /^#[0-9a-f]{6}$/.test(A.artColour(a, p, n)));
{ const g = {k: 'grad', c: ['#000000', '#ffffff', '#ff0000']}; ok('degrade', A.artColour(g, 0, 3) === '#000000' && A.artColour(g, 1, 3) === '#ffffff' && A.artColour(g, 2, 3) === '#ff0000'); const f = Array.from({length: 16}, (_, p) => A.artColour(A.ART.find(a => a.k === 'bands' && a.c.length === 3), p, 16)); ok('drapeau en trois', new Set(f).size === 3 && f[0] !== f[15]); }
{ const p = '0a84ff'.repeat(28), m = v => A.cleanMood({name: 'x', fx: 'Paint', p, a: v}).a; ok('mouvement garde', m(25) === 25); for (const v of [0, 5, 10, 20, 40, 2.5, '25', null]) ok('mouvement refuse ' + v, m(v) === undefined); }
ok('profil garde', load(() => {}).profile === 'Film');
{ const d = {...good(), profile: 'Auto'}; delete d.sum; d.sum = A.backupSum(d); const r = A.readBackup(JSON.stringify(d)); ok('profil Auto garde', !refused(r) && r.profile === 'Auto'); }
ok('reglage automatique garde', load(() => {}).auto === true);
ok('reglage automatique absent', refused(load(d => { delete d.auto; d.sum = A.backupSum(d); })));
ok('reglage automatique modifie', refused(load(d => { d.auto = false; })));
ok('texte coupe', refused(A.readBackup(JSON.stringify(good()).slice(0, 200))));
for (const t of ['', 'null', '[]', '5', '{}', '{"led_tv":2}']) ok('contenu ' + t, refused(A.readBackup(t)));
ok('ancienne version', refused(load(d => { d.led_tv = 1; })));
ok('valeur changee', refused(load(d => { d.n['Layout width'] = 90; })));
for (const k of A.SAVED()) for (const v of [undefined, null, 'x', -999, 1e9]) ok('valeur ' + k + v, refused(load(d => { d.n[k] = v; d.sum = A.backupSum(d); })));
ok('hdr inconnu', refused(load(d => { d.hdr = 'x'; d.sum = A.backupSum(d); })));
ok('ambiance piegee', (m => m.n['Layout width'] === undefined && m.icon === undefined && m.dot === undefined)(A.cleanMood({name: 'a', fx: 'Ambilight', dot: 'url(//x)', icon: 'x', n: {'Layout width': 20}})));
for (const m of [null, 5, {}, {name: '', fx: 'None'}, {name: 'a', fx: 'Placement test'}, {name: 5, fx: 'None'}]) ok('ambiance refusee', A.cleanMood(m) === null);
ok('couleur piegee', A.cleanMood({name: 'a', fx: 'None', c: '"><img>', b: 'x'}).c === '#ffffff');
ok('nom vide', A.freeName('  ', []) === 'Perso 1' && A.freeName('', ['Perso 1']) === 'Perso 2');
ok('nom en double', A.freeName('Jeu', ['Jeu', 'Jeu 2']) === 'Jeu 3');
ok('nom long et emoji', [...A.cut('🎮'.repeat(50))].length === 20 && !/[\ud800-\udbff]$/.test(A.cut('🎮'.repeat(50))) && [...A.freeName('🎮'.repeat(30), ['🎮'.repeat(20)])].length <= 20);
ok('pas de Wi-Fi dans la sauvegarde', !/wi-?fi|ssid|pass/i.test(JSON.stringify(good())));
// Langues : quatre textes par ligne, memes valeurs dedans, et chaque texte de l'appli est traduit.
const marks = x => (x.match(/\{\d\}|<[^>]*>/g) || []).sort().join();
for (const l of dico) ok('traduction ' + l[0].slice(0, 30), l.length === 4 && l.every(x => x && marks(x) === marks(l[0])));
const keys = new Set(dico.map(l => l[0]));
ok('cles uniques', keys.size === dico.length);
for (const [, k] of src.matchAll(/\btr\('([^']+)'/g)) ok('texte sans traduction : ' + k.slice(0, 40), keys.has(k));
console.log(n + ' controles, ' + bad + ' rates');
process.exit(bad ? 1 : 0);
