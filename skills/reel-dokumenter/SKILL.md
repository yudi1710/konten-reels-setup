---
name: reel-dokumenter
description: Bikin video Reels/Shorts/TikTok vertikal (9:16) bergaya dokumenter dari sebuah naskah - footage asli (sekitar 70%) dipadu motion graphic animasi (sekitar 30%) dengan maskot naga kartun, voice-over TTS bahasa Indonesia, teks layar, sound effect, dan musik latar, lalu dirender jadi MP4 siap upload. Pakai skill ini setiap kali user minta "buatin video", "edit video dari naskah ini", "jadikan naskah ini reels", "video dokumenter pendek", "video fakta/edukasi dengan footage + animasi", atau menyebut gaya editing seperti video YKK/Quiet Empires, walaupun user tidak menyebut kata "skill" atau "dokumenter".
---

# Reel Dokumenter

Skill ini mengubah naskah pendek (25-60 detik) menjadi video vertikal yang enak ditonton: footage asli yang di-grade sinematik, diselingi motion graphic yang menjelaskan angka/komponen/sejarah, dengan maskot naga yang menunjuk dan bereaksi. Semua dirakit oleh engine Node di `engine/` sehingga hasilnya konsisten dan bisa direvisi per bagian.

Kenapa formatnya begini: footage asli membuat video terasa nyata dan kredibel, motion graphic membuat informasi abstrak (persentase, komponen, urutan waktu) mudah dicerna, dan maskot memberi wajah yang mengikat penonton tanpa perlu tampil di kamera.

## Persiapan sekali saja

```bash
cd "<folder skill>/engine" && npm install
```
Engine memakai ffmpeg dari paket npm (`@ffmpeg-installer`), jadi tidak perlu memasang ffmpeg ke sistem. Butuh Node 18+ dan koneksi internet (TTS Microsoft Edge, unduh footage). Font memakai Segoe UI Black/Semibold bawaan Windows.

## Alur kerja

0. **Cek alur cerita sebelum apa pun.** Setiap kalimat harus menjawab "kenapa" dari kalimat sebelumnya. Fakta yang benar tapi muncul tanpa jembatan terasa ngawur bagi penonton. Contoh dari revisi user: "Fujifilm pindah ke kosmetik" terasa tiba-tiba; versi yang masuk akal adalah "mereka nanya: kita jago apa? → lapisan kimia tipis & teknologi gambar → layar LCD, rontgen → ilmu anti-pudar foto jadi anti-penuaan kulit". Kalau sebuah fakta butuh lebih dari satu kalimat penjelasan supaya nyambung, lebih baik dibuang.

1. **Pecah naskah jadi segmen.** Satu segmen = satu kalimat/ide VO (3-8 detik). Tentukan tipe tiap segmen: `footage` atau `mg` (motion graphic). Target rasio 70/30: kira-kira 1 segmen MG untuk setiap 2-3 segmen footage. Pakai MG untuk hal yang tidak bisa difilmkan: angka, komposisi/komponen, urutan tahun, judul/penutup. Engine mencetak rasio aktual saat build.

2. **Buat folder project** di `Downloads/yaelahyuds konten/2-project-video/fb-reel-<topik>/` berisi `project.json` dan `footage/`, dengan `"out": "../../1-siap-upload/fb-reel-<topik>.mp4"`. Semua konten user dikumpulkan di folder `yaelahyuds konten` (1-siap-upload, 2-project-video, 3-arsip, `caption-dan-jadwal.txt`); caption video baru ditambahkan ke file itu. Format lengkap dan contoh ada di `references/project-format.md`; contoh nyata ada di `examples/ykk/project.json`.

3. **Cari footage** dengan `engine/footage.js` (lihat bagian Footage di bawah). Setelah unduh, buat lembar kontak dan LIHAT gambarnya sebelum memilih shot dan posisi crop. Footage 16:9 di-crop ke 9:16, jadi subjek harus ada di area crop. Pakai `crops` untuk mencoba beberapa nilai `cx`.

4. **Pratinjau MG sebelum render penuh.** Jalankan build sekali (TTS dibuat dan di-cache), atau langsung `node preview.js <project> mg <id>` untuk melihat 4 frame adegan dengan timing VO asli. Periksa: teks tidak terpotong, maskot tidak menutupi teks, label muncul saat katanya diucapkan.

5. **Render**: `node build.js <project>`. Untuk revisi sebagian: `node build.js <project> --only s03,s06` (segmen lain memakai cache). Render penuh 50 detik butuh sekitar 5-10 menit, jadi jalankan di background.

6. **Periksa hasil** dengan `node preview.js <project> final` lalu lihat `build/final_sheet.png`. Cek hook (detik 0-3), subtitle terbaca, tidak ada logo merek lain di footage, dan loop (akhir video menyambung ke awal).

7. Laporkan ke user: path video, durasi, rasio footage/MG, daftar SFX, sumber footage + lisensinya, dan hal yang belum dicek (misalnya belum ditonton penuh).

## Motion graphic: adegan yang tersedia

Detail parameter tiap adegan ada di `references/project-format.md`. Ringkasnya:

| scene | Untuk | Isi visual |
|---|---|---|
| `stat` | angka / persentase / pangsa pasar | donut dengan tick melingkar, busur bercahaya, teks tengah, catatan kaki; naga jalan masuk, kaget, lalu menunjuk |
| `breakdown` | "terdiri dari apa", rahasia proses, komponen | objek ilustrasi (`zipper`, `jeans`, atau `layers` generik) dipindai, callout bernomor muncul tepat saat kata diucapkan |
| `title` | judul, nama merek, penutup | huruf besar pop + glow + kilau cahaya, garis bawah, sub-judul; naga masuk dan melambai |
| `timeline` | urutan tahun / kronologi | garis vertikal tergambar, node tahun muncul per kata VO |
| `text` | kutipan / poin kunci | baris teks kinetik, `[baris]` dalam kurung siku diberi warna aksen |

Semua adegan memakai teks yang muncul per huruf dari balik mask, motion blur, grain film, dan animasi keluar di 0,3 detik terakhir. Maskot naga ada di semua adegan; matikan dengan `"mascot": false` di params, atau atur posisi/aksinya dengan objek (lihat references). Mulut maskot ikut kata-kata VO secara otomatis.

Kalau naskah butuh visual yang tidak ada di daftar, lebih baik pakai footage atau `text` daripada memaksakan adegan yang tidak cocok. Kalau memang perlu adegan baru, tambahkan di `engine/mg/scenes.js` mengikuti pola yang ada (fungsi `draw(ctx, t, env)` + `sfx(env)` opsional) dan pratinjau dengan `preview.js`.

## Footage

```bash
node footage.js search mixkit "sewing machine"         # id | deskripsi
node footage.js search commons "Tokyo 1945" photo      # foto arsip domain publik
node footage.js get mixkit 48150 "<project>"
node footage.js get commons "File:Firebombing of Tokyo.jpg" "<project>"
node footage.js sheet "<project>"                      # build/footage_sheet.png
node footage.js crops mk_1385.mp4 1 0.5,0.7,0.9 "<project>"
```

- **Sumber:** Mixkit (gratis, boleh komersial, tanpa atribusi) dan Wikimedia Commons (pilih yang `Public domain` atau CC). Pexels dan Pixabay memblokir akses otomatis.
- **Wikimedia sering membalas 429** (dibatasi) kalau diunduh beruntun. Script sudah menunggu dan mencoba ulang; unduh satu per satu.
- **Hindari footage yang memperlihatkan logo/merek lain** (misalnya kemasan kosmetik bermerek). Selain masalah hak, itu membingungkan pesan videonya.
- **Kejujuran visual:** footage modern yang dipakai mewakili masa lalu diberi tag `ILUSTRASI`, sedangkan foto sejarah asli diberi tag `ARSIP · <tempat tahun>`. Penonton dokumenter berhak tahu mana yang asli.
- Foto landscape lebar lebih bagus dengan `"framed": true` (latar blur + foto utuh) daripada di-crop paksa.

## Gaya editing (alasannya)

- **Hook 0-3 detik:** shot pertama harus langsung memperlihatkan objek yang dibicarakan. Kalau footage tidak memperlihatkan detail yang disebut VO (misalnya tulisan di pull tab), tambahkan `badges` agar yang disebut benar-benar terlihat.
- **Grade:** `doc` (default, gelap kebiruan), `warm`, `cold`, `sepia` (masa lalu/ilustrasi), `archive` (foto hitam putih + grain). Semua shot diberi zoom pelan (`z0` ke `z1`) agar tidak ada frame yang mati.
- **Teks layar harus sama persis dengan suara** (koreksi user: video Kodak dinilai "ngaco" karena teks berupa ringkasan yang berbeda dari VO dan muncul sebelum kalimatnya diucapkan). Default `captionMode: "sync"`: engine memotong kata-kata hasil TTS jadi potongan 2-5 kata, menampilkannya tepat saat diucapkan, dan kata yang sedang diucapkan menyala aksen. Field `caption` di segmen diabaikan dalam mode ini. Mode `"headline"` (ringkasan) hanya dipakai kalau user memintanya.
- **Teks di dalam animasi juga wajib memakai kata dari VO segmen itu**: label breakdown, tahun di timeline, baris di adegan text, dan isi badge. Contoh: VO "memasang paku keling tembaga di sudut kantong" maka label "PAKU KELING" dan "SUDUT KANTONG", bukan "PENGUAT" atau istilah lain. Setelah TTS dibuat, cek daftar kata di `build/vo/<id>.words.json` supaya tulisan angka/istilah sama dengan yang diucapkan.
- **SFX secukupnya:** engine otomatis memberi whoosh saat masuk MG dan suara khusus per adegan (tick di callout, ding di stat, pop saat naga melambai). Tambahan manual di `sfx` hanya untuk momen penting: suara objek di hook (`zip`), dentuman di peristiwa dramatis (`boom`), hentakan di kalimat kunci (`thud`). Patokan: tidak lebih dari satu SFX "besar" per 5 detik. Kalau terlalu sering, SFX berubah jadi gangguan.
- **Penutup memakai shot yang sama dengan hook** supaya video bisa diulang (loop), dan replay menambah watch time.
- **Akhiri dengan hook komentar** (permintaan user): segmen terakhir berisi satu pertanyaan spesifik yang bikin penonton ingin menjawab, misalnya "Menurut kamu, siapa yang bakal jadi Kodak berikutnya? Tulis di komentar.", ditambah badge `pill` "TULIS DI KOMENTAR" yang muncul pada kata "Tulis" dan SFX `pop`. Jangan pakai ajakan "like/share/tag teman" karena Facebook menurunkan jangkauan engagement bait; pertanyaan yang bagus memancing komentar, dan komentar mendorong share secara alami. Taruh `hold` (sekitar 1,2 detik) di segmen ini, bukan di segmen sebelumnya.
- **Volume** dinormalisasi ke -14 LUFS, standar Reels/TikTok/YouTube.

## Revisi yang umum

- Ganti suara: `"voice": "id-ID-GadisNeural"` (perempuan) atau atur `"rate"`. TTS dibuat ulang otomatis hanya untuk segmen yang teksnya berubah.
- Warna tema: `"theme": { "accent": "#3FB6A8" }`. Warna naga ada di `theme.dragon`.
- Musik: `"music": "dark-drone" | "tension" | "warm" | "none"`.
- Durasi terlalu panjang: persingkat VO, atau naikkan `"rate"` (maksimal sekitar +18% sebelum terdengar terburu-buru).

## Batasan

- TTS memakai layanan online Microsoft Edge (teks naskah dikirim ke Microsoft). Jangan dipakai untuk naskah yang bersifat rahasia.
- Klaim angka di naskah (pangsa pasar dan sejenisnya) harus diberi kata seperti "diperkirakan" kalau bukan data resmi. Tulis sumbernya di `footnote` adegan `stat`.
