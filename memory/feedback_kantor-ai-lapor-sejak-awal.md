---
name: feedback-kantor-ai-lapor-sejak-awal
description: "Tiap mulai video baru, langsung lapor ke Kantor AI (reset, project, status per peran, deadline + ETA) sebelum kerja"
metadata:
  node_type: memory
  type: feedback
  originSessionId: ada41a78-bb7e-496a-a225-068632c4942e
  modified: 2026-11-24T13:29:20.996Z
---

Begitu mulai video Reels baru, langsung jalankan `yaelahyuds konten/kantor-ai/lapor.js`: `reset`, `project "Reels: ..."`, status tiap peran (manajer riset naskah suara footage animator editor qc sosmed), lalu `deadline HH:MM` dan `eta <peran> HH:MM`. Perbarui status di tiap tahap. Pastikan server `node server.js` (port 4321) jalan.

**Why:** 2026-11-24 user menegur "di kantor ga ada tuh", "kantor belom ada", lalu "ga ada deadline", karena saya baru lapor di akhir dan tanpa deadline.

**How to apply:** lapor di langkah pertama tiap project video, sebelum riset. Deadline wajib diisi. Lihat [[project-facebook-reels-konten]].
