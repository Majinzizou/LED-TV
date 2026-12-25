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
Couleur du mur|Wall colour|Color de la pared|Wandfarbe
Si les côtés et le haut n’ont pas la même peinture|If the sides and the top are painted differently|Si los lados y la parte de arriba tienen pinturas distintas|Wenn Seiten und oben verschieden gestrichen sind
Côtés : rouge|Sides: red|Lados: rojo|Seiten: Rot
Côtés : vert|Sides: green|Lados: verde|Seiten: Grün
Côtés : bleu|Sides: blue|Lados: azul|Seiten: Blau
Haut : lumière|Top: light|Arriba: luz|Oben: Licht
Choisis du blanc dans « Couleur ». Mur bleuté sur les côtés : baisse le bleu, puis un peu le vert. Trop de lumière en haut : baisse le haut.|Choose white in “Colour”. Bluish wall on the sides: lower blue, then green a little. Too much light at the top: lower the top.|Elige blanco en «Color». Pared azulada en los lados: baja el azul y luego un poco el verde. Demasiada luz arriba: baja la parte de arriba.|Wähle Weiß unter „Farbe“. Bläuliche Wand an den Seiten: Blau senken, dann etwas Grün. Zu viel Licht oben: oben senken.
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
Retard ajouté par le boîtier|Delay added by the box|Retraso añadido por la caja|Verzögerung durch die Box
Coupures d’image|Picture cuts|Cortes de imagen|Bildausfälle
Mémoire libre|Free memory|Memoria libre|Freier Speicher
{0} Ko|{0} KB|{0} KB|{0} KB
Allumé depuis|On for|Encendida desde hace|Eingeschaltet seit
{0} jours|{0} days|{0} días|{0} Tagen
Vérifie que le boîtier est branché et que ce téléphone est sur le Wi-Fi de la maison.|Check that the box is plugged in and that this phone is on your home Wi-Fi.|Comprueba que la caja esté enchufada y que este teléfono use el Wi-Fi de casa.|Prüfe, ob die Box Strom hat und dieses Handy im WLAN zu Hause ist.
Le Wi-Fi est faible : rapproche la box, ou le boîtier.|The Wi-Fi is weak: move the router or the box closer.|El Wi-Fi es débil: acerca el router o la caja.|Das WLAN ist schwach: Stelle den Router oder die Box näher.
Allume l’appareil, puis vérifie son câble HDMI ou l’entrée choisie sur l’adaptateur.|Turn on the device, then check its HDMI cable or the input selected on the switch.|Enciende el aparato y comprueba su cable HDMI o la entrada elegida en el adaptador.|Schalte das Gerät ein und prüfe sein HDMI-Kabel oder den gewählten Eingang am Umschalter.
Pas d’image : les LED attendent, éteintes.|No picture: the LEDs wait, switched off.|Sin imagen: las LED esperan apagadas.|Kein Bild: Die LEDs warten ausgeschaltet.
Changer d’entrée sur un adaptateur HDMI compte aussi comme une coupure. Sinon :|Changing the input on an HDMI switch also counts as a cut. Otherwise:|Cambiar de entrada en un adaptador HDMI también cuenta como corte. Si no:|Ein Wechsel des Eingangs am HDMI-Umschalter zählt auch als Ausfall. Sonst:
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
Auto : Jeu quand l’image est en HDR, sinon Film, plus doux et un peu moins rapide.|Auto: Game when the picture is in HDR, otherwise Movie, softer and slightly slower.|Auto: Juego cuando la imagen es HDR; si no, Película, más suave y algo menos rápida.|Auto: Spiel bei HDR-Bild, sonst Film, sanfter und etwas langsamer.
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
Ajouter|Add|Añadir|Neu
Pinceau|Brush|Pincel|Pinsel
Dessins|Drawings|Dibujos|Bilder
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
