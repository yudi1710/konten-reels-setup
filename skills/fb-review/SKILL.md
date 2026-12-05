---
name: fb-review
description: Analisis performa Page dari data Meta Insights/Professional Dashboard (paste atau CSV) dan beri keputusan konkret: apa dilanjutkan, dihentikan, dieksperimenkan. Gunakan saat user minta "cek insight", "kenapa view turun", "konten mana yang jalan", atau /fb-review.
---

Baca dulu skill `fb-page`.

## Input
Data dari Meta Business Suite / Professional Dashboard: ekspor CSV atau tempel tabel/screenshot (per postingan: format, jam, jangkauan, tayangan, watch time rata-rata, retensi 3 detik, share, simpan, komentar, follower baru). Tanpa data, minta data; jangan menebak angka.

## Analisis
1. Hitung per format dan per pilar: median jangkauan (bukan rata-rata, karena outlier).
2. Rasio kunci: share/jangkauan, simpan/jangkauan, retensi 3 detik, watch time rata-rata vs durasi.
3. Bandingkan top 20% dan bottom 20% postingan: apa pola hook, format, jam, panjang, topik yang membedakan.
4. Jam terbaik berdasarkan median jangkauan per slot (butuh minimal ~15 postingan; jika kurang, katakan kesimpulan masih lemah).
5. Bedakan sinyal dari noise: satu postingan viral bukan tren.

## Output
- **3 temuan** paling penting dengan angkanya.
- **Lanjutkan / Hentikan / Eksperimen** (maks 2 item per kategori), masing-masing dengan alasan dan metrik keberhasilan.
- **Rencana minggu depan** yang bisa langsung dimasukkan ke `fb-plan`.
- Jika data terlalu sedikit untuk menyimpulkan, katakan itu dengan jelas dan sebut data apa yang masih dibutuhkan.
