// Inti motion graphic: easing, path halus, teks kinetik, latar, grain.
const fs = require('fs');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

for (const [name, file] of [['Display', 'seguibl.ttf'], ['Body', 'seguisb.ttf'], ['Cond', 'bahnschrift.ttf'], ['Regular', 'segoeui.ttf']]) {
  const p = 'C:/Windows/Fonts/' + file;
  if (fs.existsSync(p)) GlobalFonts.registerFromPath(p, name);
}

const W = 1080, H = 1920, FPS = 30;

const DEFAULT_THEME = {
  bg0: '#05070a', bg1: '#111821', ink: '#EDEAE4', dim: 'rgba(237,234,228,0.5)', faint: 'rgba(237,234,228,0.09)',
  accent: '#E08A3C', accent2: '#5BB4D9', danger: '#D0563F',
  dragon: { body: '#E08A3C', shade: '#A9561A', belly: '#F7DEB4', wing: '#6B2C14', horn: '#F4E8D2', line: '#1A110A', pupil: '#1A110A' },
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, d) => clamp((t - a) / d);
const EASE = {
  linear: (t) => t,
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
};
const ez = (name, t) => EASE[name](clamp(t));

function mergeTheme(t) {
  const base = JSON.parse(JSON.stringify(DEFAULT_THEME));
  if (!t) return base;
  return { ...base, ...t, dragon: { ...base.dragon, ...(t.dragon || {}) } };
}

// Path halus tertutup/terbuka lewat titik (Catmull-Rom -> bezier)
function smoothPath(ctx, pts, closed = true) {
  const n = pts.length;
  const P = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

// Teks muncul per huruf dari balik mask. y = garis tengah teks.
function revealText(ctx, str, x, y, o) {
  const size = o.size || 60;
  ctx.save();
  ctx.font = `${size}px ${o.font || 'Display'}`;
  ctx.textBaseline = 'alphabetic';
  const sp = o.spacing || 0;
  const chars = [...str];
  const ws = chars.map((c) => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * Math.max(0, chars.length - 1);
  let cx = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  const base = y + size * 0.36;
  if (o.mask !== false) { ctx.beginPath(); ctx.rect(cx - 40, base - size * 1.05, total + 80, size * 1.35); ctx.clip(); }
  const stagger = o.stagger ?? 0.028, dur = o.dur ?? 0.55;
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowBlur || 28; }
  ctx.fillStyle = o.color || '#fff';
  chars.forEach((c, i) => {
    const e = ez('outExpo', prog(o.t, o.start + i * stagger, dur));
    ctx.globalAlpha = (o.alpha ?? 1) * clamp(e * 1.6);
    ctx.fillText(c, cx, base + (1 - e) * size * 1.0);
    cx += ws[i] + sp;
  });
  ctx.restore();
  return total;
}

function measure(ctx, str, size, font = 'Display', spacing = 0) {
  ctx.save(); ctx.font = `${size}px ${font}`;
  const w = [...str].reduce((a, c) => a + ctx.measureText(c).width, 0) + spacing * Math.max(0, [...str].length - 1);
  ctx.restore(); return w;
}

// Kilau cahaya yang menyapu teks (p 0..1)
function sweepText(ctx, str, x, y, size, font, p, color = 'rgba(255,255,255,0.85)') {
  if (p <= 0 || p >= 1) return;
  const w = Math.ceil(measure(ctx, str, size, font)) + 40, h = Math.ceil(size * 1.4);
  const c = createCanvas(w, h), g = c.getContext('2d');
  g.font = `${size}px ${font}`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(str, 20, h / 2);
  g.globalCompositeOperation = 'source-in';
  const bx = lerp(-w * 0.4, w * 1.4, p);
  const gr = g.createLinearGradient(bx - 90, 0, bx + 90, h * 0.3);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, color); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  ctx.drawImage(c, x - w / 2, y - h / 2);
}

// Garis yang tergambar (p 0..1), titik-titik polyline
function drawLine(ctx, pts, p, style) {
  if (p <= 0) return;
  let len = 0; const segs = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); len += d; }
  let rem = len * clamp(p);
  ctx.save(); Object.assign(ctx, style); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && rem > 0; i++) {
    const f = Math.min(1, rem / segs[i - 1]);
    ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f));
    rem -= segs[i - 1];
  }
  ctx.stroke(); ctx.restore();
}

// Latar: gradasi, grid titik, bokeh amber yang melayang (parallax)
function backdrop(ctx, th, t, o = {}) {
  const g = ctx.createRadialGradient(W / 2, H * 0.4, 60, W / 2, H * 0.45, H * 0.85);
  g.addColorStop(0, th.bg1); g.addColorStop(1, th.bg0);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const gap = 54, ox = (t * 6) % gap, oy = (t * 10) % gap;
  if (th.grid === 'blueprint') {
    for (let i = -1, x = -gap + ox; x < W + gap; x += gap, i++) { ctx.fillStyle = i % 4 === 0 ? 'rgba(120,190,255,0.13)' : 'rgba(120,190,255,0.05)'; ctx.fillRect(x, 0, i % 4 === 0 ? 2 : 1, H); }
    for (let i = -1, y = -gap + oy; y < H + gap; y += gap, i++) { ctx.fillStyle = i % 4 === 0 ? 'rgba(120,190,255,0.13)' : 'rgba(120,190,255,0.05)'; ctx.fillRect(0, y, W, i % 4 === 0 ? 2 : 1); }
  } else {
    ctx.fillStyle = th.faint;
    for (let y = -gap + oy; y < H + gap; y += gap) for (let x = -gap + ox; x < W + gap; x += gap) { ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 6.283); ctx.fill(); }
  }
  const blobs = [[0.18, 0.22, 260], [0.85, 0.35, 320], [0.3, 0.78, 300], [0.78, 0.86, 240], [0.55, 0.55, 380]];
  blobs.forEach(([bx, by, r], i) => {
    const x = bx * W + Math.sin(t * 0.35 + i) * 40, y = by * H + Math.cos(t * 0.28 + i * 2) * 50;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, i % 2 || th.grid === 'blueprint' ? 'rgba(91,180,217,0.06)' : 'rgba(224,138,60,0.07)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  if (o.spot) {
    const sg = ctx.createRadialGradient(o.spot[0], o.spot[1], 10, o.spot[0], o.spot[1], o.spot[2] || 520);
    sg.addColorStop(0, 'rgba(224,138,60,0.16)'); sg.addColorStop(1, 'rgba(224,138,60,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  }
}

let GRAIN = null;
function grain(ctx, t, amount = 0.045) {
  if (!GRAIN) {
    GRAIN = [0, 1, 2].map(() => {
      const c = createCanvas(360, 640), g = c.getContext('2d'), id = g.createImageData(360, 640);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0); return c;
    });
  }
  ctx.save(); ctx.globalAlpha = amount; ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(GRAIN[Math.floor(t * FPS) % 3], 0, 0, W, H); ctx.restore();
}

function vignette(ctx, k = 0.62) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// Waktu sebuah kata di VO (detik relatif segmen); fallback ke fraksi durasi
function wordTime(env, re, frac) {
  if (re && env.words) {
    const rx = re instanceof RegExp ? re : new RegExp('^' + String(re).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const w = env.words.find((x) => rx.test(x.w));
    if (w) return w.rel;
  }
  return (frac ?? 0.5) * env.D;
}

module.exports = { W, H, FPS, DEFAULT_THEME, mergeTheme, clamp, lerp, prog, ez, EASE, smoothPath, revealText, measure, sweepText, drawLine, backdrop, grain, vignette, wordTime };
