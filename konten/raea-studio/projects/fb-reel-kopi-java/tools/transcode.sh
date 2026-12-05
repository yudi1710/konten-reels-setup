#!/bin/bash
# footage Mixkit -> assets/ (lebar maks 1280, 14 detik, tanpa suara, H.264)
FF="$HOME/.claude/skills/reel-dokumenter/engine/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
cd "$(dirname "$0")/.."
for f in dl/footage/*.mp4; do
  o="assets/$(basename "$f")"; [ -f "$o" ] && continue
  "$FF" -hide_banner -loglevel error -y -i "$f" -t 14 -an -vf "scale='min(1280,iw)':-2,fps=30" -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p "$o" && echo "ok $o"
done
