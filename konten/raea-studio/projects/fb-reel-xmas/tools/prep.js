// TTS per segmen (Edge, Ardi) -> assets/vo/*.mp3 + words, lalu assets/vo.wav dan compositions/timeline.gen.ts
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ENG = path.join(process.env.USERPROFILE, '.claude/skills/reel-dokumenter/engine');
const { MsEdgeTTS, OUTPUT_FORMAT } = require(path.join(ENG, 'node_modules/msedge-tts'));
const FF = path.join(process.env.USERPROFILE, '.raea/bin/ffmpeg.exe');
const P = path.resolve(__dirname, '..'), cfg = JSON.parse(fs.readFileSync(path.join(P, 'script.json'), 'utf8'));
const VO = path.join(P, 'assets/vo'); fs.mkdirSync(VO, { recursive: true });
(async () => {
  for (const s of cfg.segments) {
    const key = crypto.createHash('md5').update([s.tts || s.vo, cfg.voice, cfg.rate, cfg.pitch].join('|')).digest('hex');
    const kf = path.join(VO, s.id + '.key');
    if (fs.existsSync(kf) && fs.readFileSync(kf, 'utf8') === key) continue;
    const tt = new MsEdgeTTS();
    await tt.setMetadata(cfg.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
    const { audioFilePath, metadataFilePath } = await tt.toFile(VO, s.tts || s.vo, { rate: cfg.rate, pitch: cfg.pitch });
    fs.renameSync(audioFilePath, path.join(VO, s.id + '.mp3')); fs.renameSync(metadataFilePath, path.join(VO, s.id + '.words.json'));
    fs.writeFileSync(kf, key); tt.close(); console.log('TTS', s.id);
  }
  const FPS = cfg.fps, GAP = cfg.gap, LEAD = cfg.lead; let cur = 0; const out = [];
  for (const s of cfg.segments) {
    const meta = JSON.parse(fs.readFileSync(path.join(VO, s.id + '.words.json'), 'utf8')).Metadata.filter((m) => m.Type === 'WordBoundary');
    const w = meta.map((m) => ({ t: m.Data.text.Text, a: m.Data.Offset / 1e7, d: m.Data.Duration / 1e7 }));
    if (s.tts) { const shown = s.vo.split(/\s+/); if (shown.length !== w.length) throw new Error(s.id + ': tts/vo word count ' + w.length + ' vs ' + shown.length); w.forEach((x, i) => { x.t = shown[i]; }); }
    const trimA = Math.max(0, w[0].a - 0.04), last = w[w.length - 1], trimB = last.a + last.d + 0.18;
    const dur = Math.round((LEAD + trimB - trimA + GAP + (s.hold || 0)) * FPS);
    out.push({ id: s.id, vo: s.vo, from: cur, dur, trimA, trimB,
      words: w.map((x) => ({ text: x.t, from: cur + Math.round((LEAD + x.a - trimA) * FPS), to: cur + Math.round((LEAD + x.a - trimA + x.d) * FPS) })) });
    cur += dur;
  }
  // vo.wav
  const total = cur / FPS, inputs = [], fl = [], lab = [];
  out.forEach((s, i) => { inputs.push('-i', path.join(VO, s.id + '.mp3')); const ms = Math.round((s.from / FPS + LEAD) * 1000);
    fl.push(`[${i}:a]atrim=${s.trimA.toFixed(3)}:${s.trimB.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=${(s.trimB - s.trimA - 0.07).toFixed(3)}:d=0.07,aresample=48000,highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,adelay=${ms},apad=whole_dur=${total}[v${i}]`); lab.push(`[v${i}]`); });
  fl.push(`${lab.join('')}amix=inputs=${lab.length}:normalize=0,atrim=0:${total},loudnorm=I=-17:TP=-4:LRA=7,alimiter=limit=0.6:level=disabled[o]`);
  execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', fl.join(';'), '-map', '[o]', '-ac', '1', path.join(P, 'assets/vo.wav')]);
  fs.writeFileSync(path.join(P, 'compositions/timeline.gen.ts'), '// dibuat oleh tools/prep.js, jangan diedit\nexport const FPS = 30;\nexport const TOTAL = ' + cur + ';\nexport const SEGS = ' + JSON.stringify(out.map(({ trimA, trimB, ...r }) => r), null, 1) + ' as const;\n');
  console.log('total', total.toFixed(2), 's,', cur, 'frames'); out.forEach((s) => console.log(s.id, (s.from / FPS).toFixed(1), (s.dur / FPS).toFixed(2)));
})();
