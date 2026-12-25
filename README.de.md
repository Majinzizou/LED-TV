# LED TV

[Français](README.md) · [English](README.en.md) · [Español](README.es.md) · Deutsch

[![Tests](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml/badge.svg)](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml)

Eine einfache Web-App auf Französisch, Englisch, Spanisch und Deutsch für die **Action / LSC HDMI Sync Box (3225765, Chip BK7238)**.
Die LEDs hinter dem TV folgen den Farben am Bildrand. Die App läuft in der Box: kein Konto, keine Cloud.

![Die App: Steuerung, Position und Optionen](docs/appli-de.png)

## Funktionen

- **Dem Bild folgen**, feste Farbe, 15 Effekte, Stimmungen und Timer
- **HDR**: Farbumrechnung, einstellbarer Kontrast, Modus Auto, HDR oder SDR. Auto schätzt anhand des Bildes und kann falsch liegen
- **Größe auf den Zentimeter**, Kabel links oder rechts, Montageanleitung und farbige Markierungen
- **HDMI-Ausfälle**: Die LEDs behalten das letzte Bild, statt zu flackern
- **Standby**, wenn die Konsole ausgeht, danach geht es von selbst weiter
- **Diagnose**: WLAN, Signal, Ausfälle und ein Hinweis, wenn das Bild nicht zum gewählten HDR-Modus passt
- **4 Sprachen**: Die Sprache des Handys wird automatisch gewählt und lässt sich unter Optionen ändern
- **Automatische Einstellungen**: Bei jedem Wechsel zur Bildfolge kommen die besten Einstellungen zurück, oder „Meine“ für die eigenen
- **10 fertige Stimmungen**: Spiel, Film, Sport, Nacht, Lesen, Entspannen, Kamin, Ozean, Sterne und Party, dazu 12 eigene
- **Block für Block malen**: eine Farbe pro Block, mit dem Finger auf der TV-Zeichnung, als Stimmung speicherbar
- **Bewegte Bilder**: sie drehen sich, atmen oder funkeln im gewünschten Tempo; automatischer Farbverlauf und 8 fertige Bilder
- **Hinweis auf neue Versionen**: die App liest einmal am Tag eine kleine Datei auf GitHub (abschaltbar), nichts installiert sich von selbst
- **Ladebalken auf den LEDs** während eines Updates: blau, am Ende grün, rot bei einem Fehler
- **Profile Spiel und Film**: Das gewählte Profil kommt bei jedem Wechsel zur Bildfolge zurück
- **Farben einstellen**: Weiß, Grau, Rot, Grün und Blau, durch Vergleich der Wand mit dem Handy
- **Automatische Stärke** und **gegen Flimmern**, ohne große Wechsel zu verzögern
- **Zeitplan**: zu festen Zeiten ein- und ausschalten
- **Stärke der Bildfolge**: verstärkt die LEDs von 50 bis 300 %, ohne die Farbtöne zu ändern
- **Nacht**: gedimmtes Licht zwischen zwei gewählten Uhrzeiten
- **Geteilte Stimmungen** auf allen deinen Geräten
- **Nur das Heimnetz**: Die Box weist Besucher aus dem Internet oder einem anderen Netz ab
- **Rückgängig**, Sicherung und Wiederherstellung, Befehle für Siri (Kurzbefehle)

## Ohne Box ausprobieren

Du brauchst nur Python 3:

```sh
python3 app/simulateur.py 8088
```

Öffne dann <http://127.0.0.1:8088>.

## Installieren

> [!WARNING]
> Du ersetzt das Originalprogramm auf eigene Gefahr. Die LSC-App funktioniert danach nicht mehr, und es gibt keinen einfachen Weg zurück.

1. Kopiere `secrets.example.yaml` nach `secrets.yaml` und fülle die Datei aus.
2. Kompiliere mit [ESPHome](https://esphome.io): `esphome compile hdmi_syncbox.yaml`
3. Folge für die erste Installation der Anleitung des [Originalprojekts](https://github.com/vevsvevs/action-hdmi-syncbox).
4. Danach kompiliert und sendet `outils/mise-a-jour.sh` neue Versionen per WLAN (Linux mit Podman). Die Meldungen sind auf Französisch.

Die App ist dann unter <http://hdmi-syncbox.local> erreichbar. Auf dem iPhone: Teilen > Zum Home-Bildschirm.

**Sicherheit:** Die Seite hat kein Passwort. Sie antwortet nur Geräten im selben Netz (WLAN oder Kabel), also kann jeder in diesem Netz die LEDs steuern.

Die Nacht nutzt die Pariser Zeit: Ändere `timezone` am Anfang von `hdmi_syncbox.yaml`, wenn du woanders wohnst.

## Tests

```sh
tests/lancer.sh
```

Größen, Reihenfolge der Blöcke, Timer, Standby, Ausfälle, Leistung, Sicherungen und Übersetzungen werden am PC geprüft (g++ und Node.js).

## Schwarzer Bildschirm auf der PS5 beim Starten eines Spiels

**Das Problem:** Der Bildschirm wird einige Sekunden schwarz, oft zweimal, wenn du ein Spiel oder eine App startest. Nie mitten im Spiel und nie, wenn die PS5 direkt am TV hängt.

**Was hier geholfen hat:** die PS5 auf HDCP 1.4 festlegen.

1. Schalte die PS5 ganz aus (nicht in den Ruhemodus).
2. Halte die Einschalttaste bis zum **zweiten Piepton** gedrückt (etwa 7 Sekunden): Das ist der abgesicherte Modus.
3. Verbinde den Controller per USB-Kabel und drücke die PS-Taste.
4. Wähle die Videoausgabe ändern (*Change Video Output*), dann den HDCP-Modus (*Change HDCP Mode*), dann **nur HDCP 1.4** (*HDCP 1.4 Only*).
5. Starte die PS5 neu.

> [!CAUTION]
> Wähle in diesem Menü keine Optionen zum Zurücksetzen oder Neuinstallieren: Sie können deine Daten löschen.

- **Netflix funktioniert** auf der PS5 mit HDCP 1.4 (hier getestet). Andere Streaming-Apps sind nicht getestet: [Eine Person](<https://www.resetera.com/threads/do-you-enable-hdcp-on-your-ps5.1353832/>) berichtet, dass sie nicht starten. 4K ist dort normalerweise nicht möglich. Startet eine App nicht, nutze die App des TVs oder stelle zurück.
- **Zurückstellen:** Wähle im selben Menü **Automatisch**.
- **Wahrscheinliche Ursache, nicht bewiesen:** Die Box akzeptiert HDCP 2.2, dieser TV aber nicht. Der Schutz wird dann bei jedem Start neu ausgehandelt.
- **Falls das nicht reicht:** Probiere kurze HDMI-Kabel auf beiden Seiten der Box.

Getestet mit einer einzigen PS5 und einem HDMI-1.4-TV, in 1080p HDR.

## Grenzen

- Die Box liefert 10 Bilder mit 16 × 16 Punkten pro Sekunde: Eine leichte Verzögerung ist normal.
- Sie meldet nicht, ob das Bild HDR ist.
- Die App steuert den Weg des Bildes zum TV nicht und kann einen schwarzen Bildschirm nicht verhindern: siehe die PS5-Lösung oben.
- Nur mit einer Box und einem 32-Zoll-TV getestet.

## Dank

Basiert auf [vevsvevs/action-hdmi-syncbox](https://github.com/vevsvevs/action-hdmi-syncbox), das wiederum auf der Arbeit von [matiserv](https://github.com/matiserv/action-hdmi-sync-box) aufbaut. MIT-Lizenz, siehe [LICENSE](LICENSE).
Unabhängiges Projekt, ohne Verbindung zu Action, LSC oder Sony.
