# LED TV

[Français](README.md) · English · [Español](README.es.md) · [Deutsch](README.de.md)

[![Tests](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml/badge.svg)](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml)

A simple web app in French, English, Spanish and German for the **Action / LSC HDMI Sync Box (3225765, BK7238 chip)**.
The LEDs behind the TV follow the colours at the edge of the picture. The app runs inside the box: no account, no cloud.

![The app: control, placement and settings](docs/appli-en.png)

## Features

- **Screen following**, fixed colour, 15 effects, moods and a sleep timer
- **HDR**: colour conversion, adjustable contrast, Auto, HDR or SDR mode. Auto guesses from the picture and can be wrong
- **Size to the centimetre**, cable on the left or right, fitting guide and colour markers
- **HDMI cuts**: the LEDs keep the last picture instead of flashing
- **Standby** when the console turns off, then back on by itself
- **Diagnostics**: Wi-Fi, signal, cuts, and a warning when the picture does not match the chosen HDR mode
- **4 languages**: the phone's language is picked automatically and can be changed in Settings
- **Automatic settings**: the best settings come back each time you switch to screen following, or “Mine” to keep your own
- **10 ready-made moods**: Game, Movie, Sport, Night, Reading, Relax, Fireplace, Ocean, Stars and Party, plus 12 of your own
- **Paint block by block**: one colour per block, with your finger on the TV drawing, and save it as a mood
- **Moving drawings**: they spin, breathe or twinkle at the speed you like; automatic gradient and 8 ready-made drawings
- **New version notice**: the app reads one small file on GitHub once a day (can be turned off), nothing installs by itself
- **Loading bar on the LEDs** during an update: blue, green at the end, red if it fails
- **Game and Movie profiles**: the chosen profile comes back each time you switch to screen following
- **Adjust the colours**: white, grey, red, green and blue, by comparing the wall with the phone
- **Automatic power** and **anti-flicker**, without delaying big changes
- **Schedule**: turn on and off at set times
- **Follow power**: boosts the LEDs from 50 to 300% without changing the hues
- **Night**: dimmer light between two times you choose
- **Moods shared** between all your devices
- **Home network only**: the box refuses visitors from the Internet or another network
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

**Security:** the page has no password. It only answers devices on the same network (Wi-Fi or cable), so anyone connected to that network can control the LEDs.

Night uses Paris time: change `timezone` at the top of `hdmi_syncbox.yaml` if you live elsewhere.

## Tests

```sh
tests/lancer.sh
```

Sizes, block order, timer, standby, cuts, power, backups and translations are checked on a PC (g++ and Node.js).

## Black screen on PS5 when launching a game

**The problem:** the screen goes black for a few seconds, often twice, when you launch a game or an app. Never in the middle of a game, and never with the PS5 plugged straight into the TV.

**What fixed it here:** forcing the PS5 to HDCP 1.4.

1. Turn the PS5 off completely (not rest mode).
2. Hold the power button until the **second beep** (about 7 seconds): this is safe mode.
3. Connect the controller with its USB cable and press the PS button.
4. Choose **Change Video Output**, then **Change HDCP Mode**, then **HDCP 1.4 Only**.
5. Restart the PS5.

> [!CAUTION]
> In this menu, do not choose the reset or reinstall options: they can erase your data.

- **Netflix works** on the PS5 with HDCP 1.4 (tested here). Other streaming apps are untested: [one person](<https://www.resetera.com/threads/do-you-enable-hdcp-on-your-ps5.1353832/>) reports a refusal. 4K is normally not possible there. If an app refuses to start, use the TV's own app, or switch back.
- **To switch back:** same menu, choose **Automatic**.
- **Likely cause, not proven:** the box accepts HDCP 2.2 but this TV does not, so the protection is renegotiated at every launch.
- **If that is not enough:** try short HDMI cables on both sides of the box.

Tested with a single PS5 and an HDMI 1.4 TV, in 1080p HDR.

## Limits

- The box provides 10 pictures of 16 × 16 pixels per second: a slight delay is normal.
- It does not say whether the picture is HDR.
- The app does not control the HDMI path to the TV, so it cannot prevent a black screen: see the PS5 fix above.
- Tested on a single box, with a 32-inch TV.

## Credits

Based on [vevsvevs/action-hdmi-syncbox](https://github.com/vevsvevs/action-hdmi-syncbox), itself built on the work of [matiserv](https://github.com/matiserv/action-hdmi-sync-box). MIT licence, see [LICENSE](LICENSE).
Independent project, not affiliated with Action, LSC or Sony.
