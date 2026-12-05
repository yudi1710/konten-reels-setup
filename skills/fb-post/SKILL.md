---
name: fb-post
description: Tulis caption dan postingan Facebook (teks, foto, carousel) dengan hook, isi, dan CTA. Gunakan saat user minta "bikin caption", "tulis postingan", "carousel", atau /fb-post.
---

Baca dulu skill `fb-page`.

## Struktur
1. **Hook (baris 1, maks ~90 karakter)**: muncul sebelum "Lihat selengkapnya". Pilih satu rumus:
   - Angka + hasil: "Dulu 2 jam tiap hari, sekarang 5 menit."
   - Kesalahan umum: "Ini kesalahan 90% UMKM waktu pakai AI."
   - Rasa penasaran konkret: "Satu kalimat tambahan ini bikin jawaban AI jauh lebih rapi."
   - Kontra-intuisi: "Lu nggak butuh developer buat otomasi ini."
2. **Isi**: 3-6 baris pendek, satu ide, dipisah baris kosong. Konkret (angka, nama alat, langkah).
3. **Bukti**: contoh yang bisa ditunjukkan langsung (prompt, perbandingan dua versi). Jangan mengarang hasil, angka, atau pengalaman; jangan menyebut pekerjaan atau proyek user.
4. **CTA tunggal** yang memicu sinyal bernilai: ajakan *Simpan* ("simpan buat nanti"), *Share* ("kirim ke temen yang masih catat manual"), atau pertanyaan spesifik yang dijawab satu kata. Dilarang bait ("like kalau setuju", "tag 3 teman").
5. Hashtag 0-3, relevan. Link taruh di komentar pertama, bukan di post.

## Carousel
Slide 1 = hook besar; slide 2-6 satu poin per slide, teks maks 15 kata; slide terakhir = ringkasan + CTA Simpan. Tulis teks per slide dan saran visual sederhana.

## Output
Beri 3 varian hook berbeda rumus + 1 caption lengkap terbaik. Lalu jalankan standar `fb-humanize` pada hasilnya sebelum diserahkan.
