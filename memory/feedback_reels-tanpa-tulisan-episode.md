---
name: reels-tanpa-tulisan-episode
description: "Mulai episode setelah #13, jangan pasang badge/tulisan \"WHY IS IT LIKE THAT? #n\" (nomor episode) di dalam video"
metadata:
  node_type: memory
  type: feedback
  originSessionId: ada41a78-bb7e-496a-a225-068632c4942e
  modified: 2026-12-12T07:20:51.148Z
---

2026-12-12 user: "jangan tambah tulisan episode nya ya di video". Badge seri hitam/krem "WHY IS IT LIKE THAT? #n" (kiri atas, mengecil setelah segmen pertama) TIDAK dipasang lagi di video baru. Nomor episode cukup di judul upload, caption, nama file, dan catatan seri.

**Why:** user ingin video terlihat bersih, tidak seperti potongan seri bernomor.

**How to apply:** hapus komponen SeriesBadge saat menyalin komposisi lama. Ini menggantikan aturan "badge seri wajib sama tiap episode" di [[project_seri-why-is-it-like-that]]; hook title di frame 0 dan sting tetap boleh dipakai kecuali user minta lain. Tetap ganti gaya tiap video ([[feedback_video-gaya-baru-tiap-video]]).
