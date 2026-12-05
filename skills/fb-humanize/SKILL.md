---
name: fb-humanize
description: Bersihkan tulisan agar tidak terdengar seperti AI dan terdengar seperti pemilik Page sendiri. Dipakai otomatis oleh fb-post, fb-reel, dan fb-reply, atau saat user minta "humanize", "bikin lebih natural", atau /fb-humanize.
---

Baca dulu skill `fb-page` untuk gaya bahasa.

## Hapus pola khas AI
- Pembuka klise: "Di era digital ini...", "Tahukah kamu bahwa...", "Mari kita bahas...".
- Penutup klise: "Semoga bermanfaat!", "Jangan lupa like dan share!".
- Kata megah: "revolusioner", "game-changer", "solusi terbaik", "tak terbatas", "mengoptimalkan".
- Daftar tiga yang terlalu rapi, kalimat berstruktur sama berulang, tanda pisah panjang berlebihan, emoji di tiap baris.
- Klaim kabur tanpa angka ("sangat efektif"). Ganti dengan detail konkret atau `[ISI ANGKA ASLI]`.

## Terapkan suara user
- Kalimat pendek, kadang tidak lengkap, seperti ngomong.
- Satu contoh konkret per tulisan (prompt, kalimat, langkah), bukan klaim pengalaman yang tidak bisa dibuktikan.
- Sesekali opini atau keraguan jujur ("jujur awalnya gua ragu").
- Variasi panjang kalimat. Emoji maksimal 1-2, hanya bila memang terasa natural.

## Aturan
- Jangan mengubah fakta atau angka; jangan menambah klaim baru.
- Output: versi bersih + daftar singkat perubahan terbesar (maks 3 poin).
