---
name: suara-clone-yudi
description: "User ingin Reels pakai suaranya sendiri (clone lewat VoiceStudio lokal); status lisensi, referensi, pipeline, dan keluhan logat"
metadata:
  node_type: memory
  type: project
  originSessionId: ada41a78-bb7e-496a-a225-068632c4942e
  modified: 2026-12-06T10:36:51.899Z
---

Sejak 2026-12-06 user ingin episode seri [[project_seri-why-is-it-like-that]] memakai suara dia sendiri. Episode #11 (Black Friday) dibuat dengan clone suaranya.

- VoiceStudio v0.5.8 terpasang di Windows (backend http://127.0.0.1:3900, CPU, RAM laptop cuma ~0,7 GB bebas dari 7,8 GB). User juga mau memasangnya di Linux.
- Referensi suara: `raea-studio/projects/fb-reel-blackfriday/assets/ref-yudi.wav` (10 dtk, kalimat bahasa Indonesia dari potongan rekaman call; hanya suara user).
- Pipeline: `tools/clone-vo.sh` (POST /generate engine=omnivoice, ref_audio diupload, seed 1710, num_step 48, speed 1.05; ~7 menit per segmen) → `tools/words.py` (faster-whisper small, timing kata) → `tools/prep-clone.js` (timeline + vo.wav).
- OmniVoice = CC-BY-NC (non-komersial). Lisensinya diterima user sendiri di Model Catalogue. Jangan dipakai di Reels yang dimonetisasi tanpa ganti mesin.
- Keluhan user: logat dan intonasi clone kurang bagus. OmniVoice tidak bisa diarahkan logatnya (instruct hanya untuk voice design). Jalan keluar yang belum dicoba: CosyVoice 3 "keep delivery" convert (Apache 2.0, ~9,8 GB, berat) atau rekam ulang referensi berbahasa Inggris di ruangan sepi.

**Why:** user mau konten terasa milik sendiri, tapi Page-nya dimonetisasi, jadi lisensi penting.
**How to apply:** tiap episode suara-clone, ingatkan soal lisensi; kata yang sulit diucapkan (mis. "hated" terdengar "hit it") cek pakai whisper lalu ganti kalimatnya.
