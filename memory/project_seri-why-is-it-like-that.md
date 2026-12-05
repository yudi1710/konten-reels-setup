---
name: project-seri-why-is-it-like-that
description: Seri English untuk penonton LN "WHY IS IT LIKE THAT? #n" — intro sama tiap episode supaya dikenali algoritma
metadata:
  type: project
---

Mulai 2026-11-30 video English untuk LN dibuat sebagai seri "WHY IS IT LIKE THAT?" bernomor (#1 = Why is the Statue of Liberty green?, fb-reel-liberty; #2 = Why are school buses yellow?, fb-reel-schoolbus, 2026-12-02, gaya "paint chip"; #3 = Why are stop signs octagons?, fb-reel-stopsign, 2026-12-02, gaya "highway sign shop", footage arsip Prelinger domain publik; #4 = Why is the White House white?, fb-reel-whitehouse, 2026-12-02, gaya "limewash & sandstone", bongkar mitos bekas terbakar; #5 = Why do we say OK?, fb-reel-ok, 2026-12-03, 69 dtk atas permintaan "durasi agak panjang gapapa", gaya letterpress kampanye 1840; #6 = Why do barber shops have red and white poles?, fb-reel-barberpole, 2026-12-04, 55 dtk, gaya kaca jendela barbershop + huruf daun emas; #7 = Why are pencils yellow?, fb-reel-pencil, 2026-12-04, 56 dtk, gaya poster Secession Wina 1890; #8 = Why do we say hello on the phone?, fb-reel-hello, 2026-12-05, 50 dtk, gaya kantor telegram & switchboard 1877, hook kejutan "It was not Bell's idea"; #9 = Why does Santa wear red?, fb-reel-santa, 2026-12-05, 49 dtk, gaya kertas kado & label hadiah 1900-an, hook mitos "It was not Coca-Cola", CTA komen RED/GREEN). Intro wajib sama tiap episode: pertanyaan besar sudah tampil di frame 0 (tanpa fade), badge seri hitam "WHY IS IT LIKE THAT?" + kotak krem "#n" muncul dengan pegas di kiri atas (left 60, top 226) lalu mengecil 62% setelah segmen pertama, SFX "sting" yang sama (whoosh naik + dua nada G5→D6, dari tools/sound13.js). Font badge Copperplate Gothic Bold. Gaya visual & musik per episode tetap boleh berganti, tapi intro/badge/sting jangan diubah. Durasi ±35-45 detik, topik sejarah/ikon Amerika atau hal universal.

**Why:** user minta "buat lagi 1 video dengan intro yg sama agar algoritmanya terbaca" setelah data monetisasi LN (RPM US$3,43) — lihat [[project-reels-monetisasi-ln]].

**How to apply:** salin komponen SeriesBadge + HookTitle + assets/sfx/sting.wav (salin file, jangan generate ulang) dari fb-reel-liberty/compositions/liberty.tsx ke episode baru, naikkan EPISODE. Label ARSIP/ILLUSTRATION ditaruh di kiri (left 60, top 300) karena sisi kanan zona UI. Lihat [[feedback-footage-sinkron-per-kalimat]].
