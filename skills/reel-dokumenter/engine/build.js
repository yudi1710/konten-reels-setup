#!/usr/bin/env node
// Render Reels dokumenter dari project.json.
// Pakai: node build.js <folder-project> [--only s01,s03] [--skip-tts]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const FF = require('@ffmpeg-installer/ffmpeg').path;
const core = require('./mg/core');
const { makeRenderer, scenes } = require('./mg/render');
const { synthSfx, synthMusic } = require('./audio');
const { W, H, FPS } = core;

const args = process.argv.slice(2);
const PROJ = path.resolve(args.find((a) => !a.startsWith('--')) || '.');
const ONLY = (args[args.indexOf('--only') + 1] || '').split(',').filter((x) => args.includes('--only') && x);
const cfg = JSON.parse(fs.readFileSync(path.join(PROJ, 'project.json'), 'utf8'));
const segs = cfg.segments;
const FOOT = path.join(PROJ, 'footage');
const B = path.join(PROJ, 'build');
const VO = path.join(B, 'vo');
const TMP = path.join(B, 'tmp');
fs.mkdirSync(TMP, { recursive: true });
const th = core.mergeTheme(cfg.theme);
const ff = (a) => execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
const ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', String(cfg.crf ?? 23), '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', '-r', String(FPS)];
const log = (...m) => console.log('·', ...m);

// ---------- 1. TTS + timeline ----------
async function tts() {
  fs.mkdirSync(VO, { recursive: true });
  const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
  const voice = cfg.voice || 'id-ID-ArdiNeural', rate = cfg.rate || '+12%', pitch = cfg.pitch || '-2Hz';
  for (const s of segs) {
    const key = crypto.createHash('md5').update([s.vo, voice, rate, pitch].join('|')).digest('hex');
    const kf = path.join(VO, s.id + '.key');
    if (fs.existsSync(kf) && fs.readFileSync(kf, 'utf8') === key && fs.existsSync(path.join(VO, s.id + '.words.json'))) continue;
    const tt = new MsEdgeTTS();
    await tt.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
    const { audioFilePath, metadataFilePath } = await tt.toFile(VO, s.vo, { rate, pitch });
    fs.renameSync(audioFilePath, path.join(VO, s.id + '.mp3'));
    fs.renameSync(metadataFilePath, path.join(VO, s.id + '.words.json'));
    fs.writeFileSync(kf, key); tt.close();
    log('TTS', s.id);
  }
}

const GAP = cfg.gap ?? 0.3, LEAD = 0.1;
function timeline() {
  let cur = 0;
  for (const s of segs) {
    const meta = JSON.parse(fs.readFileSync(path.join(VO, s.id + '.words.json'), 'utf8')).Metadata.filter((m) => m.Type === 'WordBoundary');
    const words = meta.map((m) => ({ w: m.Data.text.Text.replace(/[^\p{L}\p{N}\-]/gu, ''), a: m.Data.Offset / 1e7, d: m.Data.Duration / 1e7 }));
    const last = words[words.length - 1];
    s.trimA = Math.max(0, words[0].a - 0.04);
    s.trimB = last.a + last.d + 0.18;
    s.words = words.map((x) => ({ ...x, rel: LEAD + (x.a - s.trimA) }));
    s.dur = Math.round((LEAD + (s.trimB - s.trimA) + GAP + (s.hold || 0)) * FPS) / FPS;
    s.start = cur; cur += s.dur;
  }
  return cur;
}
const wordAt = (s, w, fallback = 0) => {
  if (w == null) return fallback;
  const rx = new RegExp('^' + String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const hit = s.words.find((x) => rx.test(x.w));
  if (!hit) { console.warn(`  ! kata "${w}" tidak ada di VO ${s.id}, pakai ${fallback}s`); return fallback; }
  return hit.rel;
};

// ---------- 2. Footage ----------
const GRADES = {
  doc: 'eq=contrast=1.08:saturation=0.82:brightness=-0.03,colorbalance=rs=-0.04:bs=0.05:rh=0.05:bh=-0.03,unsharp=5:5:0.6,vignette=PI/5',
  warm: 'eq=contrast=1.06:saturation=0.9:brightness=-0.02,colorbalance=rs=0.04:bs=-0.04:rh=0.06:bh=-0.05,unsharp=5:5:0.5,vignette=PI/5',
  cold: 'eq=contrast=1.1:saturation=0.7:brightness=-0.04,colorbalance=rs=-0.06:bs=0.08,unsharp=5:5:0.5,vignette=PI/5',
  sepia: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,eq=contrast=1.12:brightness=-0.04,noise=alls=6:allf=t,vignette=PI/4',
  archive: 'format=gray,eq=contrast=1.18:brightness=-0.02,noise=alls=8:allf=t,format=yuv420p,vignette=PI/4',
};
function renderShot(sh, dur, out) {
  const N = Math.round(dur * FPS), z0 = sh.z0 ?? 1, z1 = sh.z1 ?? 1.08;
  const zp = (w, h) => `zoompan=z='${z0}+(${z1 - z0})*on/${N}':d=1:x='iw/2-(iw/zoom/2)+(${sh.pan || 0})*iw*on/${N}':y='ih/2-(ih/zoom/2)':s=${w}x${h}:fps=${FPS}`;
  const grade = GRADES[sh.grade || 'doc'];
  const flash = sh.flash ? ',fade=in:st=0:d=0.35:color=white' : sh.fadeIn ? ',fade=in:st=0:d=0.25' : '';
  const src = path.join(FOOT, sh.src);
  if (!fs.existsSync(src)) throw new Error('Footage tidak ada: ' + src);
  const photo = /\.(jpe?g|png|webp)$/i.test(sh.src);
  const input = photo ? ['-loop', '1', '-framerate', String(FPS), '-t', String(dur + 0.2), '-i', src] : ['-ss', String(sh.ss || 0), '-t', String(dur + 0.5), '-i', src];
  if (sh.framed) {
    const fh = Math.round((W * (sh.aspect || 0.64)) / 2) * 2;
    const vf = `[0:v]fps=${FPS},split[a][b];[a]scale=-2:${H},crop=${W}:${H},boxblur=30:3,eq=brightness=-0.28[bg];` +
      `[b]scale=${W * 2}:-2,${zp(W, fh)},${grade}[fg];[bg][fg]overlay=0:(H-h)/2-140,trim=duration=${dur},setsar=1${flash}[v]`;
    ff([...input, '-filter_complex', vf, '-map', '[v]', '-an', ...ENC, '-t', String(dur), out]);
    return;
  }
  const vf = `fps=${FPS},crop='min(iw,ih*9/16)':ih:'(iw-min(iw,ih*9/16))*${sh.cx ?? 0.5}':0,scale=${W * 2}:${H * 2}:flags=lanczos,${zp(W, H)},${grade},trim=duration=${dur},setsar=1${flash}`;
  ff([...input, '-vf', vf, '-an', ...ENC, '-t', String(dur), out]);
}

async function renderMG(s, out) {
  const N = Math.round(s.dur * FPS);
  const env = { D: s.dur, th, words: s.words, p: s.params || {} };
  const r = makeRenderer(s.scene, env, { motionBlur: cfg.motionBlur ?? 3 });
  const p = spawn(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'fade=in:st=0:d=0.18,format=yuv420p', ...ENC, out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < N; i++) {
    const c = r(i / FPS);
    const buf = Buffer.from(c.getContext('2d').getImageData(0, 0, W, H).data.buffer);
    if (!p.stdin.write(buf)) await new Promise((res) => p.stdin.once('drain', res));
  }
  p.stdin.end();
  await new Promise((res, rej) => p.on('close', (code) => (code ? rej(new Error('ffmpeg MG ' + code)) : res())));
}

// ---------- 3. Overlay: teks layar, tag, badge ----------
function captionPng(lines, out) {
  const c = createCanvas(W, H), x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = 92, baseY = (cfg.captionY ?? 1470) - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => {
    let size = 76; x.font = `${size}px Display`;
    while (x.measureText(ln).width > W - 120) { size -= 4; x.font = `${size}px Display`; }
    const y = baseY + i * lh;
    x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 24; x.shadowOffsetY = 4;
    x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,0.75)'; x.lineJoin = 'round'; x.strokeText(ln, W / 2, y);
    x.shadowBlur = 0; x.shadowOffsetY = 0;
    x.fillStyle = i === lines.length - 1 && lines.length > 1 ? th.accent : th.ink;
    x.fillText(ln, W / 2, y);
  });
  fs.writeFileSync(out, c.toBuffer('image/png'));
}
function tagPng(label, out) {
  const c = createCanvas(W, H), x = c.getContext('2d');
  x.font = '34px Body'; x.letterSpacing = '6px';
  const tw = x.measureText(label).width;
  x.fillStyle = 'rgba(7,9,12,0.62)'; x.fillRect(70, 250, tw + 70, 66);
  x.fillStyle = th.accent; x.fillRect(70, 250, 8, 66);
  x.fillStyle = th.ink; x.textBaseline = 'middle'; x.fillText(label, 100, 284);
  fs.writeFileSync(out, c.toBuffer('image/png'));
}
function badgePng(b, out) {
  const c = createCanvas(W, H), x = c.getContext('2d');
  const cx = W / 2, top = b.y ?? 360;
  const glow = x.createRadialGradient(cx, top + 200, 40, cx, top + 200, 440);
  glow.addColorStop(0, 'rgba(5,7,10,0.72)'); glow.addColorStop(1, 'rgba(5,7,10,0)');
  x.fillStyle = glow; x.fillRect(0, 0, W, 1200);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if ((b.style || 'plate') === 'plate') {
    const tw = 250, thh = 420;
    x.save(); x.shadowColor = th.accent; x.shadowBlur = 50;
    const g = x.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0);
    g.addColorStop(0, '#6f6f72'); g.addColorStop(0.35, '#ececef'); g.addColorStop(0.55, '#b5b5ba'); g.addColorStop(1, '#5d5d61');
    x.fillStyle = g; x.beginPath(); x.roundRect(cx - tw / 2, top, tw, thh, [40, 40, 110, 110]); x.fill(); x.restore();
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.beginPath(); x.roundRect(cx - tw / 2 + 14, top + 14, tw - 28, thh - 28, [30, 30, 96, 96]); x.stroke();
    x.fillStyle = '#0b0d10'; x.beginPath(); x.roundRect(cx - 50, top + 34, 100, 54, 27); x.fill();
    let size = 96; x.font = `${size}px Display`;
    while (x.measureText(b.text).width > tw - 50) { size -= 4; x.font = `${size}px Display`; }
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillText(b.text, cx + 2, top + 235);
    x.fillStyle = '#3a3a3e'; x.fillText(b.text, cx, top + 232);
    x.strokeStyle = th.accent; x.lineWidth = 5; x.beginPath(); x.roundRect(cx - tw / 2 - 26, top - 26, tw + 52, thh + 52, [56, 56, 130, 130]); x.stroke();
  } else {
    x.font = '64px Display'; const w = x.measureText(b.text).width + 90;
    x.fillStyle = th.accent; x.beginPath(); x.roundRect(cx - w / 2, top, w, 110, 55); x.fill();
    x.fillStyle = '#120b05'; x.fillText(b.text, cx, top + 58);
  }
  fs.writeFileSync(out, c.toBuffer('image/png'));
}

// Subtitle sinkron: potongan 2-5 kata persis seperti yang diucapkan TTS, kata aktif berwarna aksen
// Tanda baca naskah dipetakan ke kata TTS (urut) supaya subtitle terpotong di akhir kalimat/koma
function punctMarks(vo, words) {
  const norm = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const toks = vo.split(/\s+/).filter(Boolean);
  const marks = new Array(words.length).fill('');
  let j = 0;
  words.forEach((w, i) => {
    for (let k = j; k < Math.min(toks.length, j + 3); k++) {
      if (norm(toks[k]).startsWith(norm(w.w)) || norm(w.w).startsWith(norm(toks[k]))) {
        const m = toks[k].match(/[.,!?;:]+$/); marks[i] = m ? m[0] : ''; j = k + 1; break;
      }
    }
  });
  return marks;
}
function chunkWords(words, vo) {
  const chunks = []; let cur = [];
  const len = (arr) => arr.map((w) => w.w).join(' ').length;
  const marks = vo ? punctMarks(vo, words) : [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const pause = prev && w.rel - (prev.rel + prev.d) > 0.14;
    const sentenceEnd = prev && /[.!?]/.test(marks[i - 1] || '');
    const comma = prev && /[,;:]/.test(marks[i - 1] || '') && cur.length >= 2;
    if (cur.length && (sentenceEnd || comma || pause || cur.length >= 5 || len([...cur, w]) > 24)) { chunks.push(cur); cur = []; }
    cur.push(w);
  });
  if (cur.length) chunks.push(cur);
  // gabung potongan satu kata ke sebelumnya, tapi jangan melewati akhir kalimat
  for (let i = chunks.length - 1; i > 0; i--) {
    const prevLast = chunks[i - 1][chunks[i - 1].length - 1];
    const endsSentence = /[.!?]/.test(marks[words.indexOf(prevLast)] || '');
    if (chunks[i].length === 1 && !endsSentence && len(chunks[i - 1]) + chunks[i][0].w.length < 30) { chunks[i - 1].push(...chunks[i]); chunks.splice(i, 1); }
  }
  return chunks;
}
function syncCaptionPng(chunk, active, out) {
  const c = createCanvas(W, H), x = c.getContext('2d');
  const words = chunk.map((w) => w.w.toUpperCase());
  let lines = [words];
  if (words.join(' ').length > 14 && words.length > 1) {
    let best = 1, bestDiff = 1e9;
    for (let k = 1; k < words.length; k++) {
      const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
      if (d < bestDiff) { bestDiff = d; best = k; }
    }
    lines = [words.slice(0, best), words.slice(best)];
  }
  let size = 80; x.font = size + 'px Display';
  const widest = () => Math.max(...lines.map((l) => x.measureText(l.join(' ')).width));
  while (widest() > W - 120 && size > 40) { size -= 4; x.font = size + 'px Display'; }
  const lh = size * 1.18, baseY = (cfg.captionY ?? 1470) - ((lines.length - 1) * lh) / 2;
  x.textBaseline = 'middle'; x.lineJoin = 'round';
  let idx = 0;
  lines.forEach((ln, li) => {
    const space = x.measureText(' ').width;
    let cx = W / 2 - x.measureText(ln.join(' ')).width / 2; const y = baseY + li * lh;
    ln.forEach((wd) => {
      const wdw = x.measureText(wd).width;
      x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 22; x.shadowOffsetY = 4;
      x.lineWidth = 11; x.strokeStyle = 'rgba(0,0,0,0.8)'; x.strokeText(wd, cx, y);
      x.shadowBlur = 0; x.shadowOffsetY = 0;
      x.fillStyle = idx === active ? th.accent : th.ink; x.fillText(wd, cx, y);
      cx += wdw + space; idx++;
    });
  });
  fs.writeFileSync(out, c.toBuffer('image/png'));
}
function syncOverlays(s) {
  const ov = [], chunks = chunkWords(s.words, s.vo);
  chunks.forEach((ch, ci) => {
    const end = ci + 1 < chunks.length ? chunks[ci + 1][0].rel : s.dur - 0.05;
    ch.forEach((w, wi) => {
      const f = path.join(TMP, 'sub_' + s.id + '_' + ci + '_' + wi + '.png'); syncCaptionPng(ch, wi, f);
      const a = w.rel;
      const b = wi + 1 < ch.length ? ch[wi + 1].rel : end;
      ov.push({ f, a, b, fadeIn: 0, fadeOut: 0 });
    });
  });
  return ov;
}

function compose(s, base, out) {
  const ov = [];
  if ((cfg.captionMode || 'sync') === 'sync') ov.push(...syncOverlays(s));
  else if (s.caption) { const f = path.join(TMP, 'cap_' + s.id + '.png'); captionPng(s.caption.split('\n'), f); ov.push({ f, a: 0.08, b: s.dur, slide: true }); }
  (s.tags || []).forEach((tg, i) => {
    const f = path.join(TMP, `tag_${s.id}_${i}.png`); tagPng(tg.text, f);
    let a = tg.from ?? 0.2, b = tg.to ?? s.dur - 0.1;
    if (tg.shot != null && s._shotSpans) { a = s._shotSpans[tg.shot][0] + 0.2; b = s._shotSpans[tg.shot][1] - 0.05; }
    ov.push({ f, a, b, slide: false });
  });
  (s.badges || []).forEach((bd, i) => {
    const f = path.join(TMP, `badge_${s.id}_${i}.png`); badgePng(bd, f);
    ov.push({ f, a: bd.word ? wordAt(s, bd.word, 0.3) : bd.at ?? 0.3, b: bd.until ?? s.dur - 0.3, slide: true });
  });
  if (!ov.length) { fs.copyFileSync(base, out); return; }
  const inputs = ['-i', base], fl = []; let prev = '0:v';
  ov.forEach((o, i) => {
    inputs.push('-loop', '1', '-framerate', String(FPS), '-t', String(s.dur), '-i', o.f);
    const fi = o.fadeIn ?? 0.18, fd = o.fadeOut ?? 0.12, fo = Math.max(o.a, o.b - fd);
    const fades = [fi > 0 ? 'fade=in:st=' + o.a.toFixed(3) + ':d=' + fi + ':alpha=1' : null, fd > 0 ? 'fade=out:st=' + fo.toFixed(3) + ':d=' + fd + ':alpha=1' : null].filter(Boolean).join(',');
    fl.push('[' + (i + 1) + ':v]format=rgba' + (fades ? ',' + fades : '') + '[o' + i + ']');
    const y = o.slide ? `'if(lt(t,${o.a.toFixed(3)}+0.25),36*(1-(t-${o.a.toFixed(3)})/0.25),0)'` : '0';
    fl.push(`[${prev}][o${i}]overlay=x=0:y=${y}:enable='gte(t,${o.a.toFixed(3)})*lt(t,${o.b.toFixed(3)})'[v${i}]`);
    prev = `v${i}`;
  });
  ff([...inputs, '-filter_complex', fl.join(';'), '-map', `[${prev}]`, '-an', ...ENC, '-t', String(s.dur), out]);
}

// ---------- 4. Audio ----------
function buildAudio(TOTAL) {
  const SR = 48000, LEN = Math.round(TOTAL * SR);
  const S = Object.fromEntries(segs.map((s) => [s.id, s]));
  const ev = [];
  const autoSfx = cfg.autoSfx !== false;
  segs.forEach((s, i) => {
    if (autoSfx && s.type === 'mg') {
      if (i > 0) ev.push(['whoosh', s.start - 0.22]);
      const sc = scenes[s.scene];
      if (sc && sc.sfx) sc.sfx({ D: s.dur, th, words: s.words, p: s.params || {} }).forEach((e) => ev.push([e.sound, s.start + e.at]));
    }
  });
  (cfg.sfx || []).forEach((e) => { const s = S[e.seg]; if (!s) return; ev.push([e.sound, s.start + (e.word ? wordAt(s, e.word, e.at || 0) : e.at || 0) + (e.offset || 0)]); });
  const files = synthSfx(TMP, ff);
  const inputs = [], fl = [], labels = [];
  segs.forEach((s, i) => {
    inputs.push('-i', path.join(VO, s.id + '.mp3'));
    const ms = Math.round((s.start + LEAD) * 1000);
    fl.push(`[${i}:a]atrim=${s.trimA.toFixed(3)}:${s.trimB.toFixed(3)},asetpts=PTS-STARTPTS,aresample=${SR},aformat=channel_layouts=stereo,highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,volume=1.5,adelay=${ms}|${ms},apad=whole_len=${LEN}[v${i}]`);
    labels.push(`[v${i}]`);
  });
  let k = segs.length;
  if ((cfg.music || 'dark-drone') !== 'none') {
    inputs.push('-i', synthMusic(TMP, ff, cfg.music || 'dark-drone', TOTAL));
    fl.push(`[${k}:a]atrim=0:${TOTAL},apad=whole_len=${LEN}[mus]`); labels.push('[mus]'); k++;
  }
  ev.forEach(([name, at], j) => {
    if (!files[name]) { console.warn('  ! sfx tidak dikenal:', name); return; }
    inputs.push('-i', files[name]);
    const ms = Math.max(0, Math.round(at * 1000));
    fl.push(`[${k}:a]adelay=${ms}|${ms},apad=whole_len=${LEN}[e${j}]`); labels.push(`[e${j}]`); k++;
  });
  const n = labels.length;
  fl.push(`${labels.join('')}amix=inputs=${n}:duration=first:dropout_transition=0,volume=${n},atrim=0:${TOTAL},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=${SR}[aout]`);
  const out = path.join(B, 'audio.m4a');
  ff([...inputs, '-filter_complex', fl.join(';'), '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k', out]);
  log('SFX:', ev.map(([n2, a]) => `${n2}@${a.toFixed(1)}`).join(' '));
  return out;
}

// ---------- 5. Rakit ----------
(async () => {
  if (!args.includes('--skip-tts')) await tts();
  const TOTAL = timeline();
  log(`durasi ${TOTAL.toFixed(2)} dtk`);
  let mg = 0; segs.forEach((s) => { if (s.type === 'mg') mg += s.dur; });
  log(`rasio footage/MG = ${Math.round(100 - (mg / TOTAL) * 100)}/${Math.round((mg / TOTAL) * 100)}`);
  const parts = [];
  for (const s of segs) {
    const out = path.join(TMP, s.id + '.mp4');
    parts.push(out);
    if (ONLY.length && !ONLY.includes(s.id) && fs.existsSync(out)) continue;
    log('render', s.id, s.type, s.dur.toFixed(2) + 's');
    const base = path.join(TMP, s.id + '_base.mp4');
    const reuse = args.includes('--compose-only') && fs.existsSync(base);
    if (reuse) { /* pakai base lama, hanya rakit ulang teks */ }
    else if (s.type === 'mg') await renderMG(s, base);
    else {
      const list = s.shots;
      const fr = list.map((sh) => sh.f ?? 1 / list.length), sum = fr.reduce((a, b) => a + b, 0);
      const durs = fr.map((f) => Math.round((f / sum) * s.dur * FPS) / FPS);
      durs[durs.length - 1] = +(s.dur - durs.slice(0, -1).reduce((a, b) => a + b, 0)).toFixed(4);
      let acc = 0; s._shotSpans = durs.map((d) => [acc, (acc += d)]);
      const sub = list.map((sh, i) => { const o = path.join(TMP, `${s.id}_${i}.mp4`); renderShot(sh, durs[i], o); return o; });
      const lf = path.join(TMP, s.id + '.txt');
      fs.writeFileSync(lf, sub.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
      ff(['-f', 'concat', '-safe', '0', '-i', lf, '-c', 'copy', base]);
    }
    if (!s._shotSpans && s.shots) { let acc = 0; const fr = s.shots.map((sh) => sh.f ?? 1 / s.shots.length); s._shotSpans = fr.map((f) => [acc, (acc += f * s.dur)]); }
    compose(s, base, out);
  }
  const lf = path.join(TMP, 'all.txt');
  fs.writeFileSync(lf, parts.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
  const video = path.join(B, 'video.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', lf, '-c', 'copy', video]);
  const audio = buildAudio(TOTAL);
  const out = cfg.out ? path.resolve(PROJ, cfg.out) : path.join(PROJ, 'final.mp4');
  ff(['-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', String(TOTAL), '-movflags', '+faststart', out]);
  fs.writeFileSync(path.join(B, 'timeline.json'), JSON.stringify(segs.map(({ id, type, start, dur }) => ({ id, type, start, dur })), null, 2));
  log('SELESAI', out);
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
