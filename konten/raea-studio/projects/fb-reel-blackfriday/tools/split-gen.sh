#!/bin/bash
# Buat ulang satu segmen dalam potongan pendek (kalau segmen panjang gagal karena batas 600 dtk), lalu sambung jadi assets/vo/<id>.wav.
# bash tools/split-gen.sh s10 "So the thirteenth loaf was not a gift," "and not a safety net." "It was a paycheck."
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
id=$1; shift; REFTXT=$(node -e "console.log(require('./script.json').ref_text)")
FF="$HOME/.claude/skills/reel-dokumenter/engine/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
n=0; list=""
for part in "$@"; do
  n=$((n+1)); f="assets/vo/${id}_p$n.wav"
  if [ ! -s "$f" ]; then
    for try in 1 2; do
      code=$(curl -s -m 1500 -X POST http://127.0.0.1:3900/generate --form-string "text=$part" --form-string "engine=omnivoice" --form-string "language=en" \
        -F "ref_audio=@assets/ref-yudi.wav;type=audio/wav" --form-string "ref_text=$REFTXT" --form-string "seed=1710" --form-string "num_step=48" \
        --form-string "guidance_scale=2.2" --form-string "speed=1.05" -o "$f.tmp" -w "%{http_code}")
      [ "$code" = "200" ] && { mv "$f.tmp" "$f"; echo "ok ${id}_p$n $(date +%H:%M)"; break; }
      echo "GAGAL ${id}_p$n HTTP $code (coba $try)"
    done
  fi
  [ -s "$f" ] || { echo "BERHENTI $id"; exit 1; }
done
# sambung dengan jeda 0,18 dtk
args=(); flt=""; for k in $(seq 1 $n); do args+=(-i "assets/vo/${id}_p$k.wav"); flt="$flt[$((k-1)):a]aresample=24000,aformat=channel_layouts=mono[a$k];"; done
cat=""; for k in $(seq 1 $n); do cat="$cat[a$k]"; [ $k -lt $n ] && { flt="${flt}anullsrc=r=24000:cl=mono,atrim=0:0.18[g$k];"; cat="$cat[g$k]"; }; done
"$FF" -hide_banner -loglevel error -y "${args[@]}" -filter_complex "${flt}${cat}concat=n=$((2*n-1)):v=0:a=1[o]" -map "[o]" "assets/vo/$id.wav" && echo "sambung $id ok"
