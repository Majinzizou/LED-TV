#!/usr/bin/env bash
# Tests automatiques sur PC, sans toucher au boitier.
cd "$(dirname "$0")" || exit 1; mkdir -p build
c=../components/hdmi_syncbox/hdmi_syncbox.cpp; t="$(mktemp -d)"
extrait() { for f in "$@"; do awk -v f="SyncBox::$f(" 'index($0,f)&&/\{$/&&!/^ /{p=1} p{print} p&&/^\}/{exit}' $c; done; }
extrait build_sequence_ > build/sequence.inc
extrait build_sequence_ rebuild_lut_ apply_color_tuning_ update_crop_ cell_range_ inner_range_ process_frame_ > build/image.inc
sed -nE '/^static const (uint8_t|float|int) (LUM_|CROP_|HDR_|MIX_)/p' $c | cat - build/image.inc > build/x && mv build/x build/image.inc
o="-std=c++20 -O2 -Wall -Wno-misleading-indentation -Wno-unused-function -D_GLIBCXX_ASSERTIONS ${SURVEILLE:-}"
( python3 ../app/assembler.py --verifier ) > "$t/1" 2>&1 & a=$!
( g++ $o image.cpp -o build/image && ./build/image ) > "$t/2" 2>&1 & b=$!
( g++ $o firmware.cpp -o build/firmware && ./build/firmware && { [ -n "${SANS_APPLI:-}" ] || node app.mjs; } ) > "$t/3" 2>&1 & d=$!
r=0; wait $a || [ -n "${SANS_APPLI:-}" ] || r=1; wait $b || r=1; wait $d || r=1
cat "$t"/?; [ $r = 0 ] && echo "✅ Tout passe." || echo "❌ Un test a raté."; exit $r
