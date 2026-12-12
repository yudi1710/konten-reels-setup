#!/bin/bash
# tunggu antrean utama selesai, lalu buat ulang segmen yang gagal dengan cara dipecah
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
OUT="$1"
until grep -q SELESAI "$OUT"; do sleep 15; done
[ -s assets/vo/s10.wav ] || bash tools/split-gen.sh s10 "So the thirteenth loaf was not a gift," "and not a safety net." "It was a paycheck."
[ -s assets/vo/s11.wav ] || bash tools/split-gen.sh s11 "That is the real baker's dozen."
[ -s assets/vo/s12.wav ] || bash tools/split-gen.sh s12 "Twelve or thirteen?" "Which dozen would you take?" "Comment twelve or thirteen," "and follow for part thirteen."
echo SEMUA_SELESAI
