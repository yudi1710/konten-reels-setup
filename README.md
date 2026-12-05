# Setup konten Reels

Semua yang dipakai untuk bikin Reels Facebook: kode video raea, alat suara/musik, skill Claude, memori aturan konten, dan Kantor AI.

## Pasang di laptop baru

1. Install Git (https://git-scm.com) kalau belum ada, lalu clone repo ini:
   ```
   git clone https://github.com/<akun>/<repo>.git
   cd <repo>
   ```
2. Jalankan pemasang (PowerShell biasa, bukan admin):
   ```
   powershell -ExecutionPolicy Bypass -File .\setup.ps1
   ```
   Tambah `-VoiceStudio` kalau mau ikut pasang VoiceStudio.
3. Install Claude Code / VS Code, lalu buka folder `Downloads\yaelahyuds konten`. Memori aturan konten otomatis terbaca dari folder itu.

Yang dipasang `setup.ps1`:
- Git, Node.js LTS (lewat winget), raea (`irm https://raea.io/install.ps1 | iex`)
- folder `Downloads\yaelahyuds konten` berisi `raea-studio` (semua project), `kantor-ai`, `caption-dan-jadwal.txt`, folder 1-4
- grain, font (disalin dari font Windows), dan junction `compositions\media` di tiap project
- skill Claude `fb-*` dan `reel-dokumenter` + `npm install` engine-nya
- memori Claude untuk folder konten

## Yang tidak ikut

Footage, foto arsip, VO, musik hasil generate, render, dan video jadi (puluhan GB). Daftar media tiap project ada di `media-tidak-ikut.txt`. VO dan musik bisa dibuat ulang (`node tools/prep.js`, `node tools/soundNN.js <detik>`); footage bisa diunduh ulang dengan `footage.js` atau disalin dari backup.

## Update repo dari laptop lama

```
bash sync.sh
git add -A && git commit -m "update konten" && git push
```
