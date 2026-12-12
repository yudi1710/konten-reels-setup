#!/usr/bin/env bash
# Salin kode, skill, memori, dan alat konten dari laptop ini ke repo ini (jalankan di Git Bash sebelum commit/push).
# Media besar (footage, render, video jadi) TIDAK ikut: simpan terpisah (Drive/hard disk).
set -euo pipefail
REPO="$(cd "$(dirname "$0")" && pwd)"
KONTEN="$HOME/Downloads/yaelahyuds konten"
STUDIO="$KONTEN/raea-studio"
SKILLS="$HOME/.claude/skills"
MEM_SRC="${MEM_SRC:-$HOME/.claude/projects/c--Users-Akbar-Riyadi-Downloads-stockbot-stock-bot/memory}"

rm -rf "$REPO/skills" "$REPO/memory" "$REPO/konten"
mkdir -p "$REPO/skills" "$REPO/memory" "$REPO/konten/raea-studio/projects" "$REPO/konten/raea-studio/shared-assets"

# 1. skill Claude untuk konten (raea & video-decompiler dipasang ulang oleh installer raea)
for s in fb-humanize fb-page fb-plan fb-post fb-reel fb-reply fb-research fb-review reel-dokumenter; do
  [ -d "$SKILLS/$s" ] || continue
  mkdir -p "$REPO/skills/$s"
  (cd "$SKILLS/$s" && find . -path ./engine/node_modules -prune -o -type f -print | while read -r f; do mkdir -p "$REPO/skills/$s/$(dirname "$f")"; cp "$f" "$REPO/skills/$s/$f"; done)
done

# 2. memori Claude khusus konten (tanpa catatan kerjaan)
for f in feedback_animasi-halus-ios feedback_footage-sinkron-per-kalimat feedback_kantor-ai-lapor-sejak-awal \
  feedback_reels-70-footage-30-animasi feedback_reels-durasi-2-menit feedback_reels-english-pendek feedback_reels-full-bleed-tanpa-bingkai \
  feedback_reels-penutup-wajib feedback_reels-pola-cta-komen-kata-kunci feedback_video-gaya-baru-tiap-video feedback_tulisan-natural-bukan-ai \
  project_facebook-reels-konten project_reels-monetisasi-ln project_seri-why-is-it-like-that reference_raea-reels reference_voicestudio project_youtube-hidden-whys project_suara-clone-yudi \n  feedback_reels-tanpa-tulisan-episode feedback_reels-hook-berlapis; do
  [ -f "$MEM_SRC/$f.md" ] && cp "$MEM_SRC/$f.md" "$REPO/memory/"
done
# catatan tulisan natural: buang daftar nama project kerja
sed -i 's|User minta semua hasil di semua project (.*) tidak terlihat seperti buatan AI.|User minta semua tulisan (naskah, caption, panduan, pesan) tidak terlihat seperti buatan AI.|' "$REPO/memory/feedback_tulisan-natural-bukan-ai.md"
grep -h -E "^- \[" "$MEM_SRC/MEMORY.md" | while read -r line; do
  file=$(echo "$line" | sed -E 's/.*\(([^)]*)\).*/\1/'); if [ -f "$REPO/memory/$file" ]; then echo "$line"; fi
done > "$REPO/memory/MEMORY.md"

# 3. alat kantor AI, caption, tutorial
mkdir -p "$REPO/konten/kantor-ai"
cp "$KONTEN/kantor-ai/"{lapor.js,server.js,index.html,buka-kantor-ai.bat} "$REPO/konten/kantor-ai/"
[ -d "$KONTEN/youtube-hidden-whys" ] && cp -r "$KONTEN/youtube-hidden-whys" "$REPO/konten/"
cp "$KONTEN/caption-dan-jadwal.txt" "$KONTEN/"TUTORIAL-*.txt "$REPO/konten/" 2>/dev/null || true

# 4. raea-studio: kode tiap project + aset kecil (sfx, font dicatat namanya saja)
cp "$STUDIO/taste.ts" "$STUDIO/.gitattributes" "$REPO/konten/raea-studio/" 2>/dev/null || true
cp -r "$STUDIO/shared" "$REPO/konten/raea-studio/"
GRAIN=""
for p in "$STUDIO"/projects/*/; do
  n=$(basename "$p"); d="$REPO/konten/raea-studio/projects/$n"; mkdir -p "$d"
  for f in AGENTS.md brief.ts script.ts script.json tsconfig.json project.json; do [ -f "$p/$f" ] && cp "$p/$f" "$d/"; done
  [ -d "$p/tools" ] && { mkdir -p "$d/tools"; cp "$p"/tools/*.js "$p"/tools/*.sh "$p"/tools/*.py "$d/tools/" 2>/dev/null || true; }
  if [ -d "$p/compositions" ]; then mkdir -p "$d/compositions"; cp "$p"/compositions/*.ts* "$d/compositions/" 2>/dev/null || true; fi
  if [ -d "$p/assets/sfx" ]; then mkdir -p "$d/assets/sfx"; cp "$p"/assets/sfx/*.wav "$d/assets/sfx/" 2>/dev/null || true; fi
  [ -d "$p/assets/fonts" ] && ls "$p/assets/fonts" > "$d/fonts.txt"
  [ -f "$p/assets/grain.png" ] && { echo grain.png > "$d/shared-assets.txt"; GRAIN="$p/assets/grain.png"; }
  # daftar media yang tidak ikut, supaya tahu apa yang perlu diunduh ulang
  [ -d "$p/assets" ] && (cd "$p/assets" && ls -1 | grep -v -E '^(sfx|fonts|vo|grain.png)$' > "$d/media-tidak-ikut.txt" || true)
done
# transkrip rekaman referensi suara clone tidak ikut repo (rekamannya pun tidak)
for j in "$REPO"/konten/raea-studio/projects/*/script.json; do sed -i -E 's|"ref_text": "[^"]*"|"ref_text": "(transkrip assets/ref-yudi.wav di laptop; rekaman tidak ikut repo)"|' "$j"; done
[ -n "$GRAIN" ] && cp "$GRAIN" "$REPO/konten/raea-studio/shared-assets/grain.png"
echo "sync selesai: $(find "$REPO" -type f -not -path '*/.git/*' | wc -l) file, $(du -sh --exclude=.git "$REPO" | cut -f1)"
# buang istilah kerjaan dari salinan memori (konten tidak boleh nyambung ke pekerjaan)
sed -i 's|, istilah sama dengan yang dipakai tim (PIC, MRP, KS, Servia)||; s| Berlaku juga untuk teks UI, pesan bot, komentar kode, dan pesan commit.||' "$REPO/memory/feedback_tulisan-natural-bukan-ai.md"
sed -i 's|stock bot atau pekerjaan/perusahaan user|pekerjaan/perusahaan user|; s|jangan sebut stock bot/kerjaan user|jangan sebut pekerjaan user|' "$REPO/memory/project_facebook-reels-konten.md"
sed -i 's|tanpa kaitan stock bot/kerjaan|tanpa kaitan ke pekerjaan|' "$REPO/memory/MEMORY.md"
sed -i 's|(jangan menyebut stock bot, tempat kerja, atau data internal apa pun)|(jangan menyebut tempat kerja atau data internal apa pun)|' "$REPO/skills/fb-page/SKILL.md"
