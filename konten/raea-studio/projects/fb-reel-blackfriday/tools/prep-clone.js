// Dari assets/vo/<id>.wav (suara clone) + <id>.words.json (whisper) -> assets/vo.wav dan compositions/timeline.gen.ts.
// Teks layar tetap dari script.json; waktu tiap kata dipetakan dari posisi huruf ke waktu ucapan whisper.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const FF = path.join(process.env.USERPROFILE, '.raea/bin/ffmpeg.exe');
const P = path.resolve(__dirname, '..'), cfg = JSON.parse(fs.readFileSync(path.join(P, 'script.json'), 'utf8'));
const VO = path.join(P, 'assets/vo'), FPS = cfg.fps, GAP = cfg.gap, LEAD = cfg.lead;
const norm = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
function mapWords(vo, ww) {
  const shown = vo.split(/\s+/);
  if (ww.length === shown.length) return shown.map((t, i) => ({ t, a: ww[i].a, b: ww[i].b }));
  // anchors: char offset of each whisper word -> its start/end time
  const totW = ww.reduce((n, x) => n + norm(x.t).length, 0) || 1;
  const anch = []; let c = 0;
  for (const x of ww) { const l = norm(x.t).length; anch.push([c / totW, x.a]); c += l; anch.push([c / totW, x.b]); }
  const at = (fr) => { for (let i = 1; i < anch.length; i++) if (fr <= anch[i][0]) { const [f0, t0] = anch[i - 1], [f1, t1] = anch[i]; return f1 > f0 ? t0 + (t1 - t0) * (fr - f0) / (f1 - f0) : t1; } return anch[anch.length - 1][1]; };
  const totS = shown.reduce((n, t) => n + norm(t).length, 0) || 1; let k = 0;
  return shown.map((t) => { const l = norm(t).length, a = at(k / totS), b = at((k + l) / totS); k += l; return { t, a, b }; });
}
let cur = 0; const out = [];
for (const s of cfg.segments) {
  const ww = JSON.parse(fs.readFileSync(path.join(VO, s.id + '.words.json'), 'utf8'));
  const w = mapWords(s.vo, ww);
  const trimA = Math.max(0, w[0].a - 0.06), trimB = w[w.length - 1].b + 0.2;
  const dur = Math.round((LEAD + trimB - trimA + GAP + (s.hold || 0)) * FPS);
  out.push({ id: s.id, vo: s.vo, from: cur, dur, trimA, trimB,
    words: w.map((x) => ({ text: x.t, from: cur + Math.round((LEAD + x.a - trimA) * FPS), to: cur + Math.round((LEAD + x.b - trimA) * FPS) })) });
  cur += dur;
}
const total = cur / FPS, inputs = [], fl = [], lab = [];
out.forEach((s, i) => { inputs.push('-i', path.join(VO, s.id + '.wav')); const ms = Math.round((s.from / FPS + LEAD) * 1000);
  fl.push(`[${i}:a]atrim=${s.trimA.toFixed(3)}:${s.trimB.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${(s.trimB - s.trimA - 0.08).toFixed(3)}:d=0.08,aresample=48000,highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,adelay=${ms},apad=whole_dur=${total}[v${i}]`); lab.push(`[v${i}]`); });
fl.push(`${lab.join('')}amix=inputs=${lab.length}:normalize=0,atrim=0:${total},loudnorm=I=-17:TP=-4:LRA=7,alimiter=limit=0.6:level=disabled[o]`);
execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', fl.join(';'), '-map', '[o]', '-ac', '1', path.join(P, 'assets/vo.wav')]);
fs.writeFileSync(path.join(P, 'compositions/timeline.gen.ts'), '// dibuat oleh tools/prep-clone.js, jangan diedit\nexport const FPS = 30;\nexport const TOTAL = ' + cur + ';\nexport const SEGS = ' + JSON.stringify(out.map(({ trimA, trimB, ...r }) => r), null, 1) + ' as const;\n');
console.log('total', total.toFixed(2), 's,', cur, 'frames'); out.forEach((s) => console.log(s.id, (s.from / FPS).toFixed(1), (s.dur / FPS).toFixed(2)));
