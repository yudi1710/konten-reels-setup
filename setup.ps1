# Pasang semua kebutuhan konten Reels di laptop baru (Windows 10/11).
# Jalankan dari folder repo ini di PowerShell biasa (bukan admin):
#   powershell -ExecutionPolicy Bypass -File .\setup.ps1
# Tambah -VoiceStudio untuk ikut memasang VoiceStudio (suara AI lokal, ~5 GB).
param([switch]$VoiceStudio)
$ErrorActionPreference = "Stop"
$Repo = $PSScriptRoot
$Konten = Join-Path $HOME "Downloads\yaelahyuds konten"
$Studio = Join-Path $Konten "raea-studio"

function Step($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Have($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }

Step "1. Git dan Node.js"
if (-not (Have git))  { winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements }
if (-not (Have node)) { winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements }
$env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")

Step "2. raea (render video)"
if (-not (Test-Path (Join-Path $HOME ".raea\bin\raea.exe"))) { irm https://raea.io/install.ps1 | iex } else { Write-Host "raea sudah ada" }

Step "3. Folder konten"
New-Item -ItemType Directory -Force -Path $Konten, "$Konten\1-siap-upload", "$Konten\2-project-video", "$Konten\3-arsip", "$Konten\4-Done Upload" | Out-Null
Copy-Item -Recurse -Force "$Repo\konten\kantor-ai" $Konten
foreach ($f in Get-ChildItem "$Repo\konten" -File) { if (-not (Test-Path (Join-Path $Konten $f.Name))) { Copy-Item $f.FullName $Konten } }
New-Item -ItemType Directory -Force -Path $Studio | Out-Null
Copy-Item -Recurse -Force "$Repo\konten\raea-studio\*" $Studio -Exclude "shared-assets"
if (-not (Test-Path "$Studio\.git")) { Push-Location $Studio; git init -q; Pop-Location }

Step "4. Aset tiap project (grain, font, junction media)"
foreach ($p in Get-ChildItem "$Studio\projects" -Directory) {
  $assets = Join-Path $p.FullName "assets"
  New-Item -ItemType Directory -Force -Path $assets | Out-Null
  if (Test-Path "$($p.FullName)\shared-assets.txt") { Copy-Item "$Repo\konten\raea-studio\shared-assets\grain.png" $assets -Force }
  if (Test-Path "$($p.FullName)\fonts.txt") {
    New-Item -ItemType Directory -Force -Path "$assets\fonts" | Out-Null
    foreach ($font in Get-Content "$($p.FullName)\fonts.txt") {
      $src = @("C:\Windows\Fonts\$font", "$env:LOCALAPPDATA\Microsoft\Windows\Fonts\$font") | Where-Object { Test-Path $_ } | Select-Object -First 1
      if ($src) { Copy-Item $src "$assets\fonts\" -Force } else { Write-Host "  font tidak ada di laptop ini: $font ($($p.Name))" -ForegroundColor Yellow }
    }
  }
  $media = Join-Path $p.FullName "compositions\media"
  if ((Test-Path "$($p.FullName)\compositions") -and -not (Test-Path $media)) { New-Item -ItemType Junction -Path $media -Target $assets | Out-Null }
}

Step "5. Skill Claude + engine reel-dokumenter"
$Skills = Join-Path $HOME ".claude\skills"
New-Item -ItemType Directory -Force -Path $Skills | Out-Null
Copy-Item -Recurse -Force "$Repo\skills\*" $Skills
Push-Location "$Skills\reel-dokumenter\engine"; npm install --no-audit --no-fund; Pop-Location

Step "6. Memori Claude untuk folder konten"
# Claude Code menyimpan memori per folder kerja; buka Claude Code di folder "yaelahyuds konten" supaya memori ini terbaca.
$enc = ($Konten -replace '[^A-Za-z0-9]', '-')
foreach ($name in @($enc, ($enc.Substring(0,1).ToLower() + $enc.Substring(1)))) {
  $mem = Join-Path $HOME ".claude\projects\$name\memory"
  New-Item -ItemType Directory -Force -Path $mem | Out-Null
  Copy-Item -Force "$Repo\memory\*" $mem
}

if ($VoiceStudio) {
  Step "7. VoiceStudio (opsional)"
  & "$Repo\tools\install-voicestudio.ps1"
}

Write-Host "`nSelesai. Buka VS Code / Claude Code di: $Konten" -ForegroundColor Green
Write-Host "Footage dan video lama tidak ada di repo (lihat media-tidak-ikut.txt tiap project); salin dari backup kalau perlu."
