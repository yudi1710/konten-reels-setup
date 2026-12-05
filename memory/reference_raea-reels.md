---
name: reference-raea-reels
description: Cara pakai raea (render GPU React/TSX) untuk Reels FB user; workspace di yaelahyuds konten/raea-studio
metadata:
  node_type: memory
  type: reference
  originSessionId: ada41a78-bb7e-496a-a225-068632c4942e
  modified: 2026-11-22T14:23:26.370Z
---

raea 0.1.8 terpasang di ~/.raea/bin (PATH: `export PATH="$HOME/.raea/bin:$PATH"` di bash). Workspace "yaelahyuds" = `Downloads/yaelahyuds konten/raea-studio/`, tiap video satu project di `projects/fb-reel-<topik>/`.

Pola yang jalan (video Tetra Pak, 2026-11-22):
- `script.json` (VO per segmen) → `node tools/prep.js` (Edge TTS Ardi dari node_modules reel-dokumenter) → `assets/vo.wav` + `compositions/timeline.gen.ts` (frame tiap kata).
- `node tools/sound.js <detik>` → musik + sfx WAV lokal.
- staticFile() membaca `compositions/media/`, jadi dibuat junction `compositions/media` → `assets`.
- `<Mix lufs={-14} ceiling={-1.5} />` mengurus loudness. SVG, font sistem (Bahnschrift, Georgia), Video dalam kartu bisa.
- 3D SVG: sumbu Y layar terbalik, jadi uji sisi terlihat pakai cross > 0. transform="matrix()" SVG tidak jalan; petakan titik manual.
- Footage Mixkit di-transcode dulu ke ≤1280 px (footage 4K berat).
- Hasil akhir disalin ke `1-siap-upload/`. Lihat [[project-facebook-reels-konten]], [[feedback-video-gaya-baru-tiap-video]].
