#!/usr/bin/env python3
"""Faux boitier : memes adresses et memes reponses que le firmware, sans aucune LED."""
import json, os, queue, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

from assembler import assembler

ICI = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8088
INDEX = ('<!DOCTYPE html><html><head><meta charset=UTF-8><link rel=icon href=data:></head><body>'
         '<script type=module src=/0.js></script><esp-app></esp-app></body></html>')
EFFETS = ["None", "Ambilight", "Rainbow", "Rainbow fast", "Color wipe", "Scan", "Twinkle", "Random twinkle",
          "Fireworks", "Flicker", "Breathing", "Wave", "Placement test", "Standby", "Loading", "Paint", "Police", "Aurora", "Storm", "Comet"]
NUM = {"Paint speed": (5, 1, 9), "Schedule on": (1140, 0, 1439), "Schedule off": (1410, 0, 1439), "Test colour": (0, 0, 5), "Color: gamma B": (1, .6, 2.5),
       **{f"Color: mix {a} into {b}": (0, 0, 40) for a, b in ("RG", "RB", "GR", "GB", "BR", "BG")},
       "Ambilight brightness": (100, 1, 100), "Ambilight power": (100, 50, 300), "Night level": (0, 0, 100), "Night start": (1320, 0, 1439), "Night end": (420, 0, 1439), "Ambilight smoothing": (0, 0, 500), "Color: saturation": (1.5, .5, 2.5), "HDMI: sampling depth": (2, 1, 8),
       "Color: white balance R": (1, .5, 1.5), "Color: white balance G": (1, .5, 1.5),
       "Color: white balance B": (.85, .5, 1.5), **{f"Wall {n}": (100, 30, 100) for n in ("sides R", "sides G", "sides B", "top level")}, "Layout width": (71, 20, 160), "Layout height": (40, 12, 95),
       "Layout start": (0, -30, 60), "Layout strip length": (260, 200, 320), "Layout zones off A": (0, 0, 16383),
       "Layout zones off B": (0, 0, 16383), "Auto off delay": (5, 0, 60), "Sleep timer": (0, 0, 240),
       "Test block": (0, 0, 30), "Standby level": (0, 0, 40), "Standby hue": (25, 0, 359), "HDR reference white": (203, 80, 400), "HDR saturation": (1.1, .5, 2.5), "HDR contrast": (1.2, 1, 2)}
MINUTE = float(os.environ.get("MINUTE", 60))  # secondes par minute simulee
etat = {"light/TV Backlight": {"state": "ON", "effect": "Ambilight", "color_mode": "rgb", "brightness": 255,
                               "color": {"r": 255, "g": 255, "b": 255}},
        "select/HDR mode": {"state": "Auto", "value": "Auto"},
        "select/Paint motion": {"state": "Still", "value": "Still"},
        "text/Paint colours": {"state": "", "value": ""},
        "binary_sensor/HDR picture": {"state": "OFF", "value": False},
        "select/Ambilight profile": {"state": "Game", "value": "Game"},
        **{f"switch/{n}": {"state": "ON" if n != "Schedule" else "OFF", "value": n != "Schedule"} for n in ("Ambilight auto power", "Ambilight steady", "Schedule")},
        "switch/Ambilight auto settings": {"state": "ON", "value": True},
        "switch/Layout cable right": {"state": "OFF", "value": False},
        "sensor/WiFi signal": {"state": "-58 dBm", "value": -58}, "sensor/Free memory": {"state": "92 kB", "value": 92},
        "sensor/Picture cuts": {"state": "0", "value": 0},
        "text_sensor/Follow delay": {"state": "300 pictures, mean 2.6 ms, max 9.1 ms, loop 11.0 ms"},
        "text_sensor/Picture stats": {"state": "peak 240,235,230 vivid 200,40,30 looks SDR, auto SDR"},
        "text_sensor/Clock": {"state": time.strftime("%H:%M")},
        "sensor/Input FPS": {"state": "10.0 fps", "value": 10},
        "binary_sensor/HDMI signal": {"state": "ON", "value": True},
        **{f"number/{k}": {"value": str(v[0]), "state": str(v[0])} for k, v in NUM.items()}}
avant = {"state": "ON", "effect": "Ambilight"}  # affichage avant le test de placement
ambiances = [b""]  # partagees par tous les appareils, comme led_local dans le boitier
verrou, clients, vu = threading.Lock(), set(), time.time()


def change(ident, **v):
    etat[ident].update(v)
    msg = json.dumps({"id": ident, **etat[ident]})
    for q in list(clients):
        q.put(msg)


def horloge():
    """Minuterie et extinction automatique, comme le bloc interval du firmware."""
    vide, coupe, fin, affiche = 0, False, 0, 0
    while True:
        time.sleep(MINUTE / 60)
        with verrou:
            lum, image = etat["light/TV Backlight"], etat["binary_sensor/HDMI signal"]["value"]
            allume = lum["state"] == "ON"
            coupe = coupe and not allume
            t = int(float(etat["number/Sleep timer"]["value"]))
            if t != affiche:
                fin, affiche = t * 60, t
            if fin > 0:
                fin -= 1
                reste = (fin + 59) // 60 if allume else 0
                if reste != affiche:
                    affiche = reste
                    change("number/Sleep timer", value=str(reste), state=str(reste))
                if not reste:
                    fin = 0
                    change("light/TV Backlight", state="OFF")
                    continue
            delai = float(etat["number/Auto off delay"]["value"]) * 60
            vide = vide + 1 if allume and lum["effect"] == "Ambilight" and not image and delai else 0
            if delai and vide >= delai:
                vide = 0
                if float(etat["number/Standby level"]["value"]):
                    change("light/TV Backlight", effect="Standby")
                else:
                    coupe = True
                    change("light/TV Backlight", state="OFF")
            elif image and (allume and lum["effect"] == "Standby" or not allume and coupe):
                coupe = False
                change("light/TV Backlight", state="ON", effect="Ambilight")
                plein()


def plein(lum=True):  # comme le boitier : 100 %, et les meilleurs reglages si « Automatiques » est choisi
    if lum:
        change("number/Ambilight brightness", value="100", state="100")
    if etat["switch/Ambilight auto settings"]["value"]:
        p = etat["select/Ambilight profile"]["state"]
        film = p == "Film" or p == "Auto" and not etat["binary_sensor/HDR picture"]["value"]
        for n in ("Ambilight auto power", "Ambilight steady"):
            change("switch/" + n, state="ON", value=True)
        for n, v in (("Ambilight power", 100 if film else 130), ("Ambilight smoothing", 45 if film else 0), ("Color: saturation", 1.3 if film else 1.5), ("HDR reference white", 100), ("HDR saturation", 1 if film else 1.2),
                     ("HDR contrast", 1), ("HDMI: inner fill", 10), ("HDMI: dim on dark center", 0), ("HDMI: sampling depth", 2)):
            if "number/" + n in etat:
                change("number/" + n, value=str(v), state=str(v))


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def rep(self, code, corps=b"", typ="text/plain"):
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Content-Length", str(len(corps)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corps)

    def do_GET(self):
        global vu
        p = unquote(urlsplit(self.path).path)
        if p == "/":
            return self.rep(200, INDEX.encode(), "text/html")
        if p == "/0.js":
            return self.rep(200, assembler().encode(), "text/javascript")
        if p == "/moods":
            return self.rep(200, ambiances[0], "application/json")
        if p[1:] in etat:
            return self.rep(200, json.dumps({"id": p[1:], **etat[p[1:]]}).encode(), "application/json")
        if p != "/events":
            return self.rep(404)
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        q = queue.Queue()
        with verrou:
            for i, v in etat.items():
                q.put(json.dumps({"id": i, **v}))
            clients.add(q)
        try:
            self.wfile.write(b'event: ping\ndata: {"title":"Simulateur","uptime":%d}\n\n' % 9e6)
            while True:
                try:
                    self.wfile.write(f"event: state\ndata: {q.get(timeout=5)}\n\n".encode())
                except queue.Empty:
                    self.wfile.write(b"event: ping\ndata: \n\n")
        except OSError:
            pass
        finally:
            clients.discard(q)
            vu = time.time()

    def do_POST(self):
        u = urlsplit(self.path)
        corps = self.rfile.read(min(int(self.headers.get("Content-Length") or 0), 4000))
        if u.path == "/moods":
            if not self.headers.get("X-Led"):
                return self.rep(403)
            if len(corps) > 3000 or not (corps.startswith(b"[") and corps.endswith(b"]") and len(corps) > 1):
                return self.rep(400)
            ambiances[0] = corps
            return self.rep(200)
        ident, _, action = unquote(u.path)[1:].rpartition("/")
        a = {k: v[0] for k, v in parse_qs(u.query).items()}
        if u.path == "/demo/signal":
            with verrou:
                v = not etat["binary_sensor/HDMI signal"]["value"]
                change("binary_sensor/HDMI signal", state="ON" if v else "OFF", value=v)
            return self.rep(200)
        if u.path == "/demo/coupures":
            with verrou:
                change("sensor/Picture cuts", state="9999", value=9999)  # Allume depuis 100 jours ici.
            return self.rep(200)
        if u.path == "/demo/hdr":
            with verrou:
                v = not etat["binary_sensor/HDR picture"]["value"]
                change("binary_sensor/HDR picture", state="ON" if v else "OFF", value=v)
                if etat["select/Ambilight profile"]["state"] == "Auto":
                    plein(False)
            return self.rep(200)
        if ident not in etat:
            return self.rep(404)
        with verrou:
            if ident.startswith("number/") and action == "set":
                _, mini, maxi = NUM[ident[7:]]
                v = float(a["value"])
                if ident == "number/Test block" and v >= 30:
                    if etat["light/TV Backlight"]["effect"] == "Placement test":
                        change("light/TV Backlight", **avant)
                        if avant["effect"] == "Ambilight" and avant["state"] == "ON":
                            plein()
                elif mini <= v <= maxi:
                    change(ident, value=f"{v:.10g}", state=f"{v:.10g}")
            elif ident == "select/Ambilight profile" and action == "set" and a.get("option") in ("Game", "Film", "Auto"):
                change(ident, state=a["option"], value=a["option"])
                if etat["switch/Ambilight auto settings"]["value"]:
                    plein()
            elif ident == "select/Paint motion" and action == "set" and a.get("option") in ("Still", "Spin", "Breathe", "Twinkle"):
                change(ident, state=a["option"], value=a["option"])
            elif ident.startswith("text/") and action == "set" and len(a.get("value", "")) <= 168:
                change(ident, state=a.get("value", ""), value=a.get("value", ""))
            elif ident == "select/HDR mode" and action == "set" and a.get("option") in ("Auto", "HDR", "SDR"):
                change(ident, state=a["option"], value=a["option"])
                if a["option"] != "Auto":
                    change("binary_sensor/HDR picture", state="ON" if a["option"] == "HDR" else "OFF", value=a["option"] == "HDR")
            elif ident.startswith("switch/") and action in ("turn_on", "turn_off"):
                change(ident, state="ON" if action == "turn_on" else "OFF", value=action == "turn_on")
                if ident == "switch/Ambilight auto settings" and action == "turn_on":
                    plein()
            elif ident.startswith("light/") and action == "turn_off":
                change(ident, state="OFF")
            elif ident.startswith("light/") and action == "turn_on":
                n = {"state": "ON"}
                if a.get("effect") in EFFETS:
                    n["effect"] = a["effect"]
                if "brightness" in a:
                    n["brightness"] = int(float(a["brightness"]))
                if "r" in a:
                    n["color"] = {c: int(a[c]) for c in "rgb"}
                if n.get("effect") == "Placement test" and etat[ident]["effect"] != "Placement test":
                    avant.update({k: etat[ident][k] for k in ("state", "effect")})
                    if avant["effect"] == "Standby":
                        avant["effect"] = "Ambilight"
                depart = "effect" in n or etat[ident]["state"] == "OFF"
                change(ident, **n)
                if depart and etat[ident]["effect"] == "Ambilight":
                    plein()
            else:
                return self.rep(404)
        self.rep(200)


s = ThreadingHTTPServer(("127.0.0.1", PORT), H)
s.daemon_threads = True


def veille():  # s'arrete tout seul 2 min apres la fermeture de l'appli
    while clients or time.time() - vu < 120:
        time.sleep(5)
    s.shutdown()


threading.Thread(target=veille, daemon=True).start()
threading.Thread(target=horloge, daemon=True).start()
s.serve_forever()
