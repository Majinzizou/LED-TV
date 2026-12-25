const ic = p => `<svg class=i viewBox="0 0 24 24" aria-hidden=true>${p}</svg>`;
const I = {
  power: '<path d="M12 3v8M6.8 6.6a7.8 7.8 0 1 0 10.4 0"/>', sun: '<circle cx=12 cy=12 r=4 /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  game: '<path d="M7.5 7h9a5 5 0 0 1 5 5.6l-.4 3a2.4 2.4 0 0 1-4.2 1.2L15 14.5H9l-1.9 2.3a2.4 2.4 0 0 1-4.2-1.2l-.4-3A5 5 0 0 1 7.5 7zM8 9.5v2.5M6.750 10.750h2.5M16 10.750h.01"/>',
  film: '<rect x=3 y=5 width=18 height=14 rx=2.5 /><path d="M8 5v14M16 5v14M3 12h18"/>', moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  ball: '<circle cx=12 cy=12 r=8.5 /><path d="M12 8l3.800 2.800-1.500 4.500H9.700l-1.500-4.500zM12 3.500V8M20 10l-4.200.8M17 18.800l-2.700-3.500M7 18.800l2.700-3.500M4 10l4.200.8"/>', book: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500v13"/>',
  leaf: '<path d="M5 19C4 10 9 4.500 20 4c.5 11-5 16-13 14M5 20.500c1.500-5 4.500-8 9-10"/>', fire: '<path d="M12 3c.5 4 5.500 6 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-4 2.500-5.500.5 1.500 1 2 2 2.500C11.500 8.500 11 6 12 3z"/>',
  wave: '<path d="M3 9c3-3 6-3 9 0s6 3 9 0M3 15.500c3-3 6-3 9 0s6 3 9 0"/>', party: '<path d="M4 20l5-12 7 7zM14 7c0-2 1-3.500 3-3.500M17 10.500c1.500-1 3-1 4 0M18 6.500h.01M13 3.500h.01M20.500 14.500h.01"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  tv: '<rect x=3 y=5 width=18 height=12 rx=2 /><path d="M8 20.5h8"/>', dial: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx=15 cy=7 r=2 /><circle cx=9 cy=17 r=2 />'};
const sheet = (id, title, html) => `<div class=sheet id=s-${id} role=dialog aria-modal=true aria-label="${title}" tabindex=-1 hidden><div class=grab><h2>${title}</h2><button class=x aria-label="${tr('Fermer')}" style="border-radius:50%;width:2.75rem;padding:0;display:grid;place-items:center">${ic(I.close)}</button></div><div class=body>${html}</div></div>`;
const go = (id, title, sub) => `<button class=li data-sheet=${id}><span>${title}${sub ? `<small>${sub}</small>` : ''}</span>${ic(I.next)}</button>`;
const seg = (id, items) => `<div class=seg id=${id}><i class=th></i>${items.map(([a, t]) => `<button ${a}>${t}</button>`).join('')}</div>`;
const stepper = (a, b, id, t) => `<span class=step><button ${a} aria-label="${tr('{0} : moins', t)}">−</button><output id=${id}></output><button ${b} aria-label="${tr('{0} : plus', t)}">+</button></span>`;

document.body.innerHTML = `<main>
<header><div><h1>LED TV</h1><p class=mut id=st role=status>${tr('Connexion…')}</p></div><button id=pw aria-label="${tr('Allumer ou éteindre les LED')}">${ic(I.power)}</button></header>
<div id=msg hidden></div>
<p class=mut id=off hidden>${tr('Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison. L’appli réessaie toute seule.')}</p>
<div id=warn role=status hidden><span></span><div><button id=warnfix></button><button id=warnno>${tr('Ignorer')}</button></div></div>
<div id=news role=status hidden><span></span><div><a href="https://github.com/Majinzizou/LED-TV" target=_blank rel=noopener>${tr('Voir')}</a><button id=newsno>${tr('Ignorer')}</button></div></div>
<div id=stage><span id=hdrb hidden>HDR</span><svg id=tv viewBox="0 0 320 212" role=group aria-label="${tr('Blocs allumés autour de la TV')}"></svg></div>
<div class=view id=v-ctl>
<section><div id=bar><div id=fill></div><div class="lab b" aria-hidden=true>${ic(I.sun)}${tr('Luminosité')}<span class=bv></span></div><div class="lab a" aria-hidden=true>${ic(I.sun)}${tr('Luminosité')}<span class=bv></span></div><input type=range id=br min=1 max=100 step=1 aria-label="${tr('Luminosité')}"></div>
${seg('mode', [['data-m=hdmi', tr('Suivi écran')], ['data-m=color', tr('Couleur')], ['data-m=fx', tr('Effets')]])}
<p class=mut id=hint></p>
<div class=list id=pwr><label class=sl><span class=row>${tr('Puissance du suivi')}<output id=pwo></output></span><input type=range id=pwi min=50 max=300 step=10></label></div>
<div id=color hidden><div class=seg id=how><i class=th></i><button data-w=one>${tr('Une couleur')}</button><button data-w=paint>${tr('Bloc par bloc')}</button></div>${seg('tool', [['data-t=brush', tr('Pinceau')], ['data-t=art', tr('Dessins')], ['data-t=move', tr('Mouvement')]])}<div class=list id=cols><div id=tints></div><div class=li><label for=pick>${tr('Autre couleur')}</label><input type=color id=pick></div><div id=paint><div><button id=pall>${tr('Tout peindre')}</button><button id=prub>${tr('Gomme')}</button></div></div></div><p class=mut id=pth>${tr('Choisis une couleur, puis touche les blocs autour de la TV ou glisse dessus.')}</p>
<div id=pmove hidden>${seg('move', [['data-v=0', tr('Fixe')], ['data-v=1', tr('Tourne')], ['data-v=2', tr('Respire')], ['data-v=3', tr('Scintille')]])}<div class=list id=psrow><label class=sl><span class=row>${tr('Vitesse')}</span><input type=range id=ps min=1 max=9 step=1></label></div></div>
<div id=pdraw hidden><div id=arts>${ART.map((a, i) => `<button data-a=${i}><i style="background:linear-gradient(90deg,${a.k === 'grad' ? a.c : a.c.map((c, j) => `${c} ${j * 100 / a.c.length}% ${(j + 1) * 100 / a.c.length}%`)})"></i>${a.name}</button>`).join('')}</div>
<h3>${tr('Dégradé')}</h3><div class=list id=grad><div>${['#ff2d92', '#5e5ce6', '#00c7be'].map((c, i) => `<input type=color value="${c}" aria-label="${tr('Couleur {0} du dégradé', i + 1)}">`).join('')}</div><button id=gfill>${tr('Remplir en dégradé')}</button></div></div></div>
<div id=fx hidden></div></section>
<section><h2>${tr('Ambiances')}</h2><div id=tiles><div id=mine></div><div id=moods></div><div id=more></div></div></section>
<section><div class=row><h2>${tr('Minuterie')}</h2><output id=slp></output></div><div class=chips id=sleep><button data-s=0>${tr('Arrêt')}</button><button data-s=30>30 min</button><button data-s=60>1 h</button><button data-s=120>2 h</button></div></section>
</div>
<div class=view id=v-place hidden>
<section>${seg('side', [['data-b=0', tr('Vue de face')], ['data-b=1', tr('Vue de dos')]])}<p class=mut id=sidehint></p>
<div class=chips><button id=test></button><button id=marks></button></div><p class=mut id=testhint></p>
<div class=list><div class=li><span>${tr('Un seul bloc')}</span>${stepper('id=prev', 'id=nextb', 'blk', tr('Bloc'))}</div></div><p class=mut id=where></p></section>
<section><h2>${tr('Pose')}</h2><div class=list>${go('guide', tr('Guide de pose'), tr('11 étapes, avec tes mesures'))}${go('map', tr('Où va chaque bloc'))}</div></section>
<section id=size><h2>${tr('Taille du ruban')}</h2><div class=list><div class=li><span>${tr('Taille de la TV')}</span>${stepper('data-in=-1', 'data-in=1', 'inch', tr('Pouces'))}</div></div>
<p class=mut>${tr('Commence par là, puis ajuste au centimètre. Garde le doigt appuyé pour aller plus vite.')}</p>
<div class=list>${Object.entries(DIMS).map(([k, d]) => `<div class=li><span>${d[1]}</span>${stepper(`data-k=${k} data-d=-1`, `data-k=${k} data-d=1`, 'd-' + k, d[1])}</div>`).join('')}</div>
<p id=short hidden></p>
<p class=mut>${tr('Arrivée du câble, TV vue de face')}</p>${seg('cab', [['data-c=0', tr('En bas à gauche')], ['data-c=1', tr('En bas à droite')]])}</section>
<section><h2>${tr('Blocs')}</h2><p class=mut>${tr('Touche un bloc sur le dessin de la TV pour l’éteindre ou le rallumer.')}</p><p class=mut id=zs></p><button id=allon>${tr('Rallumer tous les blocs')}</button></section>
</div>
<div class=view id=v-set hidden>
<section id=autos><h2>${tr('Réglages du suivi')}</h2>${seg('auto1', [['data-a=1', tr('Automatiques')], ['data-a=0', tr('Les miens')]])}<div id=profrow>${seg('prof', [['data-f=Game', tr('Jeu')], ['data-f=Film', tr('Film')], ['data-f=Auto', 'Auto']])}</div><p class=mut id=autoh></p></section>
<section><h2>${tr('Image')}</h2><div class=list>${go('white', tr('Régler les couleurs'), tr('Blanc, gris, rouge, vert et bleu'))}${go('wall', tr('Couleur du mur'), tr('Si les côtés et le haut n’ont pas la même peinture'))}${go('tune', tr('Couleurs et douceur'))}</div></section>
<section><h2>${tr('Mode HDR')}</h2>${seg('hdrm', [['data-r=Auto', 'Auto'], ['data-r=HDR', 'HDR'], ['data-r=SDR', 'SDR']])}
<div class=list><div class=li><span>${tr('Utilisé en ce moment')}</span><output id=hdrnow></output></div><label class=sl><span class=row>${tr('Blanc de référence')}<output id=hwo></output></span><input type=range id=hw min=80 max=400 step=1></label><label class=sl><span class=row>${tr('Intensité des couleurs en HDR')}<output id=hso></output></span><input type=range id=hs min=.5 max=2.5 step=.1></label><label class=sl><span class=row>${tr('Contraste en HDR')}<output id=hco></output></span><input type=range id=hc min=1 max=2 step=.05></label></div>
<p class=mut id=hdrh></p></section>
<section><h2>${tr('La nuit')}</h2>${seg('night', [['data-n=0', tr('Lumière normale')], ['data-n=1', tr('Plus douce')]])}
<div class=list id=nightrow><div class=li><label for=ns>${tr('De')}</label><input class=tm type=time id=ns></div><div class=li><label for=ne>${tr('À')}</label><input class=tm type=time id=ne></div><label class=sl><span class=row>${tr('Intensité')}<output id=nlo></output></span><input type=range id=nl min=5 max=100 step=5></label></div>
<p class=mut id=nighth></p></section>
<section><h2>${tr('Programmation')}</h2>${seg('sched', [['data-n=0', tr('Non')], ['data-n=1', tr('Oui')]])}
<div class=list id=schedrow><div class=li><label for=so>${tr('Allumer à')}</label><input class=tm type=time id=so></div><div class=li><label for=sf>${tr('Éteindre à')}</label><input class=tm type=time id=sf></div></div>
<p class=mut id=schedh></p></section>
<section><h2>${tr('Quand la console s’éteint')}</h2>${seg('idle', [['data-q=off', tr('S’éteindre')], ['data-q=dim', tr('Veilleuse')], ['data-q=no', tr('Rien')]])}
<div class=list id=autorow><div class=li><label for=auto>${tr('Sans image depuis')}</label><select id=auto><option value=1>1 min</option><option value=2>2 min</option><option value=5>5 min</option><option value=10>10 min</option><option value=30>30 min</option></select></div></div>
<div class=list id=dim><label class=sl><span class=row>${tr('Intensité')}<output id=dlo></output></span><input type=range id=dl min=1 max=40></label><label class=sl><span class=row>${tr('Couleur')}<span id=dhk style="width:1.75rem;height:1.75rem;border-radius:50%"></span></span><input type=range id=dh min=0 max=359></label></div>
<p class=mut id=idleh></p></section>
<section><h2>${tr('Nouvelles versions')}</h2>${seg('newsq', [['data-n=1', tr('Prévenir')], ['data-n=0', tr('Ne pas chercher')]])}<p class=mut>${tr('Une fois par jour, ce téléphone demande à GitHub le numéro de la dernière version. Rien n’est installé tout seul.')}</p></section>
<section><h2>${tr('Appareils')}</h2><div class=list><div class=li><label for=lang>${tr('Langue')}${lang === 'en' ? '' : ' / Language'}</label><select id=lang>${Object.entries(LANGS).map(([k, n]) => `<option value=${k}${k === lang ? ' selected' : ''}>${n}</option>`).join('')}</select></div>${go('phone', tr('iPhone et Siri'))}${go('backup', tr('Sauvegarde'))}${go('diag', tr('Diagnostic'), tr('Si quelque chose ne va pas'))}</div></section>
</div></main>
<div class=fade></div>
<nav class=seg id=nav aria-label="${tr('Onglets')}"><i class=th></i><button data-v=ctl>${ic(I.sun)}${tr('Contrôle')}</button><button data-v=place>${ic(I.tv)}${tr('Placement')}</button><button data-v=set>${ic(I.dial)}${tr('Réglages')}</button></nav>
<div id=scrim hidden></div>
<button id=undo hidden>${tr('Annuler')}</button>
${sheet('moods', tr('Mes ambiances'), `<p class=mut>${tr('Garde les réglages actuels pour les retrouver en un appui, sur tous tes appareils.')}</p><input class=txt id=mname maxlength=20 placeholder="${tr('Nom, par exemple Course')}" aria-label="${tr('Nom de l’ambiance')}" autocomplete=off><button id=savemood style="background:var(--ac);color:#fff">${tr('Enregistrer')}</button><p class=mut id=mhint></p><div class=list id=mlist></div>`)}
${sheet('guide', tr('Guide de pose'), '<div class=list><ol id=steps></ol></div>')}
${sheet('map', tr('Où va chaque bloc'), '<div class=list><table id=map></table></div>')}
${sheet('white', tr('Régler les couleurs'), `<p class=mut>${tr('Les LED montrent la couleur choisie. Éteins la lampe, mets la luminosité du téléphone à fond, puis compare le mur avec le carré. Commence par le blanc.')}</p>${seg('tcol', COLOURS.map(([t], i) => [`data-c=${i}`, t]))}<div id=patch></div><div class=chips id=white></div><p class=mut id=wnow></p><button id=wreset style="background:var(--card)">${tr('Remettre à zéro')}</button>`)}
${sheet('wall', tr('Couleur du mur'), `<p class=mut>${tr('Choisis du blanc dans « Couleur ». Mur bleuté sur les côtés : baisse le bleu, puis un peu le vert. Trop de lumière en haut : baisse le haut.')}</p><div class=list>${WALL.map(([, t], i) => `<label class=sl><span class=row>${t}<output id=w${i}></output></span><input type=range data-w-all=${i} min=30 max=100 step=1></label>`).join('')}</div><button id=wallrst style="background:var(--card)">${tr('Remettre à zéro')}</button>`)}
${sheet('tune', tr('Couleurs et douceur'), `<p class=mut>${tr('Ces réglages agissent sur le suivi de l’écran. Douceur à 0 : le moins de retard possible. Monte-la un peu si la lumière saute.')}</p><div class=list>${TUNE.map(([n, t], i) => `<label class=sl><span class=row>${t}<output id=t${i}></output></span><input type=range data-t=${i} min=${LIM[n][0]} max=${LIM[n][1]} step=${LIM[n][2]}></label>`).join('')}</div><div class=list>${[[SWS[0], tr('Puissance automatique'), tr('Monte un peu les scènes sombres, calme les très claires')], [SWS[1], tr('Anti-scintillement'), tr('Calme les petits tremblements, sans retarder les grands changements')]].map(([n, t, h]) => `<button class=li data-sw="${n}"><span>${t}<small>${h}</small></span><output></output></button>`).join('')}</div><p class=mut>${tr('Bord fin : les LED suivent mieux les détails. Bord large : les couleurs bougent moins. La taille affichée est celle des côtés gauche et droit.')}</p><button id=rst style="background:var(--card)">${tr('Remettre les réglages de départ')}</button>`)}
${sheet('phone', tr('iPhone et Siri'), `<p class=mut>${tr('Pour l’avoir comme une appli : ouvre cette page dans Safari, touche Partager, puis « Sur l’écran d’accueil ».')}</p><h2>${tr('Avec Siri')}</h2><p class=mut>${tr('Choisis une action et copie son adresse.')}</p><div class=row><select id=sirisel aria-label="${tr('Action pour Siri')}" style="flex:1">${SIRI.map(([t], i) => `<option value=${i}>${t}</option>`).join('')}</select><button id=siricopy>${tr('Copier')}</button></div><p class=mut id=sirimsg role=status style="overflow-wrap:anywhere"></p><p class=mut>${tr('Dans l’appli Raccourcis : crée un raccourci, ajoute « Obtenir le contenu de l’URL » et colle l’adresse. Déplie l’action, puis mets la méthode sur POST. Donne-lui un nom, par exemple « {0} », puis dis « Dis Siri » et ce nom. Fais un raccourci par action. Ça marche seulement sur le Wi-Fi de la maison.', '<span id=siriname></span>')}</p>`)}
${sheet('diag', tr('Diagnostic'), '<div class=list><table id=dg></table></div><p class=mut id=dgh></p>')}
${sheet('backup', tr('Sauvegarde'), `<p class=mut>${tr('Garde la taille, les couleurs et tes ambiances dans un fichier.')}</p><div class=chips><button id=exp>${tr('Enregistrer')}</button><button id=imp>${tr('Restaurer')}</button></div><input type=file id=file accept=".json,application/json"><p class=mut id=bk role=status></p>`)}`;
$('#tints').innerHTML = TINTS.map(c => `<button data-h="${c}" style="background:${c}" aria-label="${tr('Couleur {0}', c)}"></button>`).join('');
$('#fx').innerHTML = FX.map(([k, t]) => `<button data-e="${k}">${t}</button>`).join('');

