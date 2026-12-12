#!/bin/bash
# render master -> encode akhir -> raea check -> out/final.mp4
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"; FF="$HOME/.claude/skills/reel-dokumenter/engine/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
raea render compositions/jinglebells.tsx -o out/jinglebells.mp4 --quality master 2>&1 | grep "raea render"
"$FF" -hide_banner -loglevel error -y -i out/jinglebells.mp4 -vf "noise=c0s=4:c0f=t" -c:v libx264 -crf 21 -preset slow -aq-mode 3 -aq-strength 1.4 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/final.mp4 || exit 1
raea check out/final.mp4 --manifest out/jinglebells.render.json --platform reels 2>&1 | grep -E "^(error|warn|ok loud)|raea check"
echo BERES
