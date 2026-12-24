#!/usr/bin/env bash
# Tests automatiques sur PC, sans toucher au boitier.
cd "$(dirname "$0")" || exit 1; mkdir -p build
awk '/^void SyncBox::build_sequence_\(\) \{/{p=1} p{print} p&&/^\}/{exit}' ../components/hdmi_syncbox/hdmi_syncbox.cpp > build/sequence.inc
g++ -std=c++20 -O2 -Wall -Wno-misleading-indentation -D_GLIBCXX_ASSERTIONS firmware.cpp -o build/firmware && ./build/firmware && node app.mjs && echo "✅ Tout passe." || { echo "❌ Un test a raté."; exit 1; }
