#!/usr/bin/env python3
"""Fabrique app.js, que le boitier sert, a partir des morceaux de src/ mis bout a bout dans l'ordre des noms.

--verifier : ne change rien, et rate si app.js n'est pas a jour ou s'il est devenu trop gros pour le boitier.
"""
import glob, gzip, os, re, sys

ICI = os.path.dirname(os.path.abspath(__file__))
LIMITE = 56 * 1024  # Compresse, comme dans le boitier.


def assembler():
    morceaux = sorted(glob.glob(os.path.join(ICI, "src", "*.js")))
    texte = "".join(open(f, encoding="utf-8").read() for f in morceaux)
    texte = re.sub(r"^[ \t]*//.*\n", "", texte, flags=re.M)  # Les commentaires restent dans src/.
    return "// Fabrique par assembler.py : modifier src/, pas ce fichier.\n" + texte


if __name__ == "__main__":
    texte, f = assembler(), os.path.join(ICI, "app.js")
    poids = len(gzip.compress(texte.encode(), 9))
    if "--verifier" not in sys.argv:
        with open(f, "w", encoding="utf-8") as s:
            s.write(texte)
    elif open(f, encoding="utf-8").read() != texte:
        sys.exit("❌ app.js n'est pas à jour : lance python3 app/assembler.py")
    if poids > LIMITE:
        sys.exit(f"❌ Appli trop grosse pour le boîtier : {poids} octets compressés, maximum {LIMITE}.")
    print(f"appli : {poids} octets compressés sur {LIMITE}")
