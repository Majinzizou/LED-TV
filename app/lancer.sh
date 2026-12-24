#!/usr/bin/env bash
# Ouvre l'appli LED TV dans sa propre fenetre.
exec python3 "$(cd "$(dirname "$0")" && pwd)/fenetre.py"
