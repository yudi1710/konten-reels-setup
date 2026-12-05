#!/bin/bash
# foto -> halftone koran (raster 45 derajat). bash tools/halftone.sh nama.jpg [sel]
FF="$HOME/.claude/skills/reel-dokumenter/engine/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe"
cd "$(dirname "$0")/.."
f="$1"; S="${2:-7}"; o="assets/ht_${f%.*}.png"
E="st(0,(X+Y)*0.7071);st(1,(Y-X)*0.7071);st(2,floor(ld(0)/$S)*$S+$S/2);st(3,floor(ld(1)/$S)*$S+$S/2);st(4,(ld(2)-ld(3))*0.7071);st(5,(ld(2)+ld(3))*0.7071);st(6,hypot(ld(0)-ld(2),ld(1)-ld(3)));st(7,$S*0.74*sqrt(1-lum(clip(ld(4),0,W-1),clip(ld(5),0,H-1))/255));236-206*clip(ld(7)-ld(6)+0.5,0,1)"
"$FF" -hide_banner -loglevel error -y -filter_threads 1 -i "assets/$f" -vf "scale=1200:-2,format=gray,eq=contrast=1.1:gamma=1.35,geq=lum='$E'" "$o" && echo "ok $o"
