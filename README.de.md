# LED TV

[Français](README.md) · [English](README.en.md) · [Español](README.es.md) · Deutsch

[![Tests](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml/badge.svg)](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml)

Eine einfache Web-App auf Französisch, Englisch, Spanisch und Deutsch für die **Action / LSC HDMI Sync Box (3225765, Chip BK7238)**.
Die LEDs hinter dem TV folgen den Farben am Bildrand. Die App läuft in der Box: kein Konto, keine Cloud.

![Die App: Steuerung, Position und Optionen](docs/appli-de.png)

## Funktionen

- **Dem Bild folgen**, feste Farbe, 10 Effekte, Stimmungen und Timer
- **HDR**: Farbumrechnung, einstellbarer Kontrast, Modus Auto, HDR oder SDR. Auto schätzt anhand des Bildes und kann falsch liegen
- **Größe auf den Zentimeter**, Kabel links oder rechts, Montageanleitung und farbige Markierungen
- **HDMI-Ausfälle**: Die LEDs behalten das letzte Bild, statt zu flackern
- **Standby**, wenn die Konsole ausgeht, danach geht es von selbst weiter
- **Diagnose**: WLAN, Signal, Ausfälle und ein Hinweis, wenn das Bild nicht zum gewählten HDR-Modus passt
- **4 Sprachen**: Die Sprache des Handys wird automatisch gewählt und lässt sich unter Optionen ändern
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

**Sicherheit:** Die Seite hat kein Passwort. Lass die Box in deinem Netzwerk und mache sie nicht aus dem Internet erreichbar.

## Tests

```sh
tests/lancer.sh
```

Größen, Reihenfolge der Blöcke, Timer, Standby, Ausfälle, Leistung, Sicherungen und Übersetzungen werden am PC geprüft (g++ und Node.js).

## Grenzen

- Die Box liefert 10 Bilder mit 16 × 16 Punkten pro Sekunde: Eine leichte Verzögerung ist normal.
- Sie meldet nicht, ob das Bild HDR ist.
- Die App steuert den Weg des Bildes zum TV nicht und kann einen schwarzen Bildschirm nicht verhindern. Nutze auf beiden Seiten der Box kurze HDMI-Kabel.
- Nur mit einer Box und einem 32-Zoll-TV getestet.

## Dank

Basiert auf [vevsvevs/action-hdmi-syncbox](https://github.com/vevsvevs/action-hdmi-syncbox), das wiederum auf der Arbeit von [matiserv](https://github.com/matiserv/action-hdmi-sync-box) aufbaut. MIT-Lizenz, siehe [LICENSE](LICENSE).
Unabhängiges Projekt, ohne Verbindung zu Action, LSC oder Sony.
