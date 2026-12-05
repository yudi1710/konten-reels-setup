#!/usr/bin/env node
// Pratinjau cepat tanpa render penuh.
//   node preview.js <folder-project> mg <id-segmen> [t1,t2,...]   -> build/preview_<id>.png (pakai timing VO asli bila sudah ada)
//   node preview.js <folder-project> final [jumlah]               -> build/final_sheet.png dari video jadi
//   node preview.js <folder-project> poses                        -> build/poses.png (semua aksi maskot)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const FF = require('@ffmpeg-installer/ffmpeg').path;
const FP = require('@ffprobe-installer/ffprobe').path;
const core = require('./mg/core');
const { makeRenderer } = require('./mg/render');
const { drawDragon, ACTIONS } = require('./mg/mascot');

const [projArg, mode, a, b] = process.argv.slice(2);
const PROJ = path.resolve(projArg || '.');
const cfg = fs.existsSync(path.join(PROJ, 'project.json')) ? JSON.parse(fs.readFileSync(path.join(PROJ, 'project.json'), 'utf8')) : { segments: [] };
const th = core.mergeTheme(cfg.theme);
const B = path.join(PROJ, 'build'); fs.mkdirSync(B, { recursive: true });

function strip(canvases, out, cw = 360) {
  const ch = Math.round(cw * 16 / 9), c = createCanvas(canvases.length * cw, ch), x = c.getContext('2d');
  canvases.forEach((k, i) => x.drawImage(k, i * cw, 0, cw, ch));
  fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
}

(async () => {
  if (mode === 'mg') {
    const s = cfg.segments.find((x) => x.id === a);
    if (!s) throw new Error('segmen tidak ada: ' + a);
    let words = [], D = s.previewDur || 5;
    const wf = path.join(B, 'vo', s.id + '.words.json');
    if (fs.existsSync(wf)) {
      const m = JSON.parse(fs.readFileSync(wf, 'utf8')).Metadata.filter((x) => x.Type === 'WordBoundary');
      const a0 = m[0].Data.Offset / 1e7 - 0.04, last = m[m.length - 1].Data;
      words = m.map((x) => ({ w: x.Data.text.Text.replace(/[^\p{L}\p{N}]/gu, ''), rel: 0.1 + x.Data.Offset / 1e7 - a0, d: x.Data.Duration / 1e7 }));
      D = 0.1 + (last.Offset + last.Duration) / 1e7 + 0.18 - a0 + (cfg.gap ?? 0.3) + (s.hold || 0);
    }
    const ts = b ? b.split(',').map(Number) : [0.4, D * 0.35, D * 0.65, D - 0.4];
    const r = makeRenderer(s.scene, { D, th, words, p: s.params || {} }, { motionBlur: 1 });
    const cs = ts.map((t) => { const k = createCanvas(core.W, core.H); k.getContext('2d').drawImage(r(t), 0, 0); return k; });
    return strip(cs, path.join(B, `preview_${a}.png`));
  }
  if (mode === 'poses') {
    const cs = Object.keys(ACTIONS).map((act) => {
      const k = createCanvas(core.W, core.H), g = k.getContext('2d'); core.backdrop(g, th, 1);
      drawDragon(g, th, { pos: [{ t: 0, x: 540 }], y: 1450, scale: 1.4, actions: [{ t: 0, a: act, angle: -0.4 }] }, act === 'surprised' ? 0.2 : 1, null);
      g.fillStyle = '#fff'; g.font = '60px Display'; g.fillText(act, 60, 200); return k;
    });
    return strip(cs, path.join(B, 'poses.png'), 300);
  }
  if (mode === 'final') {
    const vid = cfg.out ? path.resolve(PROJ, cfg.out) : path.join(PROJ, 'final.mp4');
    const dur = parseFloat(execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vid]).toString());
    const n = Number(a) || 14, cs = [];
    for (let i = 0; i < n; i++) {
      const o = path.join(B, `f_${i}.png`), t = (dur * (i + 0.5)) / n;
      execFileSync(FF, ['-v', 'error', '-y', '-ss', t.toFixed(2), '-i', vid, '-frames:v', '1', '-vf', 'scale=270:480', o]);
      cs.push(await loadImage(o));
    }
    const cols = 7, c = createCanvas(cols * 270, Math.ceil(n / cols) * 480), x = c.getContext('2d');
    cs.forEach((im, i) => x.drawImage(im, (i % cols) * 270, Math.floor(i / cols) * 480));
    const out = path.join(B, 'final_sheet.png'); fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
    return;
  }
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 5).join('\n'));
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
