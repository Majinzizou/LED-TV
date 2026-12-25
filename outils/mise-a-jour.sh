#!/usr/bin/env bash
# Compile puis met le boitier a jour par le Wi-Fi.
projet="$(cd "$(dirname "$0")/.." && pwd)"; cd "$projet" || exit 1
[ -f secrets.yaml ] || { echo "❌ secrets.yaml manque : copie secrets.example.yaml et remplis-le."; exit 1; }
mkdir -p .cache-esphome; python3 app/assembler.py || exit 1
p() { podman run --rm --security-opt label=disable -v "$projet":/config -v "$projet/.cache-esphome":/cache ghcr.io/esphome/esphome:latest "$@"; }
p compile hdmi_syncbox.yaml > outils/compilation.log 2>&1 || { echo "❌ Compilation ratée, voir outils/compilation.log"; exit 1; }
plein="$(grep -aoP "Flash:.*?\K[0-9]+(?=\.[0-9]+%)" outils/compilation.log | tail -1)"; echo "stockage du boîtier : ${plein:-?} %"
[ "${plein:-0}" -lt 90 ] || { echo "❌ Boîtier plein à $plein % : il faut alléger avant d’ajouter."; exit 1; }
[ "${1:-}" = --verifier ] && { echo "✅ Compilé, rien envoyé."; exit 0; }
ip="$(getent hosts hdmi-syncbox.local | awk '{print $1; exit}')"
[ -n "$ip" ] || { echo "❌ Boîtier introuvable sur le Wi-Fi."; exit 1; }
p upload hdmi_syncbox.yaml --device "$ip" > outils/envoi.log 2>&1 || { tail -5 outils/envoi.log; echo "❌ Envoi raté : le boîtier garde l’ancienne version."; exit 1; }
echo "✅ Boîtier mis à jour."
