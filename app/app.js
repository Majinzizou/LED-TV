// Appli LED TV : servie par le boitier lui-meme (web_server js_include).
// Langues : le francais sert de cle. Une ligne par texte : francais|anglais|espagnol|allemand.
const LANGS = {fr: 'Français', en: 'English', es: 'Español', de: 'Deutsch'};
const lang = (() => {
  let l;
  try { l = localStorage.lang; } catch {}
  return [l, ...(navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2))].find(x => Object.hasOwn(LANGS, x)) || 'en';
})();
const WORDS = `
Arc-en-ciel|Rainbow|Arcoíris|Regenbogen
Arc-en-ciel rapide|Fast rainbow|Arcoíris rápido|Schneller Regenbogen
Balayage|Wipe|Barrido|Wischen
Va-et-vient|Back and forth|Vaivén|Hin und her
Scintillement|Twinkle|Centelleo|Funkeln
Étoiles|Stars|Estrellas|Sterne
Feux d’artifice|Fireworks|Fuegos artificiales|Feuerwerk
Bougie|Candle|Vela|Kerze
Respiration|Breathing|Respiración|Atmen
Vague|Wave|Ola|Welle
Intensité des couleurs, hors HDR|Colour strength, non-HDR|Intensidad del color, sin HDR|Farbstärke ohne HDR
Rouge|Red|Rojo|Rot
Vert|Green|Verde|Grün
Bleu|Blue|Azul|Blau
Douceur des changements|Smoothness|Suavidad de los cambios|Sanftheit der Wechsel
Bord de l’image utilisé|Picture edge used|Borde de la imagen usado|Genutzter Bildrand
Largeur du ruban en haut|Strip width at the top|Ancho de la tira arriba|Streifenbreite oben
Hauteur des côtés|Height of the sides|Altura de los lados|Höhe der Seiten
Départ au-dessus du coin du bas|Start above the bottom corner|Inicio sobre la esquina inferior|Start über der unteren Ecke
Longueur totale du ruban|Total strip length|Longitud total de la tira|Gesamtlänge des Streifens
Jeu|Game|Juego|Spiel
Film|Movie|Película|Film
Nuit|Night|Noche|Nacht
Trop violet|Too purple|Muy violeta|Zu violett
Trop bleu|Too blue|Muy azul|Zu blau
Trop jaune|Too yellow|Muy amarillo|Zu gelb
Trop rouge|Too red|Muy rojo|Zu rot
Trop vert|Too green|Muy verde|Zu grün
Allume les LED|Turn on the LEDs|Enciende las LED|LEDs einschalten
Éteins les LED|Turn off the LEDs|Apaga las LED|LEDs ausschalten
Suivi écran|Follow screen|Seguir pantalla|Bild folgen
LED rouges|Red LEDs|LED rojas|Rote LEDs
LED bleues|Blue LEDs|LED azules|Blaue LEDs
LED vertes|Green LEDs|LED verdes|Grüne LEDs
LED violettes|Purple LEDs|LED violetas|Violette LEDs
LED blanches|White LEDs|LED blancas|Weiße LEDs
LED mode nuit|LED night mode|LED modo noche|LED Nachtmodus
LED arc-en-ciel|Rainbow LEDs|LED arcoíris|Regenbogen LEDs
Perso|Custom|Propio|Eigene
Ce fichier est abîmé. Rien n’a été changé.|This file is damaged. Nothing was changed.|El archivo está dañado. No se ha cambiado nada.|Die Datei ist beschädigt. Nichts wurde geändert.
Cette sauvegarde vient d’une ancienne version. Rien n’a été changé : refais une sauvegarde.|This backup comes from an old version. Nothing was changed: make a new backup.|Esta copia es de una versión antigua. No se ha cambiado nada: haz una copia nueva.|Diese Sicherung stammt aus einer alten Version. Nichts wurde geändert: Erstelle eine neue.
Ce fichier n’est pas une sauvegarde LED TV. Rien n’a été changé.|This file is not an LED TV backup. Nothing was changed.|Este archivo no es una copia de LED TV. No se ha cambiado nada.|Diese Datei ist keine LED TV Sicherung. Nichts wurde geändert.
Ce fichier est incomplet ou abîmé. Rien n’a été changé.|This file is incomplete or damaged. Nothing was changed.|El archivo está incompleto o dañado. No se ha cambiado nada.|Die Datei ist unvollständig oder beschädigt. Nichts wurde geändert.
Fermer|Close|Cerrar|Schließen
{0} : moins|{0}: less|{0}: menos|{0}: weniger
{0} : plus|{0}: more|{0}: más|{0}: mehr
Connexion…|Connecting…|Conectando…|Verbinden…
Allumer ou éteindre les LED|Turn the LEDs on or off|Encender o apagar las LED|LEDs ein- oder ausschalten
Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison. L’appli réessaie toute seule.|Check that the box is plugged in and that this phone is on your home Wi-Fi. The app keeps retrying by itself.|Comprueba que la caja esté enchufada y que este teléfono use el Wi-Fi de casa. La app lo reintenta sola.|Prüfe, ob die Box Strom hat und dieses Handy im WLAN zu Hause ist. Die App versucht es von selbst weiter.
Ignorer|Ignore|Ignorar|Ignorieren
Blocs allumés autour de la TV|Lit blocks around the TV|Bloques encendidos alrededor de la TV|Leuchtende Blöcke um den TV
Luminosité|Brightness|Brillo|Helligkeit
Couleur|Colour|Color|Farbe
Effets|Effects|Efectos|Effekte
Autre couleur|Other colour|Otro color|Andere Farbe
Ambiances|Moods|Ambientes|Stimmungen
Minuterie|Sleep timer|Temporizador|Timer
Arrêt|Off|No|Aus
Vue de face|Front view|Vista frontal|Von vorne
Vue de dos|Back view|Vista trasera|Von hinten
Un seul bloc|Single block|Un solo bloque|Ein einzelner Block
Bloc|Block|Bloque|Block
Pose|Fitting|Montaje|Montage
Guide de pose|Fitting guide|Guía de montaje|Montageanleitung
11 étapes, avec tes mesures|11 steps, with your sizes|11 pasos, con tus medidas|11 Schritte mit deinen Maßen
Où va chaque bloc|Where each block goes|Dónde va cada bloque|Wo jeder Block hinkommt
Taille du ruban|Strip size|Tamaño de la tira|Größe des Streifens
Taille de la TV|TV size|Tamaño de la TV|TV-Größe
Pouces|Inches|Pulgadas|Zoll
Commence par là, puis ajuste au centimètre. Garde le doigt appuyé pour aller plus vite.|Start here, then adjust by the centimetre. Hold your finger down to go faster.|Empieza aquí y ajusta al centímetro. Mantén pulsado para ir más rápido.|Beginne hier, dann stelle es auf den Zentimeter ein. Halte gedrückt, um schneller zu sein.
Arrivée du câble, TV vue de face|Where the cable arrives, seen from the front|Llegada del cable, TV vista de frente|Kabelseite, TV von vorne gesehen
En bas à gauche|Bottom left|Abajo a la izquierda|Unten links
En bas à droite|Bottom right|Abajo a la derecha|Unten rechts
Blocs|Blocks|Bloques|Blöcke
Touche un bloc sur le dessin de la TV pour l’éteindre ou le rallumer.|Tap a block on the TV drawing to turn it off or on.|Toca un bloque en el dibujo de la TV para apagarlo o encenderlo.|Tippe im TV-Bild auf einen Block, um ihn aus- oder einzuschalten.
Rallumer tous les blocs|Turn all blocks back on|Encender todos los bloques|Alle Blöcke einschalten
Image|Picture|Imagen|Bild
Couleurs et douceur|Colours and smoothness|Colores y suavidad|Farben und Sanftheit
Mode HDR|HDR mode|Modo HDR|HDR-Modus
Utilisé en ce moment|In use now|En uso ahora|Gerade aktiv
Blanc de référence|Reference white|Blanco de referencia|Referenzweiß
Intensité des couleurs en HDR|Colour strength in HDR|Intensidad del color en HDR|Farbstärke in HDR
Contraste en HDR|Contrast in HDR|Contraste en HDR|Kontrast in HDR
Quand la console s’éteint|When the console turns off|Cuando se apaga la consola|Wenn die Konsole ausgeht
S’éteindre|Turn off|Apagar|Ausschalten
Veilleuse|Night light|Luz tenue|Nachtlicht
Rien|Nothing|Nada|Nichts
Sans image depuis|No picture for|Sin imagen desde hace|Kein Bild seit
Intensité|Strength|Intensidad|Stärke
Appareils|Devices|Dispositivos|Geräte
Langue|Language|Idioma|Sprache
iPhone et Siri|iPhone and Siri|iPhone y Siri|iPhone und Siri
Sauvegarde|Backup|Copia de seguridad|Sicherung
Diagnostic|Diagnostics|Diagnóstico|Diagnose
Si quelque chose ne va pas|If something is wrong|Si algo no funciona|Wenn etwas nicht stimmt
Onglets|Tabs|Pestañas|Tabs
Contrôle|Control|Control|Steuerung
Placement|Placement|Posición|Position
Réglages|Settings|Ajustes|Optionen
Annuler|Undo|Deshacer|Rückgängig
Mes ambiances|My moods|Mis ambientes|Meine Stimmungen
Nom, par exemple Course|Name, for example Racing|Nombre, por ejemplo Carreras|Name, zum Beispiel Rennen
Nom de l’ambiance|Mood name|Nombre del ambiente|Name der Stimmung
Enregistrer|Save|Guardar|Speichern
Remettre à zéro|Reset|Restablecer|Zurücksetzen
Ces réglages agissent sur le suivi de l’écran. Douceur à 0 : le moins de retard possible. Monte-la un peu si la lumière saute.|These settings affect screen following. Smoothness at 0: the least possible delay. Raise it a little if the light jumps.|Estos ajustes afectan al seguimiento de la pantalla. Suavidad a 0: el menor retraso posible. Súbela un poco si la luz da saltos.|Diese Einstellungen wirken auf die Bildfolge. Sanftheit auf 0: die geringste mögliche Verzögerung. Erhöhe sie etwas, wenn das Licht springt.
Bord fin : les LED suivent mieux les détails. Bord large : les couleurs bougent moins. La taille affichée est celle des côtés gauche et droit.|Thin edge: the LEDs follow details better. Wide edge: colours move less. The size shown is for the left and right sides.|Borde fino: las LED siguen mejor los detalles. Borde ancho: los colores cambian menos. El tamaño indicado es el de los lados izquierdo y derecho.|Schmaler Rand: Die LEDs folgen Details besser. Breiter Rand: Die Farben bewegen sich weniger. Die Größe gilt für die linke und rechte Seite.
Remettre les réglages de départ|Restore the default settings|Restaurar los ajustes iniciales|Starteinstellungen wiederherstellen
Pour l’avoir comme une appli : ouvre cette page dans Safari, touche Partager, puis « Sur l’écran d’accueil ».|To use it like an app: open this page in Safari, tap Share, then “Add to Home Screen”.|Para usarla como una app: abre esta página en Safari, toca Compartir y luego «Añadir a pantalla de inicio».|Als App nutzen: Öffne diese Seite in Safari, tippe auf Teilen, dann auf „Zum Home-Bildschirm“.
Avec Siri|With Siri|Con Siri|Mit Siri
Choisis une action et copie son adresse.|Choose an action and copy its address.|Elige una acción y copia su dirección.|Wähle eine Aktion und kopiere ihre Adresse.
Action pour Siri|Action for Siri|Acción para Siri|Aktion für Siri
Copier|Copy|Copiar|Kopieren
Dans l’appli Raccourcis : crée un raccourci, ajoute « Obtenir le contenu de l’URL » et colle l’adresse. Déplie l’action, puis mets la méthode sur POST. Donne-lui un nom, par exemple « {0} », puis dis « Dis Siri » et ce nom. Fais un raccourci par action. Ça marche seulement sur le Wi-Fi de la maison.|In the Shortcuts app: create a shortcut, add “Get Contents of URL” and paste the address. Expand the action, then set the method to POST. Name it, for example “{0}”, then say “Hey Siri” and that name. Make one shortcut per action. It only works on your home Wi-Fi.|En la app Atajos: crea un atajo, añade «Obtener contenido de URL» y pega la dirección. Despliega la acción y pon el método en POST. Ponle un nombre, por ejemplo «{0}», y di «Oye Siri» y ese nombre. Haz un atajo por acción. Solo funciona con el Wi-Fi de casa.|In der App Kurzbefehle: Erstelle einen Kurzbefehl, füge „Inhalte von URL abrufen“ hinzu und setze die Adresse ein. Klappe die Aktion auf und stelle die Methode auf POST. Gib ihm einen Namen, zum Beispiel „{0}“, und sage „Hey Siri“ und diesen Namen. Ein Kurzbefehl pro Aktion. Es geht nur im WLAN zu Hause.
Garde la taille, les couleurs et tes ambiances dans un fichier.|Keep the size, the colours and your moods in a file.|Guarda el tamaño, los colores y tus ambientes en un archivo.|Speichere Größe, Farben und deine Stimmungen in einer Datei.
Restaurer|Restore|Restaurar|Wiederherstellen
Couleur {0}|Colour {0}|Color {0}|Farbe {0}
Boîtier injoignable|Box unreachable|Caja no disponible|Box nicht erreichbar
Commande non reçue, réessaie|Command not received, try again|Orden no recibida, inténtalo de nuevo|Befehl nicht angekommen, versuche es erneut
Éteintes|Off|Apagadas|Aus
Suivent l’écran|Following the screen|Siguen la pantalla|Folgen dem Bild
 · HDR détecté| · HDR detected| · HDR detectado| · HDR erkannt
Pas d’image HDMI|No HDMI picture|Sin imagen HDMI|Kein HDMI-Bild
Couleur fixe|Fixed colour|Color fijo|Feste Farbe
Test de placement|Placement test|Prueba de posición|Positionstest
Les LED reprennent les couleurs du bord de l’image.|The LEDs copy the colours at the edge of the picture.|Las LED copian los colores del borde de la imagen.|Die LEDs übernehmen die Farben vom Bildrand.
Rendu {0} utilisé.|{0} colours in use.|Se usa el color {0}.|{0}-Farben aktiv.
Couper l’image|Cut the picture|Cortar la imagen|Bild trennen
Remettre l’image|Restore the picture|Recuperar la imagen|Bild zurückholen
environ {0} cm|about {0} cm|unos {0} cm|etwa {0} cm
Chaque appui corrige un peu. En ce moment : rouge {0}, vert {1}, bleu {2}.|Each tap corrects a little. Right now: red {0}, green {1}, blue {2}.|Cada toque corrige un poco. Ahora: rojo {0}, verde {1}, azul {2}.|Jeder Tipp korrigiert ein wenig. Gerade: Rot {0}, Grün {1}, Blau {2}.
{0} po|{0} in|{0} pulg.|{0} Zoll
{0} blocs allumés, {1} éteints.|{0} blocks on, {1} off.|{0} bloques encendidos, {1} apagados.|{0} Blöcke an, {1} aus.
L’image semble être en {0}, mais l’appli est réglée sur {1}. Les couleurs peuvent être fausses.|The picture seems to be {0}, but the app is set to {1}. Colours may be wrong.|La imagen parece ser {0}, pero la app está en {1}. Los colores pueden ser incorrectos.|Das Bild scheint {0} zu sein, aber die App steht auf {1}. Die Farben können falsch sein.
Si tu veux du HDR, vérifie le câble HDMI et le réglage de la console.|If you want HDR, check the HDMI cable and the console setting.|Si quieres HDR, revisa el cable HDMI y el ajuste de la consola.|Wenn du HDR willst, prüfe das HDMI-Kabel und die Einstellung der Konsole.
Passer en {0}|Switch to {0}|Cambiar a {0}|Zu {0} wechseln
Boîtier|Box|Caja|Box
Répond|Responding|Responde|Antwortet
Injoignable|Unreachable|No disponible|Nicht erreichbar
Très bon|Very good|Muy bueno|Sehr gut
Bon|Good|Bueno|Gut
Faible|Weak|Débil|Schwach
Image HDMI|HDMI picture|Imagen HDMI|HDMI-Bild
Reçue|Received|Recibida|Vorhanden
Aucune|None|Ninguna|Keins
Images par seconde|Frames per second|Imágenes por segundo|Bilder pro Sekunde
Rendu|Colours|Color|Farben
Coupures d’image|Picture cuts|Cortes de imagen|Bildausfälle
Mémoire libre|Free memory|Memoria libre|Freier Speicher
{0} Ko|{0} KB|{0} KB|{0} KB
Allumé depuis|On for|Encendida desde hace|Eingeschaltet seit
{0} jours|{0} days|{0} días|{0} Tagen
Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison.|Check that the box is plugged in and that this phone is on your home Wi-Fi.|Comprueba que la caja esté enchufada y que este teléfono use el Wi-Fi de casa.|Prüfe, ob die Box Strom hat und dieses Handy im WLAN zu Hause ist.
Le Wi-Fi est faible : rapproche la box, ou le boîtier.|The Wi-Fi is weak: move the router or the box closer.|El Wi-Fi es débil: acerca el router o la caja.|Das WLAN ist schwach: Stelle den Router oder die Box näher.
Allume la console et vérifie que son câble HDMI passe par le boîtier.|Turn on the console and check that its HDMI cable goes through the box.|Enciende la consola y comprueba que su cable HDMI pase por la caja.|Schalte die Konsole ein und prüfe, ob ihr HDMI-Kabel durch die Box läuft.
L’image coupe souvent : essaie un autre câble HDMI, court et marqué « Ultra High Speed ».|The picture cuts out often: try another HDMI cable, short and marked “Ultra High Speed”.|La imagen se corta a menudo: prueba otro cable HDMI, corto y con la marca «Ultra High Speed».|Das Bild fällt oft aus: Probiere ein anderes, kurzes HDMI-Kabel mit der Aufschrift „Ultra High Speed“.
Si l’écran devient noir quand tu lances un jeu sur PS5, démarre-la en mode sans échec et choisis HDCP 1.4.|If the screen goes black when you launch a game on PS5, start it in safe mode and choose HDCP 1.4.|Si la pantalla se queda en negro al abrir un juego en la PS5, iníciala en modo seguro y elige HDCP 1.4.|Wenn der Bildschirm beim Starten eines Spiels auf der PS5 schwarz wird, starte sie im abgesicherten Modus und wähle HDCP 1.4.
Puissance du suivi|Follow power|Potencia del seguimiento|Stärke der Bildfolge
La nuit|At night|Por la noche|Nachts
Lumière normale|Normal light|Luz normal|Normales Licht
Plus douce|Dimmer|Más suave|Gedimmt
De|From|De|Von
À|To|A|Bis
Les LED baissent toutes seules pendant ces heures, dans tous les modes.|The LEDs dim by themselves during these hours, in every mode.|Los LED bajan solos durante esas horas, en todos los modos.|Die LEDs werden in dieser Zeit in jedem Modus von selbst dunkler.
Le boîtier n’a pas encore l’heure : il lui faut Internet.|The box does not have the time yet: it needs the Internet.|La caja todavía no tiene la hora: necesita Internet.|Die Box hat noch keine Uhrzeit: Sie braucht Internet.
Heure du boîtier|Box time|Hora de la caja|Uhrzeit der Box
Garde les réglages actuels pour les retrouver en un appui, sur tous tes appareils.|Save the current settings to get them back in one tap, on all your devices.|Guarda los ajustes actuales para recuperarlos con un toque, en todos tus dispositivos.|Speichere die aktuellen Einstellungen und rufe sie mit einem Tippen ab, auf allen Geräten.
Réglages du suivi|Follow settings|Ajustes del seguimiento|Einstellungen der Bildfolge
Automatiques|Automatic|Automáticos|Automatisch
Les miens|Mine|Los míos|Meine
Les meilleurs réglages reviennent à chaque passage en suivi. Un changement fait à la main dure jusque-là.|The best settings come back each time you switch to screen following. A manual change lasts until then.|Los mejores ajustes vuelven cada vez que pasas al seguimiento. Un cambio manual dura hasta entonces.|Bei jedem Wechsel zur Bildfolge kommen die besten Einstellungen zurück. Eigene Änderungen gelten bis dahin.
Le suivi garde tes réglages. Seule la luminosité revient à 100 %.|Following keeps your settings. Only the brightness goes back to 100%.|El seguimiento conserva tus ajustes. Solo el brillo vuelve al 100 %.|Die Bildfolge behält deine Einstellungen. Nur die Helligkeit geht auf 100 % zurück.
Oui|Yes|Sí|Ja
Non|No|No|Nein
Blanc|White|Blanco|Weiß
Gris|Grey|Gris|Grau
Régler les couleurs|Adjust the colours|Ajustar los colores|Farben einstellen
Blanc, gris, rouge, vert et bleu|White, grey, red, green and blue|Blanco, gris, rojo, verde y azul|Weiß, Grau, Rot, Grün und Blau
Les LED montrent la couleur choisie. Éteins la lampe, mets la luminosité du téléphone à fond, puis compare le mur avec le carré. Commence par le blanc.|The LEDs show the chosen colour. Turn off the lamp, set the phone to full brightness, then compare the wall with the square. Start with white.|Los LED muestran el color elegido. Apaga la lámpara, pon el brillo del teléfono al máximo y compara la pared con el cuadro. Empieza por el blanco.|Die LEDs zeigen die gewählte Farbe. Mach die Lampe aus, stell das Handy auf volle Helligkeit und vergleiche die Wand mit dem Quadrat. Beginne mit Weiß.
Trop rose|Too pink|Demasiado rosa|Zu rosa
Trop orange|Too orange|Demasiado naranja|Zu orange
Trop turquoise|Too turquoise|Demasiado turquesa|Zu türkis
Puissance automatique|Automatic power|Potencia automática|Automatische Stärke
Monte un peu les scènes sombres, calme les très claires|Lifts dark scenes a little, calms very bright ones|Sube un poco las escenas oscuras y calma las muy claras|Hebt dunkle Szenen etwas an, beruhigt sehr helle
Anti-scintillement|Anti-flicker|Antiparpadeo|Gegen Flimmern
Calme les petits tremblements, sans retarder les grands changements|Calms small trembling without delaying big changes|Calma los pequeños temblores sin retrasar los grandes cambios|Beruhigt leichtes Zittern, ohne große Wechsel zu verzögern
Programmation|Schedule|Programación|Zeitplan
Allumer à|Turn on at|Encender a las|Einschalten um
Éteindre à|Turn off at|Apagar a las|Ausschalten um
Tous les jours, même sans téléphone.|Every day, even without a phone.|Todos los días, incluso sin teléfono.|Jeden Tag, auch ohne Handy.
Choisis deux heures différentes.|Choose two different times.|Elige dos horas distintas.|Wähle zwei verschiedene Uhrzeiten.
Sport|Sport|Deporte|Sport
Lecture|Reading|Lectura|Lesen
Détente|Relax|Relax|Entspannen
Cheminée|Fireplace|Chimenea|Kamin
Océan|Ocean|Océano|Ozean
Fête|Party|Fiesta|Party
Chargement|Loading|Carga|Ladebalken
Une couleur|One colour|Un color|Eine Farbe
Bloc par bloc|Block by block|Bloque a bloque|Block für Block
Choisis une couleur, puis touche les blocs autour de la TV ou glisse dessus.|Pick a colour, then tap the blocks around the TV or slide over them.|Elige un color y toca los bloques alrededor de la TV o desliza sobre ellos.|Wähle eine Farbe und tippe auf die Blöcke um den TV oder wische darüber.
Tout peindre|Paint all|Pintar todo|Alles malen
Gomme|Eraser|Goma|Radierer
Peindre le bloc {0}|Paint block {0}|Pintar el bloque {0}|Block {0} bemalen
Peintes bloc par bloc|Painted block by block|Pintados bloque a bloque|Block für Block bemalt
Mouvement|Motion|Movimiento|Bewegung
Fixe|Still|Fijo|Fest
Tourne|Spin|Gira|Dreht
Respire|Breathe|Respira|Atmet
Scintille|Twinkle|Brilla|Funkelt
Vitesse|Speed|Velocidad|Tempo
Dégradé|Gradient|Degradado|Farbverlauf
Couleur {0} du dégradé|Gradient colour {0}|Color {0} del degradado|Farbe {0} des Verlaufs
Remplir en dégradé|Fill with the gradient|Rellenar con el degradado|Mit Verlauf füllen
Dessins prêts|Ready-made drawings|Dibujos listos|Fertige Bilder
France|France|Francia|Frankreich
Espagne|Spain|España|Spanien
Italie|Italy|Italia|Italien
Noël|Christmas|Navidad|Weihnachten
Halloween|Halloween|Halloween|Halloween
Coucher de soleil|Sunset|Atardecer|Sonnenuntergang
Police|Police|Policía|Polizei
Aurore boréale|Northern lights|Aurora boreal|Polarlicht
Orage|Storm|Tormenta|Gewitter
Comète|Comet|Cometa|Komet
La version {0} est sortie.|Version {0} is out.|Ha salido la versión {0}.|Version {0} ist da.
Voir|View|Ver|Ansehen
Nouvelles versions|New versions|Versiones nuevas|Neue Versionen
Prévenir|Notify me|Avisar|Benachrichtigen
Ne pas chercher|Don’t check|No buscar|Nicht suchen
Une fois par jour, ce téléphone demande à GitHub le numéro de la dernière version. Rien n’est installé tout seul.|Once a day, this phone asks GitHub for the latest version number. Nothing is installed by itself.|Una vez al día, este teléfono pregunta a GitHub el número de la última versión. Nada se instala solo.|Einmal am Tag fragt dieses Telefon GitHub nach der neuesten Versionsnummer. Nichts wird von selbst installiert.
Tout va bien.|All good.|Todo va bien.|Alles in Ordnung.
 (TV vue de face)| (TV seen from the front)| (TV vista de frente)| (TV von vorne gesehen)
Avant le coin du bas : reste éteint.|Before the bottom corner: stays off.|Antes de la esquina inferior: queda apagado.|Vor der unteren Ecke: bleibt aus.
En haut, de {0} à {1} du coin gauche{2}.|At the top, {0} to {1} from the left corner{2}.|Arriba, de {0} a {1} desde la esquina izquierda{2}.|Oben, {0} bis {1} von der linken Ecke{2}.
Côté {0}, de {1} à {2} au-dessus du coin du bas{3}.|On the {0} side, {1} to {2} above the bottom corner{3}.|Lado {0}, de {1} a {2} por encima de la esquina inferior{3}.|Auf der {0} Seite, {1} bis {2} über der unteren Ecke{3}.
gauche|left|izquierdo|linken
droit|right|derecho|rechten
Ce que tu vois quand tu colles, derrière la TV. La gauche et la droite sont inversées.|What you see while sticking the strip, behind the TV. Left and right are swapped.|Lo que ves al pegar, detrás de la TV. La izquierda y la derecha están invertidas.|Was du beim Kleben hinter dem TV siehst. Links und rechts sind vertauscht.
Ce que tu vois depuis le canapé.|What you see from the sofa.|Lo que ves desde el sofá.|Was du vom Sofa aus siehst.
Ajouter|Add|Añadir|Neu
Renommer {0}|Rename {0}|Renombrar {0}|{0} umbenennen
Mettre à jour|Update|Actualizar|Aktualisieren
Mettre à jour {0}|Update {0}|Actualizar {0}|{0} aktualisieren
Supprimer|Delete|Eliminar|Löschen
Supprimer {0}|Delete {0}|Eliminar {0}|{0} löschen
Allume d’abord les LED comme tu veux les retrouver.|First set the LEDs the way you want them.|Primero pon las LED como las quieras guardar.|Stelle die LEDs zuerst so ein, wie du sie speichern willst.
{0} ambiances au maximum : supprimes-en une.|{0} moods at most: delete one.|{0} ambientes como máximo: elimina uno.|Höchstens {0} Stimmungen: Lösche eine.
Touche un nom pour le changer. « Mettre à jour » remplace l’ambiance par les réglages actuels.|Tap a name to change it. “Update” replaces the mood with the current settings.|Toca un nombre para cambiarlo. «Actualizar» sustituye el ambiente por los ajustes actuales.|Tippe auf einen Namen, um ihn zu ändern. „Aktualisieren“ ersetzt die Stimmung durch die aktuellen Einstellungen.
Encore {0} min|{0} min left|Quedan {0} min|Noch {0} min
Le boîtier devine d’après l’image et attend quelques secondes avant de changer. S’il se trompe, choisis HDR ou SDR.|The box guesses from the picture and waits a few seconds before switching. If it gets it wrong, choose HDR or SDR.|La caja lo adivina por la imagen y espera unos segundos antes de cambiar. Si se equivoca, elige HDR o SDR.|Die Box schätzt anhand des Bildes und wartet ein paar Sekunden, bevor sie wechselt. Wenn sie falsch liegt, wähle HDR oder SDR.
Ce choix reste, même après un redémarrage.|This choice stays, even after a restart.|Esta elección se mantiene, incluso tras reiniciar.|Diese Auswahl bleibt, auch nach einem Neustart.
Baisse le blanc de référence si les LED sont trop sombres en HDR.|Lower the reference white if the LEDs are too dark in HDR.|Baja el blanco de referencia si las LED están muy oscuras en HDR.|Senke das Referenzweiß, wenn die LEDs in HDR zu dunkel sind.
Les LED restent allumées sur la dernière couleur fixe.|The LEDs stay on with the last fixed colour.|Las LED siguen encendidas con el último color fijo.|Die LEDs bleiben in der letzten festen Farbe an.
Les LED s’éteignent, puis se rallument quand l’image revient.|The LEDs turn off, then come back on with the picture.|Las LED se apagan y vuelven a encenderse con la imagen.|Die LEDs gehen aus und wieder an, wenn das Bild zurückkommt.
Une lumière douce reste allumée, puis le suivi reprend quand l’image revient.|A soft light stays on, then the LEDs follow the screen again when the picture returns.|Queda una luz suave y el seguimiento vuelve con la imagen.|Ein sanftes Licht bleibt an. Kommt das Bild zurück, folgen die LEDs ihm wieder.
Marche pendant le suivi de l’écran. Un écran tout noir compte comme éteint.|Works while following the screen. An all-black screen counts as off.|Funciona al seguir la pantalla. Una pantalla toda negra cuenta como apagada.|Gilt, wenn die LEDs dem Bild folgen. Ein ganz schwarzes Bild zählt als aus.
Avant le coin du bas, éteints|Before the bottom corner, off|Antes de la esquina inferior, apagados|Vor der unteren Ecke, aus
Surplus, rangé derrière, éteint|Spare strip, tucked behind, off|Sobrante, guardado detrás, apagado|Rest, hinten verstaut, aus
En haut, de droite à gauche|Top, right to left|Arriba, de derecha a izquierda|Oben, von rechts nach links
En haut, de gauche à droite|Top, left to right|Arriba, de izquierda a derecha|Oben, von links nach rechts
Côté {0}, de bas en haut|{0} side, bottom to top|Lado {0}, de abajo arriba|Auf der {0} Seite, von unten nach oben
Côté {0}, de haut en bas|{0} side, top to bottom|Lado {0}, de arriba abajo|Auf der {0} Seite, von oben nach unten
{0} à {1}|{0} to {1}|{0} a {1}|{0} bis {1}
Gauche et droite : TV vue de face. Le bloc 1 est celui du câble.|Left and right: TV seen from the front. Block 1 is the one at the cable.|Izquierda y derecha: TV vista de frente. El bloque 1 es el del cable.|Links und rechts: TV von vorne gesehen. Block 1 ist der am Kabel.
Ruban trop court : il manque environ {0}. Le bas du côté {1} restera sans lumière.|Strip too short: about {0} missing. The bottom of the {1} side will stay dark.|Tira demasiado corta: faltan unos {0}. La parte baja del lado {1} quedará sin luz.|Streifen zu kurz: Es fehlen etwa {0}. Unten auf der {1} Seite bleibt es dunkel.
Prépare la TV|Prepare the TV|Prepara la TV|TV vorbereiten
Éteins et débranche la TV et le boîtier. Laisse refroidir, puis essuie le dos avec un chiffon sec.|Turn off and unplug the TV and the box. Let them cool, then wipe the back with a dry cloth.|Apaga y desenchufa la TV y la caja. Deja que se enfríen y limpia la parte trasera con un paño seco.|Schalte TV und Box aus und ziehe die Stecker. Lass alles abkühlen und wische die Rückseite trocken ab.
Mesure le trajet|Measure the path|Mide el recorrido|Weg messen
Le ruban passe à 2 ou 3 cm du bord, pour qu’on voie la lumière mais pas les LED. Mesure ce trajet : largeur en haut et hauteur d’un côté. Mets ces deux valeurs dans « Taille du ruban ».|The strip runs 2 or 3 cm from the edge, so you see the light but not the LEDs. Measure this path: width at the top and height of one side. Enter both values in “Strip size”.|La tira va a 2 o 3 cm del borde, para ver la luz pero no las LED. Mide ese recorrido: el ancho de arriba y la altura de un lado. Pon los dos valores en «Tamaño de la tira».|Der Streifen läuft 2 bis 3 cm vom Rand entfernt, damit man das Licht sieht, aber nicht die LEDs. Miss diesen Weg: Breite oben und Höhe einer Seite. Trage beide Werte bei „Größe des Streifens“ ein.
Fais deux marques sur le ruban|Make two marks on the strip|Haz dos marcas en la tira|Zwei Markierungen setzen
Mesure depuis la première LED, côté câble, et mets un bout de scotch à <b class=n>{0}</b> puis à <b class=n>{1}</b>. Ce sont les deux coins du haut. Le trajet finit à {2}.|Measure from the first LED, at the cable end, and put a bit of tape at <b class=n>{0}</b> and at <b class=n>{1}</b>. These are the two top corners. The path ends at {2}.|Mide desde la primera LED, en el lado del cable, y pon un trozo de cinta a <b class=n>{0}</b> y a <b class=n>{1}</b>. Son las dos esquinas de arriba. El recorrido termina a {2}.|Miss ab der ersten LED am Kabelende und klebe ein Stück Klebeband bei <b class=n>{0}</b> und bei <b class=n>{1}</b> auf. Das sind die beiden oberen Ecken. Der Weg endet bei {2}.
Place-le sans coller|Place it without sticking|Colócala sin pegar|Anlegen ohne zu kleben
, {0} au-dessus du coin|, {0} above the corner|, {0} por encima de la esquina|, {0} über der Ecke
, {0} sous le coin|, {0} below the corner|, {0} por debajo de la esquina|, {0} unter der Ecke
Commence en bas du côté {0} (TV vue de face){1}. Monte, passe en haut, redescends du côté {2}. Rien en bas. Tiens-le avec un peu de scotch, la première marque dans le premier coin et la deuxième dans l’autre.|Start at the bottom of the {0} side (TV seen from the front){1}. Go up, across the top, then down the {2} side. Nothing along the bottom. Hold it with a little tape, the first mark in the first corner and the second in the other.|Empieza abajo en el lado {0} (TV vista de frente){1}. Sube, pasa por arriba y baja por el lado {2}. Nada en la parte de abajo. Sujétala con un poco de cinta, la primera marca en la primera esquina y la segunda en la otra.|Beginne unten auf der {0} Seite (TV von vorne gesehen){1}. Nach oben, oben entlang und auf der {2} Seite wieder nach unten. Unten bleibt frei. Halte ihn mit etwas Klebeband, die erste Markierung in der ersten Ecke, die zweite in der anderen.
Tourne doucement dans les coins|Turn gently at the corners|Gira con cuidado en las esquinas|Ecken sanft biegen
Fais un petit arrondi, sans plier net ni tirer. Ne fais plus de grosse boucle : elle décalerait tous les blocs suivants.|Make a small curve, without a sharp fold and without pulling. Avoid a big loop: it would shift all the following blocks.|Haz una curva pequeña, sin doblar en seco ni tirar. Evita un bucle grande: desplazaría todos los bloques siguientes.|Mache eine kleine Rundung, ohne scharf zu knicken oder zu ziehen. Keine große Schlaufe: Sie würde alle folgenden Blöcke verschieben.
Range le surplus|Tuck away the spare strip|Guarda el sobrante|Rest verstauen
Il reste environ {0}. Pose-le à plat au milieu du dos, en grand arrondi, loin des grilles d’aération de la TV et des consoles.|About {0} is left. Lay it flat in the middle of the back, in a wide curve, away from the vents of the TV and consoles.|Quedan unos {0}. Ponlo plano en el centro de la parte trasera, en una curva amplia, lejos de las rejillas de la TV y las consolas.|Es bleiben etwa {0} übrig. Lege ihn flach in einem weiten Bogen in die Mitte der Rückseite, weg von den Lüftungsschlitzen von TV und Konsolen.
Avec cette taille, il n’y a pas de surplus : le ruban est même trop court ou juste. Vérifie tes mesures.|With this size there is no spare strip: it is just long enough or too short. Check your measurements.|Con este tamaño no sobra nada: la tira es justa o demasiado corta. Revisa tus medidas.|Bei dieser Größe bleibt nichts übrig: Der Streifen reicht gerade so oder ist zu kurz. Prüfe deine Maße.
Aligne avec les repères|Line it up with the markers|Alinea con las marcas|Mit den Markierungen ausrichten
Rebranche et appuie sur « Montrer les repères » dans Placement. Mets le vert au centre du haut de la TV, les blancs dans les deux coins, le bleu en bas à gauche et le rouge en bas à droite.|Plug everything back in and tap “Show markers” in Placement. Put green at the top centre of the TV, white in both corners, blue at the bottom left and red at the bottom right.|Vuelve a enchufar y toca «Mostrar marcas» en Posición. Pon el verde en el centro de arriba, los blancos en las dos esquinas, el azul abajo a la izquierda y el rojo abajo a la derecha.|Stecke alles wieder ein und tippe bei Position auf „Marken zeigen“. Grün kommt oben in die Mitte, Weiß in beide Ecken, Blau nach unten links und Rot nach unten rechts.
Lance le test|Run the test|Haz la prueba|Test starten
Appuie sur « Lancer le test ». De face, tu dois voir bleu à gauche, vert en haut, rouge à droite, et du blanc dans les deux coins du haut.|Tap “Start test”. From the front you should see blue on the left, green at the top, red on the right, and white in both top corners.|Toca «Iniciar prueba». De frente debes ver azul a la izquierda, verde arriba, rojo a la derecha y blanco en las dos esquinas de arriba.|Tippe auf „Test starten“. Von vorne siehst du Blau links, Grün oben, Rot rechts und Weiß in den beiden oberen Ecken.
Corrige|Correct it|Corrige|Korrigieren
Bleu et rouge inversés : change le côté du câble. Blanc avant ou après le coin : fais glisser le ruban, ou change « Départ » de quelques centimètres. Un bloc gêne : touche-le sur le dessin pour l’éteindre.|Blue and red swapped: change the cable side. White before or after the corner: slide the strip, or change “Start” by a few centimetres. A block bothers you: tap it on the drawing to turn it off.|Azul y rojo invertidos: cambia el lado del cable. Blanco antes o después de la esquina: desliza la tira o cambia «Inicio» unos centímetros. Un bloque molesta: tócalo en el dibujo para apagarlo.|Blau und Rot vertauscht: Ändere die Kabelseite. Weiß vor oder nach der Ecke: Verschiebe den Streifen oder ändere „Start“ um ein paar Zentimeter. Ein Block stört: Tippe ihn im Bild an, um ihn auszuschalten.
Colle|Stick it|Pega|Festkleben
Quand le test est bon, retire le scotch par petits bouts et colle au fur et à mesure, sans étirer. Appuie bien quelques secondes à chaque endroit.|When the test looks right, remove the tape bit by bit and stick the strip as you go, without stretching it. Press each spot firmly for a few seconds.|Cuando la prueba esté bien, quita la cinta poco a poco y ve pegando, sin estirar. Presiona bien unos segundos en cada punto.|Wenn der Test stimmt, löse das Klebeband Stück für Stück und klebe den Streifen dabei fest, ohne ihn zu dehnen. Drücke jede Stelle ein paar Sekunden fest an.
Règle la lumière|Set the light|Ajusta la luz|Licht einstellen
Laisse si possible 10 à 20 cm entre la TV et le mur. Un mur blanc et mat rend le mieux. Corrige le blanc dans « Réglages », puis choisis l’ambiance Jeu ou Film. Couleurs fausses en HDR : choisis le « Mode HDR » dans Réglages.|Leave 10 to 20 cm between the TV and the wall if you can. A matt white wall looks best. Correct the white in “Settings”, then choose the Game or Movie mood. Wrong colours in HDR: choose the “HDR mode” in Settings.|Deja si puedes de 10 a 20 cm entre la TV y la pared. Una pared blanca y mate es lo mejor. Corrige el blanco en «Ajustes» y elige el ambiente Juego o Película. Colores raros en HDR: elige el «Modo HDR» en Ajustes.|Lass möglichst 10 bis 20 cm zwischen TV und Wand. Eine matte weiße Wand wirkt am besten. Korrigiere das Weiß unter „Optionen“ und wähle die Stimmung Spiel oder Film. Falsche Farben in HDR: Wähle den „HDR-Modus“ unter Optionen.
Éteindre les repères|Hide markers|Ocultar marcas|Marken ausblenden
Montrer les repères|Show markers|Mostrar marcas|Marken zeigen
Arrêter le test|Stop test|Parar prueba|Test beenden
Lancer le test|Start test|Iniciar prueba|Test starten
entre les blocs {0} et {1}|between blocks {0} and {1}|entre los bloques {0} y {1}|zwischen Block {0} und {1}
bloc {0}|block {0}|bloque {0}|Block {0}
Vert : le milieu du haut ({0}), à mettre au centre de la TV. Blanc : les deux coins du haut. Bleu : le bas à gauche. Rouge : le bas à droite{1}. Depuis le début du ruban : {2} cm pour le premier coin, le milieu et le deuxième coin.|Green: the top middle ({0}), to line up with the centre of the TV. White: the two top corners. Blue: bottom left. Red: bottom right{1}. From the start of the strip: {2} cm for the first corner, the middle and the second corner.|Verde: el centro de arriba ({0}), en el centro de la TV. Blanco: las dos esquinas de arriba. Azul: abajo a la izquierda. Rojo: abajo a la derecha{1}. Desde el inicio de la tira: {2} cm para la primera esquina, el centro y la segunda esquina.|Grün: oben in der Mitte ({0}), auf die TV-Mitte ausrichten. Weiß: die beiden oberen Ecken. Blau: unten links. Rot: unten rechts{1}. Ab Streifenanfang: {2} cm für die erste Ecke, die Mitte und die zweite Ecke.
Seul ce bloc est allumé, en blanc.|Only this block is lit, in white.|Solo este bloque está encendido, en blanco.|Nur dieser Block leuchtet, in Weiß.
Bleu à gauche, vert en haut, rouge à droite, blanc dans les coins du haut{0}.|Blue on the left, green at the top, red on the right, white in the top corners{0}.|Azul a la izquierda, verde arriba, rojo a la derecha, blanco en las esquinas de arriba{0}.|Blau links, Grün oben, Rot rechts, Weiß in den oberen Ecken{0}.
Surplus : reste éteint, rangé derrière la TV.|Spare strip: stays off, tucked behind the TV.|Sobrante: queda apagado, guardado detrás de la TV.|Rest: bleibt aus, hinter dem TV verstaut.
Appuie sur + pour suivre les blocs un par un et voir où chacun doit aller.|Tap + to go through the blocks one by one and see where each one goes.|Toca + para recorrer los bloques uno a uno y ver dónde va cada uno.|Tippe auf +, um die Blöcke einzeln durchzugehen und zu sehen, wohin jeder gehört.
Bloc {0}, éteint|Block {0}, off|Bloque {0}, apagado|Block {0}, aus
Bloc {0}, allumé|Block {0}, on|Bloque {0}, encendido|Block {0}, an
Dos de la TV|Back of the TV|Parte trasera|TV-Rückseite
Écran|Screen|Pantalla|Bild
câble|cable|cable|Kabel
C’est fait|Done|Hecho|Fertig
Adresse copiée.|Address copied.|Dirección copiada.|Adresse kopiert.
Le boîtier n’a pas encore tout envoyé. Réessaie dans quelques secondes.|The box has not sent everything yet. Try again in a few seconds.|La caja aún no lo ha enviado todo. Inténtalo en unos segundos.|Die Box hat noch nicht alles gesendet. Versuche es in ein paar Sekunden erneut.
Fichier enregistré dans tes téléchargements.|File saved in your downloads.|Archivo guardado en tus descargas.|Datei in deinen Downloads gespeichert.
Restauration…|Restoring…|Restaurando…|Wird wiederhergestellt…
Coupure pendant la restauration. Recommence avec le même fichier.|Connection lost while restoring. Try again with the same file.|Conexión perdida al restaurar. Repite con el mismo archivo.|Verbindung beim Wiederherstellen verloren. Versuche es mit derselben Datei erneut.
Réglages restaurés.|Settings restored.|Ajustes restaurados.|Einstellungen wiederhergestellt.
Démo, sans vraies LED|Demo, no real LEDs|Demo, sin LED reales|Demo ohne echte LEDs
`;
const DICT = new Map(lang === 'fr' ? [] : WORDS.trim().split('\n').map(l => l.split('|')).map(c => [c[0], c[Object.keys(LANGS).indexOf(lang)]]));
const tr = (s, ...a) => (DICT.get(s) || s).replace(/\{(\d)\}/g, (_, i) => a[i]);
const pc = v => Math.round(v) + (lang === 'en' ? '%' : ' %'), dec = v => lang === 'en' ? String(v) : String(v).replace('.', ',');
const L = 'light/TV Backlight', N = n => 'number/' + n, ZONES = 28, PAINT = 'Paint', PT = 'text/Paint colours', PM = 'select/Paint motion', PS = 'Paint speed', MOVES = ['Still', 'Spin', 'Breathe', 'Twinkle'];
const S = {}, sent = {};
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
const SAVED = (version = 5) => [...(version > 4 ? [GB, ...MIX, SO, SF] : []), ...(version > 2 ? [PW, NL, NS, NE] : []), ...TUNE.map(t => t[0]), BL, 'HDR reference white', 'HDR saturation', 'HDR contrast', 'Auto off delay', 'Standby level', 'Standby hue', ...Object.values(DIMS).map(d => d[0]), 'Layout zones off A', 'Layout zones off B'];
// Valeurs acceptees par le boitier : controle des sauvegardes et des ambiances.
const RANGE = {...LIM, [PW]: [50, 300], [PS]: [1, 9], [NL]: [0, 100], [NS]: [0, 1439], [NE]: [0, 1439], [SO]: [0, 1439], [SF]: [0, 1439], [GB]: [.6, 2.5], ...Object.fromEntries(MIX.map(m => [m, [0, 40]])), 'Ambilight brightness': [1, 100], 'HDR reference white': [80, 400], 'HDR saturation': [.5, 2.5], 'HDR contrast': [1, 2], 'Auto off delay': [0, 60],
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
  if (![2, 3, 4, 5].includes(d?.led_tv)) return tr('Ce fichier n’est pas une sauvegarde LED TV. Rien n’a été changé.');
  const ok = typeof d.cable_right === 'boolean' && (d.led_tv < 4 || typeof d.auto === 'boolean') && (d.led_tv < 5 || Array.isArray(d.sw) && d.sw.length === SWS.length && d.sw.every(v => typeof v === 'boolean') && ['Game', 'Film'].includes(d.profile)) && ['Auto', 'HDR', 'SDR'].includes(d.hdr) && Array.isArray(d.moods) && d.n && SAVED(d.led_tv).every(n => okNum(n, d.n[n]));
  if (!ok || d.sum !== backupSum(d)) return tr('Ce fichier est incomplet ou abîmé. Rien n’a été changé.');
  return {led_tv: d.led_tv, auto: d.auto === true, sw: d.sw, profile: d.profile, cable_right: d.cable_right, hdr: d.hdr, n: d.n, moods: d.moods.map(cleanMood).filter(Boolean).slice(0, MAX_MOODS)};
}
const store = {get: () => { try { const l = JSON.parse(localStorage.moods || '[]'); return Array.isArray(l) ? l.map(cleanMood).filter(Boolean) : []; } catch { return []; } }, keep: v => { try { localStorage.moods = JSON.stringify(v); } catch {} }, set: v => { store.keep(v); sendMoods(); }};

const head = (t, a) => document.head.append(Object.assign(document.createElement(t), a));
document.documentElement.lang = lang;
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
main{grid-template-columns:minmax(0,1fr);max-width:30rem;margin:auto;padding:max(1.25rem,env(safe-area-inset-top)) 1rem calc(7.5rem + env(safe-area-inset-bottom));display:grid;gap:1.25rem}
main>*,.view>*{min-width:0}
[hidden]{display:none!important}
header{display:flex;align-items:center;justify-content:space-between;gap:1rem}
h1,h2,h3{overflow-wrap:anywhere}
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
.view{display:grid;grid-template-columns:minmax(0,1fr);gap:1.75rem;animation:in .22s ease-out}
.view>section{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}
@keyframes in{from{opacity:0}}
.seg{position:relative;display:flex;background:var(--ctl);border-radius:.875rem;padding:.1875rem}
.seg button{position:relative;flex:1 1 auto;min-width:0;overflow-wrap:anywhere;background:none;border-radius:.75rem;padding:.375rem;font-size:.9375rem}
.seg [aria-pressed=true]{font-weight:600}
.th{position:absolute;left:0;top:.1875rem;bottom:.1875rem;width:0;border-radius:.75rem;background:var(--thumb);box-shadow:0 2px 8px rgba(0,0,0,.16)}
.list{background:var(--card);border-radius:1.25rem;padding:0 1rem}
.li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;min-height:3.25rem;padding:.375rem 0;width:100%;text-align:left;border-radius:0;background:none;font-weight:400}
.li+.li{border-top:1px solid var(--sep)}
button.li:active{transform:none;opacity:.55}
.li>span:first-child{flex:1 1 6rem;min-width:0}button.li{flex-wrap:nowrap}
.mood{padding:.75rem 0}.mood+.mood{border-top:1px solid var(--sep)}.mood .txt{background:var(--ctl)}.mood .row{margin-top:.25rem;flex-wrap:wrap}
.li small{display:block;color:var(--mut);font-size:.8125rem;letter-spacing:.005em}
.li svg.i{width:1.125rem;height:1.125rem;color:var(--mut);flex:none}
output{color:var(--mut);font-variant-numeric:tabular-nums}
#moods,#mine{display:flex;gap:.75rem;overflow-x:auto;margin:0 -1rem;padding:.25rem 1rem;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:1rem}
#moods::-webkit-scrollbar,#mine::-webkit-scrollbar{display:none}
#moods button,#mine button{flex:0 0 6.25rem;scroll-snap-align:start;min-height:6rem;background:var(--card);border-radius:1.25rem;padding:.75rem;display:grid;align-content:space-between;justify-items:start;text-align:left;font-size:.9375rem;line-height:1.15;overflow:hidden;overflow-wrap:anywhere}
.dot{width:2.25rem;height:2.25rem;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35);display:grid;place-items:center;color:#fff;background:var(--c,#6e6e73)}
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
#patch{height:7rem;border-radius:1rem;margin:1rem 0;border:1px solid var(--ctl)}
#profrow{margin-top:.625rem}
#color{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}#color[hidden]{display:none}
#tints{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.75rem .25rem;justify-items:center;padding:1rem 0}
#tints button{width:min(3rem,100%);aspect-ratio:1;min-height:0;border-radius:50%;padding:0;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}
#tints [aria-pressed=true]{box-shadow:0 0 0 3px var(--card),0 0 0 5.5px var(--link)}
#paint{display:grid;gap:.75rem;padding:.25rem 0 1rem}#paint div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}#paint [aria-pressed=true]{box-shadow:0 0 0 2.5px var(--link)}
/* La TV reste visible pendant qu'on choisit une couleur plus bas. */
#stage:has(.pt){position:sticky;top:min(calc(.5rem + env(safe-area-inset-top,0px)),var(--push,999px));z-index:1}
#tv [data-i]{outline:none}#tv [data-i]:focus-visible{stroke-opacity:.45}
#tv.pt{touch-action:none;user-select:none;-webkit-user-select:none}#tv.pt [data-i]{cursor:crosshair;pointer-events:stroke}
#paint2{display:grid;grid-template-columns:minmax(0,1fr);gap:.75rem}#paint2[hidden]{display:none}#paint2 h3{margin:.5rem 0 0;font-size:1.0625rem}
#arts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}#arts button{display:grid;gap:.5rem;justify-items:start;padding:.75rem;font-size:.9375rem;background:var(--card);overflow-wrap:anywhere;text-align:left}#arts i{width:100%;height:1.25rem;border-radius:.5rem;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}
#grad{padding-top:.875rem;padding-bottom:.875rem;gap:.75rem;display:grid}#grad div{display:flex;gap:.75rem}#grad input{flex:1;min-width:0;height:2.75rem;border:0;border-radius:.75rem;background:none;padding:0}
#news{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;background:var(--card);border-radius:1.25rem;padding:.75rem 1rem}#news[hidden]{display:none}#news div{display:flex;gap:.625rem}#news a{display:grid;place-items:center;min-height:2.75rem;padding:0 1rem;border-radius:.875rem;background:var(--ctl);color:var(--link);font-weight:600;text-decoration:none}
#pick{width:3.5rem;height:2.25rem;border:0;border-radius:.75rem;background:none;padding:0}
#fx{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.625rem}
#fx button{overflow-wrap:anywhere;background:var(--card);min-height:3.25rem}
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
th{font-weight:600;white-space:nowrap}td:last-child{text-align:right;color:var(--mut)}#map td:last-child{white-space:nowrap}#dg th,#map td{white-space:normal;overflow-wrap:anywhere}
ol{margin:0;padding:0;list-style:none;counter-reset:n}
ol li{counter-increment:n;display:grid;grid-template-columns:2rem 1fr;column-gap:.75rem;row-gap:.25rem;padding:1rem 0}ol li+li{border-top:1px solid var(--sep)}
ol li::before{content:counter(n);grid-row:span 2;width:2rem;height:2rem;border-radius:50%;background:var(--ctl);display:grid;place-items:center;font-weight:600;font-size:.9375rem}
ol strong{white-space:nowrap}
ol b{align-self:center;font-weight:600}
select,.txt{background:var(--ctl);border:0;border-radius:.875rem;min-height:2.75rem;padding:0 .875rem;min-width:0;max-width:100%}
.txt{width:100%;background:var(--card)}
#file{display:none}
.tm{background:var(--ctl);border:0;border-radius:.875rem;min-height:2.75rem;padding:0 .875rem}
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
@media(prefers-contrast:more){:root{--mut:var(--tx);--sep:var(--tx)}nav{background:var(--card)!important;border:1px solid var(--tx)}.list,#moods button,#mine button{outline:1px solid var(--tx)}}
`});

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
<div id=color hidden><div class=seg id=how><i class=th></i><button data-w=one>${tr('Une couleur')}</button><button data-w=paint>${tr('Bloc par bloc')}</button></div><p class=mut id=pth>${tr('Choisis une couleur, puis touche les blocs autour de la TV ou glisse dessus.')}</p><div class=list><div id=tints></div><div class=li><label for=pick>${tr('Autre couleur')}</label><input type=color id=pick></div><div id=paint><div><button id=pall>${tr('Tout peindre')}</button><button id=prub>${tr('Gomme')}</button></div></div></div>
<div id=paint2 hidden><h3>${tr('Mouvement')}</h3>${seg('move', [['data-v=0', tr('Fixe')], ['data-v=1', tr('Tourne')], ['data-v=2', tr('Respire')], ['data-v=3', tr('Scintille')]])}<div class=list id=psrow><label class=sl><span class=row>${tr('Vitesse')}</span><input type=range id=ps min=1 max=9 step=1></label></div>
<h3>${tr('Dessins prêts')}</h3><div id=arts>${ART.map((a, i) => `<button data-a=${i}><i style="background:linear-gradient(90deg,${a.k === 'grad' ? a.c : a.c.map((c, j) => `${c} ${j * 100 / a.c.length}% ${(j + 1) * 100 / a.c.length}%`)})"></i>${a.name}</button>`).join('')}</div>
<h3>${tr('Dégradé')}</h3><div class=list id=grad><div>${['#ff2d92', '#5e5ce6', '#00c7be'].map((c, i) => `<input type=color value="${c}" aria-label="${tr('Couleur {0} du dégradé', i + 1)}">`).join('')}</div><button id=gfill>${tr('Remplir en dégradé')}</button></div></div></div>
<div id=fx hidden></div></section>
<section><h2>${tr('Ambiances')}</h2><div id=moods></div></section>
<section><h2>${tr('Mes ambiances')}</h2><div id=mine></div></section>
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
<section id=autos><h2>${tr('Réglages du suivi')}</h2>${seg('auto1', [['data-a=1', tr('Automatiques')], ['data-a=0', tr('Les miens')]])}<div id=profrow>${seg('prof', [['data-f=Game', tr('Jeu')], ['data-f=Film', tr('Film')]])}</div><p class=mut id=autoh></p></section>
<section><h2>${tr('Image')}</h2><div class=list>${go('white', tr('Régler les couleurs'), tr('Blanc, gris, rouge, vert et bleu'))}${go('tune', tr('Couleurs et douceur'))}</div></section>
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
${sheet('tune', tr('Couleurs et douceur'), `<p class=mut>${tr('Ces réglages agissent sur le suivi de l’écran. Douceur à 0 : le moins de retard possible. Monte-la un peu si la lumière saute.')}</p><div class=list>${TUNE.map(([n, t], i) => `<label class=sl><span class=row>${t}<output id=t${i}></output></span><input type=range data-t=${i} min=${LIM[n][0]} max=${LIM[n][1]} step=${LIM[n][2]}></label>`).join('')}</div><div class=list>${[[SWS[0], tr('Puissance automatique'), tr('Monte un peu les scènes sombres, calme les très claires')], [SWS[1], tr('Anti-scintillement'), tr('Calme les petits tremblements, sans retarder les grands changements')]].map(([n, t, h]) => `<button class=li data-sw="${n}"><span>${t}<small>${h}</small></span><output></output></button>`).join('')}</div><p class=mut>${tr('Bord fin : les LED suivent mieux les détails. Bord large : les couleurs bougent moins. La taille affichée est celle des côtés gauche et droit.')}</p><button id=rst style="background:var(--card)">${tr('Remettre les réglages de départ')}</button>`)}
${sheet('phone', tr('iPhone et Siri'), `<p class=mut>${tr('Pour l’avoir comme une appli : ouvre cette page dans Safari, touche Partager, puis « Sur l’écran d’accueil ».')}</p><h2>${tr('Avec Siri')}</h2><p class=mut>${tr('Choisis une action et copie son adresse.')}</p><div class=row><select id=sirisel aria-label="${tr('Action pour Siri')}" style="flex:1">${SIRI.map(([t], i) => `<option value=${i}>${t}</option>`).join('')}</select><button id=siricopy>${tr('Copier')}</button></div><p class=mut id=sirimsg role=status style="overflow-wrap:anywhere"></p><p class=mut>${tr('Dans l’appli Raccourcis : crée un raccourci, ajoute « Obtenir le contenu de l’URL » et colle l’adresse. Déplie l’action, puis mets la méthode sur POST. Donne-lui un nom, par exemple « {0} », puis dis « Dis Siri » et ce nom. Fais un raccourci par action. Ça marche seulement sur le Wi-Fi de la maison.', '<span id=siriname></span>')}</p>`)}
${sheet('diag', tr('Diagnostic'), '<div class=list><table id=dg></table></div><p class=mut id=dgh></p>')}
${sheet('backup', tr('Sauvegarde'), `<p class=mut>${tr('Garde la taille, les couleurs et tes ambiances dans un fichier.')}</p><div class=chips><button id=exp>${tr('Enregistrer')}</button><button id=imp>${tr('Restaurer')}</button></div><input type=file id=file accept=".json,application/json"><p class=mut id=bk role=status></p>`)}`;
$('#tints').innerHTML = TINTS.map(c => `<button data-h="${c}" style="background:${c}" aria-label="${tr('Couleur {0}', c)}"></button>`).join('');
$('#fx').innerHTML = FX.map(([k, t]) => `<button data-e="${k}">${t}</button>`).join('');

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
const PROFILE = 'select/Ambilight profile', profile = () => S[PROFILE]?.state === 'Film' ? 'Film' : 'Game';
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
  $('#paint').hidden = $('#paint2').hidden = $('#pth').hidden = l.effect !== PAINT;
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
  $('#hint').textContent = tr('Les LED reprennent les couleurs du bord de l’image.') + (sig && S['binary_sensor/HDR picture'] ? ' ' + tr('Rendu {0} utilisé.', S['binary_sensor/HDR picture'].state === 'ON' ? 'HDR' : 'SDR') : '');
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
  push();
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
  $('#warnfix').textContent = tr('Passer en {0}', looks);
  $('#warnfix').onclick = () => setHdr(looks);
  $('#warnno').onclick = () => { oddNo = looks; draw(); };
}
const VERSION = '3.2';
// Etat du boitier en mots simples, avec quoi faire quand quelque chose ne va pas.
function diag() {
  const v = id => S['sensor/' + id]?.value, wifi = v('WiFi signal'), mem = v('Free memory'), fps = v('Input FPS'), cuts = v('Picture cuts'), sig = S['binary_sensor/HDMI signal']?.state === 'ON';
  const up = boot ? (Date.now() - boot) / 60000 : NaN, has = x => typeof x === 'number' && isFinite(x);
  const rows = [[tr('Boîtier'), live ? tr('Répond') : tr('Injoignable')], ['Wi-Fi', !has(wifi) ? '–' : (wifi > -60 ? tr('Très bon') : wifi > -72 ? tr('Bon') : tr('Faible')) + ` (${wifi} dBm)`],
    [tr('Image HDMI'), sig ? tr('Reçue') : tr('Aucune')], [tr('Images par seconde'), sig && has(fps) ? dec(fps) : '–'], [tr('Rendu'), $('#hdrnow').textContent],
    [tr('Coupures d’image'), has(cuts) ? String(cuts) : '–'], [tr('Mémoire libre'), has(mem) ? tr('{0} Ko', Math.round(mem)) : '–'], [tr('Allumé depuis'), !has(up) ? '–' : up < 60 ? Math.floor(up) + ' min' : up < 2880 ? Math.floor(up / 60) + ' h' : tr('{0} jours', Math.floor(up / 1440))], [tr('Heure du boîtier'), S['text_sensor/Clock']?.state?.replace('--', '–') || '–'], ['Version', VERSION]];
  setHTML('#dg', rows.map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join(''));
  $('#dgh').textContent = !live ? tr('Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison.') : has(wifi) && wifi <= -72 ? tr('Le Wi-Fi est faible : rapproche la box, ou le boîtier.') : !sig ? tr('Allume la console et vérifie que son câble HDMI passe par le boîtier.') : cuts >= 5 && cuts / Math.max(up / 60, 1) >= 3 ? tr('L’image coupe souvent : essaie un autre câble HDMI, court et marqué « Ultra High Speed ».') + ' ' + tr('Si l’écran devient noir quand tu lances un jeu sur PS5, démarre-la en mode sans échec et choisis HDCP 1.4.') : tr('Tout va bien.');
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
  setHTML('#mine', tiles(mine, MOODS.length) +
    `<button data-sheet=moods><span class=dot>${ic(I.plus)}</span>${tr('Ajouter')}</button>`);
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
  $('#autoh').textContent = isAuto() ? tr('Les meilleurs réglages reviennent à chaque passage en suivi. Un changement fait à la main dure jusque-là.') : tr('Le suivi garde tes réglages. Seule la luminosité revient à 100 %.');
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
  const col = i => !isOn || off >> i & 1 ? '#3a3e47' : l.effect === TEST ? testCol(z, i) : l.effect === 'Standby' ? hue() : art ? (h => h === '000000' ? '#3a3e47' : '#' + h)(art.slice(i * 6, i * 6 + 6)) : m === 'color' ? hex(l.color) : `hsl(${205 + i * 190 / Math.max(1, z.length - 1)} 85% 62%)`;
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
// La TV reste en haut pendant la peinture, puis part avec elle : elle ne doit pas cacher les ambiances et la minuterie.
const push = () => { if (view === 'ctl' && painting()) $('#stage').style.setProperty('--push', $('#color').getBoundingClientRect().bottom - $('#stage').offsetHeight + 'px'); };
addEventListener('scroll', push, {passive: true});
addEventListener('resize', push);
addEventListener('resize', () => { all('.seg').forEach(g => { g.ready_ = false; }); paint(); });
document.addEventListener('input', e => { if (e.target.type === 'range') paint(); });
document.addEventListener('touchstart', () => {}, {passive: true}); // active :active sur iPhone

function fill(p) {
  $('#bar').style.setProperty('--p', p);
  all('.bv').forEach(e => { e.textContent = pc(p); });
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
  $('#tv').addEventListener('pointerdown', e => { if (e.button || stroke !== null || !live || view !== 'ctl' || !painting()) return; stroke = e.pointerId; was = last = null; past = null; drag.add('brush'); at(e); });
  addEventListener('pointermove', e => { if (e.pointerId === stroke) at(e); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === stroke) { stroke = null; drag.delete('brush'); } });
}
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
