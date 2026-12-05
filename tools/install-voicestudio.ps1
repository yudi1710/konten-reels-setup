# Unduh dan pasang VoiceStudio v0.5.8 (suara AI lokal), cek SHA256 dulu sebelum dijalankan.
$ErrorActionPreference = "Stop"
$ver = "0.5.8"; $name = "VoiceStudio-$ver-win-x64.exe"
$sha = "11238cb8b08ea38b9b4e8e3050cd950ee2a2d3af1856d54e5ce6fb877444ad34"
$dir = Join-Path $HOME "Downloads\voicestudio-installer"; New-Item -ItemType Directory -Force -Path $dir | Out-Null
$exe = Join-Path $dir $name
if (-not (Test-Path $exe) -or (Get-FileHash $exe -Algorithm SHA256).Hash.ToLower() -ne $sha) {
  curl.exe -L -C - --retry 5 -o $exe "https://github.com/debpalash/VoiceStudio/releases/download/v$ver/$name"
}
if ((Get-FileHash $exe -Algorithm SHA256).Hash.ToLower() -ne $sha) { throw "Checksum VoiceStudio tidak cocok, unduh ulang." }
Start-Process $exe -ArgumentList "/S" -Wait
Write-Host "VoiceStudio terpasang. Buka aplikasinya sekali: pilih backend lokal, preset CPU, lalu install."
Write-Host "Engine default OmniVoice berlisensi non-komersial; untuk Reels pakai KittenTTS atau Pocket TTS."
