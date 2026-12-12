---
name: suara-clone-yudi
description: "Standar suara clone Yudi = setup episode Black Friday (referensi asli bahasa Indonesia); VoiceStudio lokal, lisensi, pipeline, batas laptop"
metadata:
  node_type: memory
  type: project
  originSessionId: ada41a78-bb7e-496a-a225-068632c4942e
  modified: 2026-12-06T16:06:44.758Z
---

Sejak 2026-12-06 user ingin episode seri [[project_seri-why-is-it-like-that]] memakai suara dia sendiri (#11 Black Friday, #12 Baker's Dozen).

**STANDAR (keputusan user 2026-12-06, "setup untuk semuanya pake itu"): pakai setup episode Black Friday.**
- Referensi: `assets/ref-yudi.wav` (10 dtk, potongan suara asli user berbahasa Indonesia; master di `fb-reel-blackfriday/assets/ref-yudi.wav`), ref_text = transkripnya (di script.json, tidak ikut repo).
- Pengaturan: engine omnivoice, language en, seed 1710, num_step 48, guidance_scale 2.2, speed 1.05.
- Percobaan referensi clone berbahasa Inggris (clone-yudi-contoh-1.wav, dipakai #12) skornya lebih "Inggris" di whisper, tapi setelah mendengar hasilnya user minta kembali ke setup Black Friday. Jangan pakai referensi Inggris itu lagi kecuali diminta.

Cara cepat yang terbukti (2026-12-07, 12/12 tanpa gagal, ~5 menit per segmen): VoiceStudio baru dibuka, lalu `STEPS=32 PROFILE=e65d034b bash tools/clone-vo.sh` (profil "Yudi (standar)" berisi referensi yang sama; versi terbaru script di fb-reel-bakersdozen/tools).

Pipeline: `tools/clone-vo.sh` (per segmen) → kalau gagal "600s compute" pakai `tools/split-gen.sh <id> "potongan 1" "potongan 2"` → `tools/words.py` (faster-whisper small, timing kata) → `tools/prep-clone.js` (timeline + vo.wav).

Batas laptop: CPU saja, RAM 7,8 GB (sering sisa <1 GB). ~7–10 menit per kalimat; job yang ditinggalkan tetap menghitung dan menumpuk → restart VoiceStudio (matikan proses di folder VoiceStudio, buka lagi) lalu ulang. Minta user tutup Chrome/Discord. VoiceStudio harus tetap terbuka (boleh minimize) selama proses.

- OmniVoice = CC-BY-NC (non-komersial), lisensi diterima user sendiri. Jangan dipakai di Reels yang dimonetisasi tanpa ganti mesin; tandai di caption.
- Opsi logat lebih baik yang belum dicoba: CosyVoice 3 "keep delivery" convert (Apache 2.0, ~9,8 GB).

**Why:** user mau konten terasa milik sendiri dan sudah memilih gaya suara Black Friday setelah membandingkan.
**How to apply:** tiap episode suara-clone pakai setup standar di atas; cek kata sulit pakai whisper lalu ganti kalimatnya (mis. "hated" terdengar "hit it"); ingatkan soal lisensi.
