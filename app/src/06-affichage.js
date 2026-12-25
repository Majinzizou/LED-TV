function draw() {
  const l = li(), isOn = l.state === 'ON', m = mode(), ready = live && !!S[L];
  if (m === 'color' && isOn) lastCol = l.effect === PAINT ? PAINT : 'None';
  if (FX.some(f => f[0] === l.effect)) lastFx = l.effect;  // Choisi ailleurs (Siri, autre telephone) : on y revient aussi.
  const sig = S['binary_sensor/HDMI signal']?.state === 'ON';
  const hdr = live && isOn && m === 'hdmi' && sig && S['binary_sensor/HDR picture']?.state === 'ON';
  $('#hdrb').hidden = !hdr || view !== 'ctl';
  $('#st').textContent = !live ? tr(tried ? 'Boîtier injoignable' : 'Connexion…') : failed ? tr('Commande non reçue, réessaie') : !isOn ? tr('Éteintes') :
    m === 'hdmi' ? (sig ? tr('Suivent l’écran') + (hdr && hdrMode() === 'Auto' ? tr(' · HDR détecté') : '') : tr('Pas d’image HDMI')) : l.effect === PAINT ? tr('Peintes bloc par bloc') : m === 'color' ? tr('Couleur fixe') : l.effect === TEST ? tr('Test de placement') : l.effect === 'Standby' ? tr('Veilleuse') : (FX.find(f => f[0] === l.effect) || [, l.effect])[1];
  all('button,input,select').forEach(e => e.disabled = !ready && !e.closest('#nav,#side,.grab,#lang,#news,#newsq') && !e.dataset.sheet);
  $('#pw').setAttribute('aria-pressed', isOn);
  const press = (sel, f) => all(sel).forEach(b => b.setAttribute('aria-pressed', !!f(b)));
  press('#mode button', b => isOn && b.dataset.m === m);
  press('#tints button', b => m === 'color' && b.dataset.h === (l.effect === PAINT ? brush : hex(l.color)));
  press('#how button', b => (b.dataset.w === 'paint') === (l.effect === PAINT));
  const drawing = l.effect === PAINT, show = drawing ? tool : 'brush';
  $('#tool').hidden = $('#paint').hidden = !drawing;
  $('#pth').hidden = !drawing || show !== 'brush';
  $('#cols').hidden = show !== 'brush';
  $('#pdraw').hidden = show !== 'art';
  $('#pmove').hidden = show !== 'move';
  press('#tool button', b => b.dataset.t === tool);
  press('#move button', b => +b.dataset.v === moveOf());
  $('#psrow').hidden = !moveOf();
  if (!drag.has('ps')) $('#ps').value = num(PS) || 5;
  $('#prub').setAttribute('aria-pressed', brush === '#000000');
  press('#fx button', b => b.dataset.e === l.effect);
  $('#color').hidden = !isOn || m !== 'color';
  $('#fx').hidden = !isOn || m !== 'fx';
  $('#hint').hidden = !isOn || m !== 'hdmi';
  $('#pwr').hidden = !isOn || m !== 'hdmi' || isNaN(num(PW));
  if (!drag.has('pwi')) $('#pwi').value = num(PW) || 100;
  $('#pwo').textContent = pc($('#pwi').value);
  $('#hint').textContent = live && S['binary_sensor/HDMI signal']?.state === 'OFF' ? tr('Pas d’image : les LED attendent, éteintes.') + ' ' + tr(WAKE) : tr('Les LED reprennent les couleurs du bord de l’image.') + (sig && S['binary_sensor/HDR picture'] ? ' ' + tr('Rendu {0} utilisé.', S['binary_sensor/HDR picture'].state === 'ON' ? 'HDR' : 'SDR') : '');
  if (document.activeElement !== $('#pick')) $('#pick').value = l.effect === PAINT ? brush : hex(l.color);
  const b = m === 'hdmi' ? num('Ambilight brightness') : Math.round((l.brightness ?? 255) / 2.55);
  if (!drag.has('br')) $('#br').value = b;
  $('#bar').classList.toggle('off', !ready || !isOn);
  $('#br').disabled = !ready || !isOn;
  $('#off').hidden = live || !tried;
  $('#stage').style.opacity = live ? '' : .4;
  if ($('#msg button')) $('#msg button').textContent = sig ? tr('Couper l’image') : tr('Remettre l’image');
  if (!drag.has('br')) fill(b || 0);
  TUNE.forEach(([n], i) => {
    const e = $(`[data-t="${i}"]`), v = num(n);
    if (!drag.has('t' + i)) e.value = v;
    $('#t' + i).textContent = isNaN(v) ? '' : i === 4 ? v + ' ms' : i === 5 ? tr('environ {0} cm', Math.round(dim('width') * v / 16)) : pc(v * 100);
  });
  WALL.forEach(([n], i) => {
    if (!drag.has('w' + i)) $(`[data-w-all="${i}"]`).value = num(n);
    $('#w' + i).textContent = isNaN(num(n)) ? '' : pc(num(n));
  });
  odd(isOn, m, sig);
  diag();
  $('#wnow').textContent = tr('Chaque appui corrige un peu. En ce moment : rouge {0}, vert {1}, bleu {2}.', ...'RGB'.split('').map(c => pc(num(WB + c) * 100))).replaceAll('NaN', '–');
  const z = zones(), off = offMask(), lit = z.filter((s, i) => s && !(off >> i & 1)).length;
  for (const [k, [, , , min, max]] of Object.entries(DIMS)) {
    $('#d-' + k).textContent = dim(k) + ' cm';
    $(`[data-k=${k}][data-d="-1"]`).disabled = !ready || dim(k) <= min;
    $(`[data-k=${k}][data-d="1"]`).disabled = !ready || dim(k) >= max;
  }
  $('#inch').textContent = tr('{0} po', inch());
  $('#zs').textContent = tr('{0} blocs allumés, {1} éteints.', lit, ZONES - lit);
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
  $('#warn span').textContent = tr('L’image semble être en {0}, mais l’appli est réglée sur {1}. Les couleurs peuvent être fausses.', looks, want) + (want === 'HDR' ? ' ' + tr('Si tu veux du HDR, vérifie le câble HDMI et le réglage de la console.') : '');
  $('#warnfix').textContent = tr('Passer en {0}', 'Auto');
  $('#warnfix').onclick = () => setHdr('Auto');
  $('#warnno').onclick = () => { oddNo = looks; draw(); };
}
const VERSION = '3.17';
const WAKE = 'Allume l’appareil, puis vérifie son câble HDMI ou l’entrée choisie sur l’adaptateur.';
// Etat du boitier en mots simples, avec quoi faire quand quelque chose ne va pas.
function diag() {
  const v = id => S['sensor/' + id]?.value, wifi = v('WiFi signal'), mem = v('Free memory'), fps = v('Input FPS'), cuts = v('Picture cuts'), sig = S['binary_sensor/HDMI signal']?.state === 'ON';
  const up = boot ? (Date.now() - boot) / 60000 : NaN, has = x => typeof x === 'number' && isFinite(x);
  const late = /^([1-9]\d*) pictures, mean ([\d.]+) ms/.exec(S['text_sensor/Follow delay']?.state || '');
  const rows = [[tr('Boîtier'), live ? tr('Répond') : tr('Injoignable')], ['Wi-Fi', !has(wifi) ? '–' : (wifi > -60 ? tr('Très bon') : wifi > -72 ? tr('Bon') : tr('Faible')) + ` (${wifi} dBm)`],
    [tr('Image HDMI'), sig ? tr('Reçue') : tr('Aucune')], [tr('Images par seconde'), sig && has(fps) ? dec(fps) : '–'], [tr('Retard ajouté par le boîtier'), sig && late ? dec(+late[2]) + ' ms' : '–'], [tr('Rendu'), $('#hdrnow').textContent],
    [tr('Coupures d’image'), has(cuts) ? String(cuts) : '–'], [tr('Mémoire libre'), has(mem) ? tr('{0} Ko', Math.round(mem)) : '–'], [tr('Allumé depuis'), !has(up) ? '–' : up < 60 ? Math.floor(up) + ' min' : up < 2880 ? Math.floor(up / 60) + ' h' : tr('{0} jours', Math.floor(up / 1440))], [tr('Heure du boîtier'), S['text_sensor/Clock']?.state?.replace('--', '–') || '–'], ['Version', VERSION]];
  setHTML('#dg', rows.map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join(''));
  $('#dgh').textContent = !live ? tr('Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison.') : has(wifi) && wifi <= -72 ? tr('Le Wi-Fi est faible : rapproche la box, ou le boîtier.') : !sig ? tr(WAKE) : cuts >= 5 && cuts / Math.max(up / 60, 1) >= 3 ? tr('Changer d’entrée sur un adaptateur HDMI compte aussi comme une coupure. Sinon :') + ' ' + tr('L’image coupe souvent : essaie un autre câble HDMI, court et marqué « Ultra High Speed ».') + ' ' + tr('Si l’écran devient noir quand tu lances un jeu sur PS5, démarre-la en mode sans échec et choisis HDCP 1.4.') : tr('Tout va bien.');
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
const TIMES = [['#ns', NS], ['#ne', NE], ['#so', SO], ['#sf', SF]];
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const hue = () => `hsl(${num('Standby hue') || 0} 85% 58%)`;
const cm = v => Math.round(v) + ' cm';
// En vue de dos, le dessin est inverse mais les textes parlent toujours de la face.
const FRONT = () => back ? tr(' (TV vue de face)') : '';
function place(seg) {
  if (!seg) return tr('Avant le coin du bas : reste éteint.');
  const [s, lo, hi] = seg;
  return s === 'T' ? tr('En haut, de {0} à {1} du coin gauche{2}.', Math.round(lo), cm(hi), FRONT())
    : tr('Côté {0}, de {1} à {2} au-dessus du coin du bas{3}.', tr(s === 'L' ? 'gauche' : 'droit'), Math.round(dim('height') - hi), cm(dim('height') - lo), FRONT());
}
function setHTML(sel, h) { const e = $(sel); if (e.src_ !== h) e.innerHTML = e.src_ = h; }
// Sur une couleur claire, l'icone blanche disparaitrait.
const ink = l => l.reduce((s, h) => s + [.3, .59, .11].reduce((q, k, i) => q + k * parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), 0), 0) / l.length > 165 ? ';color:#1c1c1e' : '';
const esc = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
function extra(z, off, isOn, m, l) {
  const press = (sel, f) => all(sel).forEach(b => b.setAttribute('aria-pressed', !!f(b)));
  press('#nav button', b => b.dataset.v === view);
  press('#side button', b => (b.dataset.b === '1') === back);
  $('#sidehint').textContent = back ? tr('Ce que tu vois quand tu colles, derrière la TV. La gauche et la droite sont inversées.') : tr('Ce que tu vois depuis le canapé.');
  for (const v of ['ctl', 'place', 'set']) $('#v-' + v).hidden = v !== view;
  $('#stage').style.display = view === 'set' ? 'none' : '';
  $('#tv').classList.toggle('ed', view === 'place');
  $('#tv').classList.toggle('pt', view === 'ctl' && painting());
  const mine = store.get();
  const tiles = (l, from) => l.map((o, i) => `<button data-o=${from + i}><span class=dot style="--c:${esc(o.dot || (o.p ? `linear-gradient(90deg,${[0, 9, 18, 27].map(i => '#' + o.p.slice(i * 6, i * 6 + 6))})` : /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '#7d7aff'))}${o.dot ? '' : ink(o.p ? [0, 9, 18, 27].map(i => '#' + o.p.slice(i * 6, i * 6 + 6)) : /^#[0-9a-f]{6}$/i.test(o.c) ? [o.c] : ['#7d7aff'])}">${ic(I[o.icon] || I.star)}</span>${esc(o.name)}</button>`).join('');
  setHTML('#moods', tiles(MOODS, 0));
  const row = $('#mine').src_;
  setHTML('#mine', tiles(mine, MOODS.length));
  setHTML('#more', `<button data-sheet=moods><span class=dot>${ic(I.plus)}</span>${tr('Ajouter')}</button>`);
  if (row !== $('#mine').src_) $('#tiles').scrollLeft = 0;  // Sinon le navigateur garde la place d'avant et cache la nouvelle.
  setHTML('#mlist', mine.map((o, i) => `<div class=mood><input class=txt data-n=${i} maxlength=20 autocomplete=off value="${esc(o.name)}" aria-label="${tr('Renommer {0}', esc(o.name))}"><div class=row><button class=link data-u=${i} aria-label="${tr('Mettre à jour {0}', esc(o.name))}">${tr('Mettre à jour')}</button><button class=del data-x=${i} aria-label="${tr('Supprimer {0}', esc(o.name))}">${tr('Supprimer')}</button></div></div>`).join(''));
  $('#mlist').hidden = !mine.length;
  const can = isOn && live && l.effect !== TEST;
  $('#savemood').disabled = !can || mine.length >= MAX_MOODS;
  all('[data-u]').forEach(b => { b.disabled = !can; });
  $('#mhint').textContent = !isOn ? tr('Allume d’abord les LED comme tu veux les retrouver.') : mine.length >= MAX_MOODS ? tr('{0} ambiances au maximum : supprimes-en une.', MAX_MOODS) : tr('Touche un nom pour le changer. « Mettre à jour » remplace l’ambiance par les réglages actuels.');
  const t = num('Sleep timer') || 0;
  $('#slp').textContent = t ? tr('Encore {0} min', t) : '';
  press('#sleep button', b => +b.dataset.s === t);
  press('#hdrm button', b => b.dataset.r === hdrMode());
  $('#hdrnow').textContent = {ON: 'HDR', OFF: 'SDR'}[S['binary_sensor/HDR picture']?.state] || '–';
  $('#hdrh').textContent = (hdrMode() === 'Auto' ? tr('Le boîtier devine d’après l’image et attend quelques secondes avant de changer. S’il se trompe, choisis HDR ou SDR.') : tr('Ce choix reste, même après un redémarrage.')) + ' ' + tr('Baisse le blanc de référence si les LED sont trop sombres en HDR.');
  if (!drag.has('hw')) $('#hw').value = num(HW) || 203;
  if (!drag.has('hs')) $('#hs').value = num(HS) || 1.1;
  $('#hso').textContent = pc($('#hs').value * 100);
  if (!drag.has('hc')) $('#hc').value = num(HC) || 1.2;
  $('#hco').textContent = pc($('#hc').value * 100);
  $('#hwo').textContent = $('#hw').value + ' nits';
  const nl = num(NL) || 0, clock = S['text_sensor/Clock']?.state;
  $('#autos').hidden = !S[AUTO];
  press('#auto1 button', b => (b.dataset.a === '1') === isAuto());
  $('#profrow').hidden = !isAuto();
  press('#prof button', b => b.dataset.f === profile());
  all('[data-sw]').forEach(b => { b.setAttribute('aria-pressed', isSw(b.dataset.sw)); b.lastChild.textContent = isSw(b.dataset.sw) ? tr('Oui') : tr('Non'); });
  press('#sched button', b => (b.dataset.n === '1') === isSw('Schedule'));
  $('#schedrow').hidden = $('#schedh').hidden = !isSw('Schedule');
  $('#schedh').textContent = clock === '--' ? tr('Le boîtier n’a pas encore l’heure : il lui faut Internet.') : num(SO) === num(SF) ? tr('Choisis deux heures différentes.') : tr('Tous les jours, même sans téléphone.');
  $('#autoh').textContent = isAuto() ? (profile() === 'Auto' ? tr('Auto : Jeu quand l’image est en HDR, sinon Film, plus doux et un peu moins rapide.') + ' ' : '') + tr('Les meilleurs réglages reviennent à chaque passage en suivi. Un changement fait à la main dure jusque-là.') : tr('Le suivi garde tes réglages. Seule la luminosité revient à 100 %.');
  press('#night button', b => (b.dataset.n === '1') === nl > 0);
  $('#nightrow').hidden = !nl;
  if (!drag.has('nl')) $('#nl').value = nl || 30;
  $('#nlo').textContent = pc($('#nl').value);
  for (const [id, n] of TIMES) if (document.activeElement !== $(id) && !isNaN(num(n))) $(id).value = hhmm(num(n));
  $('#nighth').hidden = !nl;
  $('#nighth').textContent = clock === '--' ? tr('Le boîtier n’a pas encore l’heure : il lui faut Internet.') : tr('Les LED baissent toutes seules pendant ces heures, dans tous les modes.');
  const a = num('Auto off delay'), lv = num('Standby level') || 0, act = !a ? 'no' : lv ? 'dim' : 'off';
  press('#idle button', b => b.dataset.q === act);
  $('#autorow').style.display = act === 'no' ? 'none' : '';
  $('#dim').style.display = act === 'dim' ? 'grid' : 'none';
  $('#idleh').textContent = {no: tr('Les LED restent allumées sur la dernière couleur fixe.'), off: tr('Les LED s’éteignent, puis se rallument quand l’image revient.'),
    dim: tr('Une lumière douce reste allumée, puis le suivi reprend quand l’image revient.')}[act] + ' ' + tr('Marche pendant le suivi de l’écran. Un écran tout noir compte comme éteint.');
  if (!drag.has('dl')) $('#dl').value = lv || 8;
  if (!drag.has('dh')) $('#dh').value = num('Standby hue');
  $('#dlo').textContent = pc($('#dl').value);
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
  const txt = {'-': tr('Avant le coin du bas, éteints'), X: tr('Surplus, rangé derrière, éteint'), T: right() ? tr('En haut, de droite à gauche') : tr('En haut, de gauche à droite'),
    L: tr(up === 'L' ? 'Côté {0}, de bas en haut' : 'Côté {0}, de haut en bas', tr('gauche')), R: tr(up === 'R' ? 'Côté {0}, de bas en haut' : 'Côté {0}, de haut en bas', tr('droit'))};
  const kc = {L: '#2f6bff', T: '#34c759', R: '#ff3b30'}, step = dim('len') / ZONES;
  setHTML('#map', parts.map(p => `<tr><th><span class=key style="background:${kc[p.k] || '#3a3e47'}"></span>${p.a === p.b ? p.a : tr('{0} à {1}', p.a, p.b)}</th><td>${txt[p.k]}</td><td>${cm((p.b - p.a + 1) * step)}</td></tr>`).join('') +
    `<caption class=mut style="caption-side:bottom;text-align:left;padding-top:8px">${tr('Gauche et droite : TV vue de face. Le bloc 1 est celui du câble.')}</caption>`);
  const w = dim('width'), h = dim('height'), st = dim('start'), c1 = h - st, c2 = c1 + w, end = c2 + h, rest = dim('len') - end;
  $('#short').hidden = rest >= -step / 2;
  $('#short').textContent = tr('Ruban trop court : il manque environ {0}. Le bas du côté {1} restera sans lumière.', cm(-rest), tr(right() ? 'gauche' : 'droit'));
  const first = tr(right() ? 'droit' : 'gauche'), second = tr(right() ? 'gauche' : 'droit');
  setHTML('#steps', [
    [tr('Prépare la TV'), tr('Éteins et débranche la TV et le boîtier. Laisse refroidir, puis essuie le dos avec un chiffon sec.')],
    [tr('Mesure le trajet'), tr('Le ruban passe à 2 ou 3 cm du bord, pour qu’on voie la lumière mais pas les LED. Mesure ce trajet : largeur en haut et hauteur d’un côté. Mets ces deux valeurs dans « Taille du ruban ».')],
    [tr('Fais deux marques sur le ruban'), tr('Mesure depuis la première LED, côté câble, et mets un bout de scotch à <b class=n>{0}</b> puis à <b class=n>{1}</b>. Ce sont les deux coins du haut. Le trajet finit à {2}.', cm(c1), cm(c2), cm(end))],
    [tr('Place-le sans coller'), tr('Commence en bas du côté {0} (TV vue de face){1}. Monte, passe en haut, redescends du côté {2}. Rien en bas. Tiens-le avec un peu de scotch, la première marque dans le premier coin et la deuxième dans l’autre.', first, st > 0 ? tr(', {0} au-dessus du coin', cm(st)) : st < 0 ? tr(', {0} sous le coin', cm(-st)) : '', second)],
    [tr('Tourne doucement dans les coins'), tr('Fais un petit arrondi, sans plier net ni tirer. Ne fais plus de grosse boucle : elle décalerait tous les blocs suivants.')],
    [tr('Range le surplus'), rest > 0 ? tr('Il reste environ {0}. Pose-le à plat au milieu du dos, en grand arrondi, loin des grilles d’aération de la TV et des consoles.', cm(rest)) : tr('Avec cette taille, il n’y a pas de surplus : le ruban est même trop court ou juste. Vérifie tes mesures.')],
    [tr('Aligne avec les repères'), tr('Rebranche et appuie sur « Montrer les repères » dans Placement. Mets le vert au centre du haut de la TV, les blancs dans les deux coins, le bleu en bas à gauche et le rouge en bas à droite.')],
    [tr('Lance le test'), tr('Appuie sur « Lancer le test ». De face, tu dois voir bleu à gauche, vert en haut, rouge à droite, et du blanc dans les deux coins du haut.')],
    [tr('Corrige'), tr('Bleu et rouge inversés : change le côté du câble. Blanc avant ou après le coin : fais glisser le ruban, ou change « Départ » de quelques centimètres. Un bloc gêne : touche-le sur le dessin pour l’éteindre.')],
    [tr('Colle'), tr('Quand le test est bon, retire le scotch par petits bouts et colle au fur et à mesure, sans étirer. Appuie bien quelques secondes à chaque endroit.')],
    [tr('Règle la lumière'), tr('Laisse si possible 10 à 20 cm entre la TV et le mur. Un mur blanc et mat rend le mieux. Corrige le blanc dans « Réglages », puis choisis l’ambiance Jeu ou Film. Couleurs fausses en HDR : choisis le « Mode HDR » dans Réglages.')],
  ].map(([a, b]) => `<li><b>${a}</b><span class=mut>${b.replaceAll(' class=n', ' style="color:var(--tx)"')}</span></li>`).join('').replaceAll(/<b style="color:var\(--tx\)">(.*?)<\/b>/g, '<strong style="color:var(--tx)">$1</strong>'));
  const run = isOn && l.effect === TEST, marks = run && num('Test block') === MARKS, testing = run && !marks, one = marks ? 0 : num('Test block') || 0;
  $('#marks').classList.toggle('on', marks);
  $('#marks').textContent = marks ? tr('Éteindre les repères') : tr('Montrer les repères');
  if (testing && one) block = one;
  $('#test').classList.toggle('on', testing);
  $('#test').textContent = testing ? tr('Arrêter le test') : tr('Lancer le test');
  const mid = middle().map(i => i + 1);
  $('#testhint').textContent = marks ? tr('Vert : le milieu du haut ({0}), à mettre au centre de la TV. Blanc : les deux coins du haut. Bleu : le bas à gauche. Rouge : le bas à droite{1}. Depuis le début du ruban : {2} cm pour le premier coin, le milieu et le deuxième coin.', mid.length > 1 ? tr('entre les blocs {0} et {1}', ...mid) : tr('bloc {0}', mid[0]), FRONT(), [c1, c1 + w / 2, c2].map(v => dec(Math.round(v * 2) / 2)).join(lang === 'fr' ? ', ' : ' / ')) : testing && one && off >> one - 1 & 1 ? tr('Bloc {0}, éteint', one) : testing && one ? tr('Seul ce bloc est allumé, en blanc.') : tr('Bleu à gauche, vert en haut, rouge à droite, blanc dans les coins du haut{0}.', FRONT());
  $('#blk').textContent = testing && one ? one : '–';
  $('#where').textContent = testing && one ? (one > z.length ? tr('Surplus : reste éteint, rangé derrière la TV.') : place(z[one - 1])) : tr('Appuie sur + pour suivre les blocs un par un et voir où chacun doit aller.');
}
function tv(z, off, isOn, m, l) {
  const w = dim('width'), h = dim('height'), k = Math.min(230 / w, 130 / h), W = w * k, H = h * k, X = (320 - W) / 2, Y = 42 + (130 - H) / 2;
  const art = l.effect === PAINT ? painted() : '', brushing = view === 'ctl' && painting();
  const dark = view === 'ctl' && m === 'hdmi' && S['binary_sensor/HDMI signal']?.state === 'OFF';  // Pas d'image : LED noires.
  const col = i => !isOn || dark || off >> i & 1 ? '#3a3e47' : l.effect === TEST ? testCol(z, i) : l.effect === 'Standby' ? hue() : art ? (h => h === '000000' ? '#3a3e47' : '#' + h)(art.slice(i * 6, i * 6 + 6)) : m === 'color' ? hex(l.color) : `hsl(${205 + i * 190 / Math.max(1, z.length - 1)} 85% 62%)`;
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
    hits.push(`<path data-i="${i}" role="button" tabindex="${view === 'place' || brushing ? 0 : -1}" aria-label="${tr(brushing ? 'Peindre le bloc {0}' : o ? 'Bloc {0}, éteint' : 'Bloc {0}, allumé', i + 1)}" d="${d}" stroke="#fff" stroke-opacity="0" stroke-width="34"/>`);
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
<text x="160" y="${Y + H / 2 + 6}" fill="#fff" fill-opacity=".75" font-size="12" text-anchor="middle">${view === 'place' ? (back ? tr('Dos de la TV') : tr('Écran')) : ''}</text>
<text x="${flip ? X + W : X}" y="${Y + H + 19}" fill="#fff" fill-opacity=".7" font-size="11" text-anchor="middle">${view === 'place' ? tr('câble') : ''}</text>${nums.join('')}${hits.join('')}`;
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
  all('.bv').forEach(e => { e.textContent = pc(p); });
}
