# Format project.json

Satu folder project berisi:
```
<project>/
├── project.json
├── footage/        # file video/foto sumber (dari footage.js)
└── build/          # dibuat engine: vo/, tmp/, video.mp4, audio.m4a, timeline.json, pratinjau
```

## Kerangka

```json
{
  "title": "Judul internal",
  "out": "../nama-video.mp4",
  "voice": "id-ID-ArdiNeural",
  "rate": "+12%",
  "pitch": "-2Hz",
  "music": "dark-drone",
  "motionBlur": 3,
  "crf": 23,
  "gap": 0.3,
  "captionY": 1470,
  "theme": { "accent": "#E08A3C" },
  "autoSfx": true,
  "segments": [ ... ],
  "sfx": [ ... ]
}
```

| Kunci | Arti | Default |
|---|---|---|
| `out` | path video hasil, relatif ke folder project | `final.mp4` di project |
| `voice` | suara Edge TTS. Indonesia: `id-ID-ArdiNeural` (pria), `id-ID-GadisNeural` (wanita) | Ardi |
| `rate`, `pitch` | kecepatan dan nada TTS | `+12%`, `-2Hz` |
| `music` | `dark-drone`, `tension`, `warm`, `none` | `dark-drone` |
| `motionBlur` | jumlah sub-frame per frame MG (1 = mati, 3 = halus) | 3 |
| `gap` | jeda (detik) setelah tiap kalimat VO | 0.3 |
| `captionMode` | `sync` = subtitle per kata persis seperti suara (default), `headline` = ringkasan dari field `caption` | `sync` |
| `captionY` | posisi tengah teks layar. Jaga di atas 1600 karena area bawah tertutup UI Reels | 1470 |
| `theme` | override warna (`bg0`, `bg1`, `ink`, `dim`, `accent`, `accent2`, `danger`, `dragon{body,shade,belly,wing,horn,line,pupil}`) | tema gelap + amber |

Durasi tiap segmen dihitung otomatis dari panjang VO + `gap` (+ `hold` kalau diisi). Jadi tidak perlu menulis detik secara manual.

## Segmen footage

```json
{
  "id": "s05", "type": "footage", "hold": 0,
  "vo": "Tahun 1945, pabriknya hancur kena bom.",
  "caption": "1945\nPABRIK HANCUR",
  "shots": [
    { "src": "arc_tokyo.jpg", "cx": 0.45, "z0": 1.0, "z1": 1.18, "grade": "archive", "f": 0.5, "flash": true },
    { "src": "mk_28665.mp4", "ss": 0.5, "cx": 0.6, "f": 0.5 }
  ],
  "tags": [{ "text": "ARSIP · TOKYO 1945", "shot": 0 }],
  "badges": [{ "text": "YKK", "style": "plate", "word": "tulisan" }]
}
```

Shot:
| Kunci | Arti |
|---|---|
| `src` | nama file di `footage/` (video atau foto) |
| `ss` | detik mulai di video sumber |
| `cx` | posisi crop horizontal 0..1 (0 = kiri, 1 = kanan) |
| `z0`, `z1` | zoom awal dan akhir (1.0-1.2). Arah `z0 > z1` = zoom out |
| `pan` | geser horizontal pelan (-0.05..0.05) |
| `grade` | `doc`, `warm`, `cold`, `sepia`, `archive` |
| `f` | porsi durasi segmen (dinormalisasi otomatis) |
| `flash` | masuk dengan kilat putih (momen dramatis) |
| `fadeIn` | masuk dengan fade dari hitam |
| `framed` | foto/video landscape utuh di atas latar blur (`aspect` = tinggi/lebar, default 0.64) |

`tags`: label kecil di kiri atas. `shot` = tampil selama shot itu; atau pakai `from`/`to` (detik dalam segmen).
`badges`: grafis besar di tengah atas. `style`: `plate` (pelat logam berukir, cocok untuk merek/label) atau `pill` (kapsul aksen). Muncul saat `word` diucapkan, atau pada `at` detik.

## Segmen MG

```json
{ "id": "s03", "type": "mg", "scene": "stat", "vo": "...", "caption": "...", "params": { ... } }
```

### stat
```json
{ "kicker": "PASAR RITSLETING DUNIA", "value": 47, "center": "YKK",
  "display": "HAMPIR\nSETENGAH", "showNumber": true, "suffix": "%",
  "footnote": "*perkiraan, berdasarkan nilai pasar" }
```
`display` menggantikan angka berjalan. Kalau `display` kosong, yang tampil angka `value` + `suffix` yang menghitung naik.

### breakdown
```json
{ "object": "zipper", "brand": "YKK", "title": "X-RAY",
  "items": [
    { "label": "LOGAM", "part": "metal", "word": "Logam", "sub": "paduan sendiri" },
    { "label": "BENANG", "part": "tape", "word": "benang" },
    { "label": "PEWARNA", "part": "dye", "word": "pewarna" },
    { "label": "MESIN", "part": "machine", "word": "mesin" }
  ] }
```
- `object`: `zipper` (punya part `metal`, `tape`, `dye`, `machine`), `jeans` (celana tampak depan; part `pocket` = kantong kecil menyala, `watch` = jam saku masuk ke kantong, `rivet` = paku keling tembaga menyala), atau `layers` (tumpukan lapisan generik; satu lapis menyala per item, cocok untuk topik apa pun).
- `word`: awalan kata di VO yang memicu item. Engine mencocokkan awal kata tanpa tanda baca dan tidak peduli huruf besar/kecil. Kalau kata tidak ditemukan, muncul peringatan dan item dibagi rata.
- Ideal 3-4 item. Lebih dari 5 jadi sesak.

### title
```json
{ "kicker": "OPSIONAL", "text": "YKK", "sub": "YOSHIDA KOGYO KABUSHIKI KAISHA" }
```
Teks pendek (maksimal sekitar 8 huruf) paling bagus. Ukuran huruf menyesuaikan panjang teks.

### timeline
```json
{ "kicker": "PERJALANAN", "events": [
  { "year": "1934", "label": "Servis ritsleting", "word": "1934" },
  { "year": "1945", "label": "Pabrik hancur", "word": "1945" } ] }
```

### text
```json
{ "kicker": "FAKTANYA", "size": 84, "lines": ["Satu keluarga", "[setengah dunia]"], "words": ["Satu", "setengah"] }
```

### Maskot (semua adegan)
- `"mascot": false` = tanpa naga.
- Objek untuk menimpa default, misalnya:
```json
"mascot": { "scale": 0.7, "y": 1330, "facing": 1,
  "pos": [{ "t": 0, "x": -200 }, { "t": 1.0, "x": 180 }],
  "actions": [{ "t": 0, "a": "idle" }, { "t": 1.2, "a": "point", "angle": -0.3 }, { "t": 2.5, "a": "wave" }] }
```
- Aksi: `idle`, `point` (angle radian; 0 = lurus ke depan, negatif = ke atas), `present`, `wave`, `surprised`, `think`, `nod`. Saat posisi berubah antar keyframe, naga otomatis berjalan.
- `"talk": false` mematikan gerak mulut.
- Lihat semua pose: `node preview.js <project> poses`.

## sfx manual

```json
"sfx": [
  { "sound": "zip", "seg": "s01", "at": 0 },
  { "sound": "boom", "seg": "s05", "word": "1945" },
  { "sound": "thud", "seg": "s07", "at": 0.05, "offset": 0 }
]
```
Suara tersedia: `whoosh`, `boom`, `thud`, `tick`, `pop`, `ding`, `zip`, `riser`, `scan`, `shutter`. Semua disintesis, jadi tidak ada masalah lisensi.
`autoSfx: false` mematikan SFX otomatis (whoosh masuk MG + suara bawaan adegan).
