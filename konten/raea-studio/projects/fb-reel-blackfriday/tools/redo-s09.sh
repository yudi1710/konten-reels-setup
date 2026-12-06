#!/bin/bash
# tunggu antrean utama selesai, lalu buat ulang s09 dengan kalimat baru
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
until [ -s assets/vo/s12.wav ]; do sleep 15; done
sleep 5; rm -f assets/vo/s09.wav assets/vo/s09.words.json
bash tools/clone-vo.sh
