#!/usr/bin/env python3
"""Fenetre de l'appli LED TV : le vrai boitier s'il repond, sinon la demo."""
import os, subprocess, sys, threading, time, urllib.request
import gi
gi.require_version("Gtk", "4.0")
gi.require_version("WebKit", "6.0")
from gi.repository import Gio, GLib, Gtk, WebKit

ID = "io.github.majinzizou.LedTv"
ICI = os.path.dirname(os.path.abspath(__file__))
BOITIER, DEMO = "http://hdmi-syncbox.local/", "http://127.0.0.1:8088/"
DONNEES = os.path.join(GLib.get_user_data_dir(), "led-tv")


def repond(url, delai):
    try:
        with urllib.request.urlopen(url, timeout=delai) as r:
            return b"esp-app" in r.read(4096)
    except (OSError, ValueError):
        return False


def adresse():
    if repond(BOITIER, 3):
        return BOITIER
    if not repond(DEMO, 1):
        subprocess.Popen([sys.executable, os.path.join(ICI, "simulateur.py"), "8088"], start_new_session=True,
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            if repond(DEMO, 1):
                break
            time.sleep(0.1)
    return DEMO


class Appli(Gtk.Application):
    def __init__(self):
        super().__init__(application_id=ID, flags=Gio.ApplicationFlags.DEFAULT_FLAGS)
        self.fen = None

    def do_activate(self):
        if self.fen:
            self.fen.present()
            return
        session = WebKit.NetworkSession.new(DONNEES, os.path.join(GLib.get_user_cache_dir(), "led-tv"))
        session.connect("download-started", self.telecharge)
        self.vue = WebKit.WebView(network_session=session)
        self.vue.connect("load-failed", self.echec)
        self.vue.connect("context-menu", lambda *a: True)
        self.fen = Gtk.ApplicationWindow(application=self, title="LED TV", default_width=460, default_height=900)
        self.fen.set_size_request(340, 480)
        self.fen.set_child(self.vue)
        self.fen.connect("close-request", lambda *a: self.quit())
        self.fen.present()
        self.cherche()

    def cherche(self):
        threading.Thread(target=lambda: GLib.idle_add(self.vue.load_uri, adresse()), daemon=True).start()
        return False

    def echec(self, _vue, _moment, _url, err):
        # Un telechargement ou un rechargement interrompt la page sans que le boitier soit perdu.
        if err.matches(WebKit.NetworkError.quark(), WebKit.NetworkError.CANCELLED) or \
                err.matches(WebKit.PolicyError.quark(), WebKit.PolicyError.FRAME_LOAD_INTERRUPTED_BY_POLICY_CHANGE):
            return True
        GLib.timeout_add(2000, self.cherche)
        return False

    def telecharge(self, _session, dl):
        def ou(d, nom):
            dossier = GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOWNLOAD) or os.path.expanduser("~")
            base, ext = os.path.splitext(os.path.basename(nom) or "led-tv-reglages.json")
            chemin, n = os.path.join(dossier, base + ext), 1
            while os.path.exists(chemin):
                chemin, n = os.path.join(dossier, f"{base}-{n}{ext}"), n + 1
            d.set_destination(chemin)
            return True
        dl.connect("decide-destination", ou)


if __name__ == "__main__":
    GLib.set_prgname(ID)
    GLib.set_application_name("LED TV")
    sys.exit(Appli().run(sys.argv))
