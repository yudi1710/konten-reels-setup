#!/bin/bash
# render master -> encode akhir -> raea check -> out/final.mp4
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"; FF="$HOME/.claude/skills/reel-dokumenter/engine/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
raea render compositions/bakersdozen.tsx -o out/bakersdozen.mp4 --quality master 2>&1 | grep "raea render"
"$FF" -hide_banner -loglevel error -y -i out/bakersdozen.mp4 -vf "noise=c0s=4:c0f=t" -c:v libx264 -crf 21 -preset slow -aq-mode 3 -aq-strength 1.4 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/final.mp4 || exit 1
raea check out/final.mp4 --manifest out/bakersdozen.render.json --platform reels 2>&1 | grep -E "^(error|warn|ok loud)|raea check"
for t in 7 16 25; do "$FF" -hide_banner -loglevel error -y -ss $t -i out/final.mp4 -frames:v 1 -vf scale=405:-2 sheet/l$t.png; done
"$FF" -hide_banner -loglevel error -y -i sheet/l7.png -i sheet/l16.png -i sheet/l25.png -filter_complex hstack=3 sheet/label.jpg; echo BERES
