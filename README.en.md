# LED TV

[Français](README.md) · English · [Español](README.es.md) · [Deutsch](README.de.md)

[![Tests](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml/badge.svg)](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml)

A simple web app in French, English, Spanish and German for the **Action / LSC HDMI Sync Box (3225765, BK7238 chip)**.
The LEDs behind the TV follow the colours at the edge of the picture. The app runs inside the box: no account, no cloud.

![The app: control, placement and settings](docs/appli-en.png)

## Features

- **Screen following**, fixed colour, 10 effects, moods and a sleep timer
- **HDR**: colour conversion, adjustable contrast, Auto, HDR or SDR mode. Auto guesses from the picture and can be wrong
- **Size to the centimetre**, cable on the left or right, fitting guide and colour markers
- **HDMI cuts**: the LEDs keep the last picture instead of flashing
- **Standby** when the console turns off, then back on by itself
- **Diagnostics**: Wi-Fi, signal, cuts, and a warning when the picture does not match the chosen HDR mode
- **4 languages**: the phone's language is picked automatically and can be changed in Settings
- **Undo**, backup and restore, commands for Siri (Shortcuts)

## Try it without the box

You only need Python 3:

```sh
python3 app/simulateur.py 8088
```

Then open <http://127.0.0.1:8088>.

## Install

> [!WARNING]
> You replace the original firmware at your own risk. The LSC app will stop working and there is no easy way back.

1. Copy `secrets.example.yaml` to `secrets.yaml` and fill it in.
2. Build with [ESPHome](https://esphome.io): `esphome compile hdmi_syncbox.yaml`
3. For the first install, follow the instructions of the [original project](https://github.com/vevsvevs/action-hdmi-syncbox).
4. After that, `outils/mise-a-jour.sh` builds and sends new versions over Wi-Fi (Linux with Podman). Its messages are in French.

The app is then at <http://hdmi-syncbox.local>. On iPhone: Share > Add to Home Screen.

**Security:** the page has no password. Keep the box on your own network and do not expose it to the Internet.

## Tests

```sh
tests/lancer.sh
```

Sizes, block order, timer, standby, cuts, power, backups and translations are checked on a PC (g++ and Node.js).

## Limits

- The box provides 10 pictures of 16 × 16 pixels per second: a slight delay is normal.
- It does not say whether the picture is HDR.
- The app does not control the HDMI path to the TV, so it cannot prevent a black screen. Use short HDMI cables on both sides of the box.
- Tested on a single box, with a 32-inch TV.

## Credits

Based on [vevsvevs/action-hdmi-syncbox](https://github.com/vevsvevs/action-hdmi-syncbox), itself built on the work of [matiserv](https://github.com/matiserv/action-hdmi-sync-box). MIT licence, see [LICENSE](LICENSE).
Independent project, not affiliated with Action, LSC or Sony.
