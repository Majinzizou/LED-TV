// Nouvelle version : un seul petit fichier public, lu une fois par jour par le telephone. Le boitier n'y est pour rien.
const news = () => {
  const v = memo('newest'), on = memo('news') !== '0';
  $('#news').hidden = !on || !v || !newer(v, VERSION) || memo('newsNo') === v;
  $('#news span').textContent = $('#news').hidden ? '' : tr('La version {0} est sortie.', v);
  all('#newsq button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.n === '1') === on));
  paint();
};
async function lookNews() {
  if (memo('news') === '0' || document.hidden || Date.now() - (+memo('newsAt') || 0) < 864e5) return;
  try {
    const r = await fetch('https://raw.githubusercontent.com/Majinzizou/LED-TV/main/version.txt', {cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'}), v = r.ok ? (await r.text()).trim() : '';
    if (newer(v, '0.0')) { memo('newest', v); memo('newsAt', Date.now()); }
  } catch {}  // Sans Internet : au prochain essai.
  news();
}
$('#newsno').onclick = () => { memo('newsNo', memo('newest')); news(); };
$('#newsq').onclick = e => { if (e.target.dataset.n) { memo('news', e.target.dataset.n); news(); lookNews(); } };
news();
setTimeout(lookNews, 3000);
setInterval(lookNews, 36e5);

// Les ambiances sont dans le boitier, avec une copie dans le telephone pour les jours sans Wi-Fi.
// Un envoi apres l'autre : sinon une ancienne liste pourrait arriver apres la nouvelle.
let moodsRev = 0, moodsJob = Promise.resolve();
function sendMoods() {
  const flag = v => { try { v ? localStorage.moodsLate = 1 : delete localStorage.moodsLate; } catch {} };
  flag(true);  // Pas encore recu par le boitier : renvoye a la prochaine connexion.
  const rev = ++moodsRev;
  return moodsJob = moodsJob.then(async () => {
    if (rev !== moodsRev) return;  // Une liste plus recente attend deja.
    try { if ((await fetch('/moods', {method: 'POST', signal: AbortSignal.timeout?.(6000), headers: {'X-Led': '1', 'Content-Type': 'application/octet-stream'}, body: JSON.stringify(store.get().map(packMood))})).ok && rev === moodsRev) flag(false); } catch {}
  });
}
let syncing = false;
async function syncMoods() {
  if (syncing) return;
  syncing = true;
  const rev = moodsRev;
  try {
    const r = await fetch('/moods', {signal: AbortSignal.timeout?.(4000)});
    if (r.ok) {
      const text = await r.text(), mine = store.get(), box = text ? JSON.parse(text).map(cleanMood).filter(Boolean) : [];
      if (rev !== moodsRev) return;  // Changees ici pendant la lecture : la reponse est deja vieille.
      if (localStorage.moodsLate) await sendMoods();
      else if (!localStorage.moodsShared) {  // Premiere fois sur cet appareil : ses ambiances rejoignent les autres.
        const extra = mine.filter(o => !box.some(b => b.name === o.name));
        store.keep([...box, ...extra].slice(0, MAX_MOODS));
        localStorage.moodsShared = 1;
        if (extra.length) await sendMoods();
      } else store.keep(box);
      draw();
    }
  } catch {} finally { syncing = false; }
}

// Le navigateur ne se reconnecte pas toujours seul (veille du telephone, changement de reseau).
let es, retry, lost, seen = Date.now();
function connect() {
  clearTimeout(retry);
  es?.close();
  es = new EventSource('/events');
  seen = Date.now();
  retry = setTimeout(connect, 8000);
  // Une courte coupure ne doit pas griser l'appli.
  lost ||= setTimeout(() => { live = false; tried = true; draw(); }, 5000);
  es.onopen = () => { syncMoods(); clearTimeout(retry); clearTimeout(lost); lost = 0; seen = Date.now(); live = tried = true; draw(); };
  es.onerror = () => { clearTimeout(retry); lost ||= setTimeout(() => { live = false; tried = true; draw(); }, 5000); retry = setTimeout(connect, 1000); };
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
addEventListener('pageshow', e => { if (e.persisted) { if (cur === 'white') closeSheet(); wake(); } });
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
      $('#msg').innerHTML = `<span>${tr('Démo, sans vraies LED')}</span><button>${tr('Couper l’image')}</button>`;
      $('#msg button').onclick = () => send('/demo/signal');
    }
  } catch {}
}
let redraw = 0;
function onState(e) {
  seen = Date.now();
  const d = JSON.parse(e.data);
  // Ignore les echos d'avant notre derniere commande.
  if (Date.now() - (sent[d.id] || 0) < 400) { setTimeout(resync, 500, d.id); return; }
  S[d.id] = {...S[d.id], ...d};
  redraw ||= requestAnimationFrame(() => { redraw = 0; draw(); });  // A la connexion, plus de cent etats arrivent d'un coup.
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
