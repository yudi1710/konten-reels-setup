// Adegan motion graphic yang dipakai ulang. Setiap adegan: draw(ctx, t, env) + sfx(env) opsional.
// env: { D (durasi), th (tema), words (timing kata VO, rel detik), p (params dari project.json) }
const { W, H, clamp, lerp, prog, ez, revealText, measure, sweepText, drawLine, backdrop, grain, vignette, wordTime } = require('./core');
const { drawDragon } = require('./mascot');
const { createCanvas } = require('@napi-rs/canvas');

// keluar adegan: 0 -> 1 di 0.32 detik terakhir
const outK = (t, D) => ez('inCubic', prog(t, D - 0.32, 0.32));

function camera(ctx, t, D, fn, amt = 0.035) {
  ctx.save();
  const s = 1 + amt * ez('inOutSine', t / D);
  ctx.translate(W / 2, H * 0.45); ctx.scale(s, s); ctx.translate(-W / 2, -H * 0.45);
  fn(); ctx.restore();
}

function kicker(ctx, th, text, t, y, out, x = W / 2) {
  if (!text) return;
  const w = measure(ctx, text, 34, 'Body', 7);
  const a = 1 - out;
  drawLine(ctx, [[x - w / 2 - 90, y], [x - w / 2 - 26, y]], ez('outCubic', prog(t, 0.05, 0.5)), { strokeStyle: th.accent, lineWidth: 4, globalAlpha: a });
  drawLine(ctx, [[x + w / 2 + 90, y], [x + w / 2 + 26, y]], ez('outCubic', prog(t, 0.05, 0.5)), { strokeStyle: th.accent, lineWidth: 4, globalAlpha: a });
  revealText(ctx, text, x, y, { size: 34, font: 'Body', color: th.dim, t, start: 0.1, spacing: 7, alpha: a, stagger: 0.018 });
}

function mascotTrack(env, def) {
  const m = env.p.mascot;
  if (m === false) return null;
  const tr = { ...def, ...(typeof m === 'object' ? m : {}) };
  return tr;
}

// ============ 1. STAT: donut / angka besar ============
const stat = {
  draw(ctx, t, env) {
    const { D, th, p } = env; const out = outK(t, D);
    backdrop(ctx, th, t, { spot: [W / 2 + 90, 780, 560] });
    camera(ctx, t, D, () => {
      kicker(ctx, th, p.kicker, t, 300, out);
      const cx = W / 2 + 95, cy = 790, r = 240;
      const pop = ez('outBack', prog(t, 0.15, 0.6)) * (1 - out * 0.4);
      const val = clamp((p.value ?? 50) / 100);
      const fill = val * ez('outExpo', prog(t, 0.5, 1.6));
      ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(cx, cy); ctx.scale(pop, pop);
      // tick melingkar
      for (let i = 0; i < 72; i++) {
        const a = -Math.PI / 2 + (i / 72) * Math.PI * 2;
        const vis = prog(t, 0.2 + i * 0.006, 0.2);
        if (vis <= 0) continue;
        const on = i / 72 < fill;
        ctx.strokeStyle = on ? th.accent : 'rgba(237,234,228,0.18)'; ctx.lineWidth = on ? 5 : 3; ctx.globalAlpha = (1 - out) * vis;
        const r1 = r + 52, r2 = r + (i % 6 === 0 ? 76 : 66);
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
      }
      ctx.globalAlpha = 1 - out;
      ctx.lineWidth = 58; ctx.strokeStyle = 'rgba(237,234,228,0.08)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
      ctx.lineCap = 'round'; ctx.strokeStyle = th.accent; ctx.shadowColor = th.accent; ctx.shadowBlur = 45;
      if (fill > 0.002) { ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + fill * 6.283); ctx.stroke(); }
      ctx.shadowBlur = 0;
      // titik kepala busur
      const ha = -Math.PI / 2 + fill * 6.283;
      if (fill > 0.01) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(ha) * r, Math.sin(ha) * r, 13, 0, 6.283); ctx.fill(); }
      // lingkar putus-putus berputar
      ctx.setLineDash([6, 14]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(237,234,228,0.25)'; ctx.lineCap = 'butt';
      ctx.save(); ctx.rotate(t * 0.25); ctx.beginPath(); ctx.arc(0, 0, r - 62, 0, 6.283); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
      ctx.restore();
      // teks tengah
      const a = 1 - out;
      if (p.center) revealText(ctx, p.center, cx, cy - 46, { size: p.centerSize || 112, color: th.ink, t, start: 0.45, alpha: a });
      const lines = (p.display || (p.showNumber !== false ? `${Math.round(fill * 100)}${p.suffix ?? '%'}` : '')).split('\n');
      lines.forEach((ln, i) => revealText(ctx, ln, cx, cy + 46 + i * 46, { size: 40, font: 'Body', color: th.accent, t, start: 0.9 + i * 0.12, alpha: a, spacing: 3 }));
      if (p.footnote) revealText(ctx, p.footnote, cx, cy + r + 140, { size: 28, font: 'Regular', color: th.dim, t, start: 1.6, alpha: a, stagger: 0.008 });
    });
    const done = 0.5 + 1.2;
    const tr = mascotTrack(env, {
      pos: [{ t: 0, x: -200 }, { t: 1.0, x: 175 }], y: 1330, scale: 0.68, facingRest: 1,
      actions: [{ t: 0, a: 'idle' }, { t: done, a: 'surprised' }, { t: done + 0.55, a: 'point', angle: -0.55 }],
    });
    if (tr) drawDragon(ctx, th, tr, t, env.words);
    vignette(ctx); grain(ctx, t);
  },
  sfx(env) { return [{ sound: 'ding', at: 0.5 + 1.25 }]; },
};

// ============ objek ilustrasi untuk BREAKDOWN ============
const OBJECTS = {
  // ritsleting vertikal; hl: {metal, tape, dye, machine} 0..1 ; xr = mode x-ray 0..1 (dari atas ke scanY)
  zipper(ctx, th, o) {
    const { x, top, bot, t, hl, scanY, brand } = o;
    const tw = 74, gap = 6;
    const dyeCols = ['#2f5d7c', '#7c2f35', '#2f7c55', '#7c6a2f', '#5a2f7c'];
    const dyeC = dyeCols[Math.floor(t * 2.2) % dyeCols.length];
    const drawSet = (xray) => {
      for (const side of [-1, 1]) {
        const tx = side < 0 ? x - gap / 2 - tw : x + gap / 2;
        ctx.beginPath(); ctx.roundRect(tx, top, tw, bot - top, 10);
        if (xray) { ctx.save(); if (hl.dye > 0) { ctx.globalAlpha = 0.25 + 0.6 * hl.dye; ctx.fillStyle = dyeC; } else ctx.fillStyle = 'rgba(91,180,217,0.08)'; ctx.fill(); ctx.restore(); ctx.strokeStyle = 'rgba(91,180,217,0.7)'; ctx.lineWidth = 2; ctx.stroke(); }
        else { ctx.fillStyle = '#26303b'; ctx.fill(); }
        // tenunan kain
        ctx.save(); ctx.beginPath(); ctx.rect(tx, top, tw, bot - top); ctx.clip();
        ctx.strokeStyle = xray ? 'rgba(91,180,217,0.12)' : 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
        for (let yy = top - tw; yy < bot; yy += 12) { ctx.beginPath(); ctx.moveTo(tx, yy); ctx.lineTo(tx + tw, yy + tw); ctx.stroke(); }
        ctx.restore();
        // jahitan benang
        const thr = xray && hl.tape > 0;
        ctx.setLineDash([14, 10]); ctx.lineDashOffset = thr ? -t * 60 : 0;
        ctx.strokeStyle = thr ? th.accent : xray ? 'rgba(91,180,217,0.45)' : 'rgba(255,255,255,0.22)'; ctx.lineWidth = thr ? 4 : 2.5;
        if (thr) { ctx.shadowColor = th.accent; ctx.shadowBlur = 14 * hl.tape; }
        const sx = side < 0 ? tx + 18 : tx + tw - 18;
        ctx.beginPath(); ctx.moveTo(sx, top + 10); ctx.lineTo(sx, bot - 10); ctx.stroke();
        ctx.setLineDash([]); ctx.shadowBlur = 0;
      }
      // gigi logam
      for (let yy = top + 30, i = 0; yy < bot - 20; yy += 28, i++) {
        const side = i % 2 ? 1 : -1, gx = side < 0 ? x - 36 : x - 2;
        ctx.beginPath(); ctx.roundRect(gx, yy, 38, 18, 6);
        if (xray) {
          if (hl.metal > 0) { ctx.fillStyle = th.accent; ctx.shadowColor = th.accent; ctx.shadowBlur = 20 * hl.metal; ctx.fill(); ctx.shadowBlur = 0; }
          else { ctx.strokeStyle = 'rgba(160,220,245,0.9)'; ctx.lineWidth = 2.5; ctx.stroke(); }
        } else {
          const g = ctx.createLinearGradient(gx, yy, gx, yy + 18); g.addColorStop(0, '#f2f2f4'); g.addColorStop(0.5, '#a9abb0'); g.addColorStop(1, '#5f6166');
          ctx.fillStyle = g; ctx.fill();
        }
      }
      // slider + pull tab
      const sy = top - 20;
      ctx.beginPath(); ctx.moveTo(x - 56, sy - 60); ctx.lineTo(x + 56, sy - 60); ctx.lineTo(x + 40, sy + 30); ctx.lineTo(x - 40, sy + 30); ctx.closePath();
      if (xray) { ctx.strokeStyle = 'rgba(160,220,245,0.9)'; ctx.lineWidth = 3; ctx.stroke(); }
      else { const g = ctx.createLinearGradient(x - 56, 0, x + 56, 0); g.addColorStop(0, '#77797e'); g.addColorStop(0.45, '#eeeef0'); g.addColorStop(1, '#6a6c70'); ctx.fillStyle = g; ctx.fill(); }
      ctx.save(); ctx.translate(x, sy + 10); ctx.rotate(Math.sin(t * 2.2) * 0.06);
      ctx.beginPath(); ctx.roundRect(-34, 0, 68, 150, [12, 12, 34, 34]);
      if (xray) { ctx.strokeStyle = 'rgba(160,220,245,0.9)'; ctx.lineWidth = 3; ctx.stroke(); }
      else { const g = ctx.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, '#6f7176'); g.addColorStop(0.4, '#f0f0f2'); g.addColorStop(1, '#5d5f63'); ctx.fillStyle = g; ctx.fill(); }
      if (brand) { ctx.font = '30px Display'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = xray ? 'rgba(160,220,245,0.95)' : '#33353a'; ctx.fillText(brand, 0, 92); }
      ctx.restore();
    };
    drawSet(false);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, scanY); ctx.clip();
    ctx.fillStyle = 'rgba(4,10,16,0.55)'; ctx.beginPath(); ctx.roundRect(x - 160, top - 120, 320, bot - top + 160, 18); ctx.fill();
    drawSet(true); ctx.restore();
    // bingkai pemindai dengan siku sudut
    const fx = x - 160, fy = top - 120, fw = 320, fh = bot - top + 160, L = 40;
    ctx.strokeStyle = 'rgba(91,180,217,0.75)'; ctx.lineWidth = 4;
    [[fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1]].forEach(([px, py, sx, sy]) => { ctx.beginPath(); ctx.moveTo(px + sx * L, py); ctx.lineTo(px, py); ctx.lineTo(px, py + sy * L); ctx.stroke(); });
    ctx.strokeStyle = 'rgba(91,180,217,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 18); ctx.stroke();
  },
  // objek umum: tumpukan lapisan isometrik, satu lapis per item
  layers(ctx, th, o) {
    const { x, top, bot, t, items, active } = o;
    const n = items.length, step = (bot - top) / (n + 1);
    for (let i = n - 1; i >= 0; i--) {
      const y = top + step * (i + 1), lift = active[i] ? -16 * active[i] : 0;
      ctx.save(); ctx.translate(x, y + lift);
      ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(130, 0); ctx.lineTo(0, 60); ctx.lineTo(-130, 0); ctx.closePath();
      ctx.fillStyle = active[i] ? `rgba(224,138,60,${0.25 + 0.55 * active[i]})` : 'rgba(237,234,228,0.07)'; ctx.fill();
      ctx.strokeStyle = active[i] ? th.accent : 'rgba(91,180,217,0.6)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
  },
};

// Celana jeans tampak depan. part: pocket (kantong kecil), watch (jam saku masuk kantong), rivet (paku keling)
OBJECTS.jeans = function (ctx, th, o) {
  const { x: ox, top, bot, t, hl } = o;
  const L = ox - 200, R = ox + 200, crotch = top + 470;
  const body = () => {
    ctx.beginPath(); ctx.moveTo(L, top); ctx.lineTo(R, top); ctx.lineTo(R + 14, crotch); ctx.lineTo(R + 26, bot);
    ctx.lineTo(ox + 26, bot); ctx.lineTo(ox, crotch + 10); ctx.lineTo(ox - 26, bot); ctx.lineTo(L - 26, bot); ctx.lineTo(L - 14, crotch); ctx.closePath();
  };
  ctx.save();
  body(); const g = ctx.createLinearGradient(L, top, R, bot); g.addColorStop(0, '#34567d'); g.addColorStop(1, '#1e344f'); ctx.fillStyle = g; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
  for (let yy = top - 400; yy < bot; yy += 11) { ctx.beginPath(); ctx.moveTo(L - 40, yy); ctx.lineTo(R + 40, yy + 400); ctx.stroke(); }
  // bayangan lipatan
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(ox, crotch - 30, 40, 120, 0, 0, 6.283); ctx.fill();
  ctx.restore();
  body(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4; ctx.stroke();
  const thread = '#d9a441';
  const stitch = (pts, close) => { ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = thread; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => ctx.lineTo(p[0], p[1])); if (close) ctx.closePath(); ctx.stroke(); ctx.restore(); };
  // ban pinggang + tali sabuk
  ctx.fillStyle = '#2a4567'; ctx.fillRect(L, top, R - L, 60); stitch([[L + 6, top + 12], [R - 6, top + 12]]); stitch([[L + 6, top + 50], [R - 6, top + 50]]);
  [L + 40, ox - 90, ox + 90, R - 40].forEach((bx) => { ctx.fillStyle = '#2f4d72'; ctx.fillRect(bx - 9, top - 10, 18, 76); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(bx - 9, top - 10, 18, 76); });
  // kancing
  ctx.fillStyle = '#b87333'; ctx.beginPath(); ctx.arc(ox, top + 30, 15, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#6d3f15'; ctx.lineWidth = 3; ctx.stroke();
  // jahitan resleting depan
  stitch([[ox + 42, top + 62], [ox + 42, top + 300], [ox + 6, top + 345]]);
  // bukaan kantong depan kiri & kanan
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(L + 72, top + 60); ctx.quadraticCurveTo(L + 62, top + 175, L + 4, top + 192); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(R - 72, top + 60); ctx.quadraticCurveTo(R - 62, top + 175, R - 4, top + 192); ctx.stroke();
  // jam saku masuk ke kantong kecil
  const wk = ez('outCubic', hl.watch || 0);
  const px0 = L + 82, px1 = L + 152, py0 = top + 70, py1 = top + 152;
  if (wk > 0) {
    const wy = lerp(top - 90, top + 66, wk), wx = (px0 + px1) / 2;
    ctx.strokeStyle = '#e0b85a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(L + 40, top + 40); ctx.quadraticCurveTo(L + 50, wy - 40, wx, wy - 34); ctx.stroke();
    ctx.fillStyle = '#e8c565'; ctx.beginPath(); ctx.arc(wx, wy, 36, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#f6efdc'; ctx.beginPath(); ctx.arc(wx, wy, 28, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 14 * Math.cos(t), wy + 14 * Math.sin(t)); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 20); ctx.stroke();
  }
  // kantong kecil
  ctx.fillStyle = '#2c4a6f'; ctx.fillRect(px0, py0, px1 - px0, py1 - py0);
  stitch([[px0 + 5, py0 + 8], [px1 - 5, py0 + 8]]);
  const pk = hl.pocket || 0;
  if (pk > 0) {
    ctx.save(); ctx.strokeStyle = th.accent; ctx.lineWidth = 5; ctx.shadowColor = th.accent; ctx.shadowBlur = 24 + 10 * Math.sin(t * 6);
    ctx.globalAlpha = pk; ctx.strokeRect(px0 - 4, py0 - 4, px1 - px0 + 8, py1 - py0 + 8); ctx.restore();
  } else { ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(px0, py0, px1 - px0, py1 - py0); }
  // paku keling tembaga
  const rk = hl.rivet || 0;
  [[L + 72, top + 64], [L + 8, top + 190], [R - 72, top + 64], [R - 8, top + 190], [px0 + 4, py0 + 4], [px1 - 4, py0 + 4]].forEach(([rx, ry]) => {
    const r = 7 + 5 * rk + (rk ? 1.5 * Math.sin(t * 7) : 0);
    ctx.save(); if (rk) { ctx.shadowColor = th.accent; ctx.shadowBlur = 22 * rk; }
    const rg = ctx.createRadialGradient(rx - 2, ry - 2, 1, rx, ry, r); rg.addColorStop(0, '#f2b27a'); rg.addColorStop(1, '#9a5a24');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(rx, ry, r, 0, 6.283); ctx.fill(); ctx.restore();
  });
};
OBJECTS.jeans.anchor = (part, ox, top) => (part === 'rivet' ? [ox - 200 + 72, top + 64] : [ox - 200 + 117, top + 111]);

// Ember popcorn bergaris. part: corn (jagung/popcorn menyala), oil (tetes minyak), salt (butiran garam jatuh)
const PUFFS = (() => { let r = 7; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280); const a = [];
  for (let i = 0; i < 26; i++) a.push([(rnd() - 0.5) * 360, -rnd() * 150 - (Math.abs(i % 5 - 2) < 1 ? 40 : 0), 30 + rnd() * 14, rnd() * 6.28]); return a.sort((p, q) => p[1] - q[1]); })();
OBJECTS.popcorn = function (ctx, th, o) {
  const { x: ox, top, bot, t, hl } = o;
  const rimY = top + 330, baseY = bot - 60, tw = 200, bw = 145;
  const ck = hl.corn || 0, ok = ez('outCubic', hl.oil || 0), sk = hl.salt || 0;
  // popcorn di atas bibir ember
  PUFFS.forEach(([dx, dy, r, ph], i) => {
    const px = ox + dx * 0.95, py = rimY + 10 + dy + Math.sin(t * 2 + ph) * 2;
    ctx.save();
    if (ck) { ctx.shadowColor = th.accent; ctx.shadowBlur = 18 * ck; }
    ctx.fillStyle = '#fbf3dc'; ctx.beginPath();
    for (let k = 0; k < 5; k++) { const a = ph + k * 1.2566; ctx.moveTo(px + Math.cos(a) * r * 0.5, py + Math.sin(a) * r * 0.5); ctx.arc(px + Math.cos(a) * r * 0.5, py + Math.sin(a) * r * 0.5, r * 0.62, 0, 6.283); }
    ctx.fill();
    ctx.fillStyle = ck ? `rgba(240,180,70,${0.35 + 0.5 * ck})` : 'rgba(230,190,110,0.35)';
    ctx.beginPath(); ctx.arc(px + r * 0.15, py + r * 0.2, r * 0.22, 0, 6.283); ctx.fill();
    ctx.restore();
  });
  // ember
  const bucket = () => { ctx.beginPath(); ctx.moveTo(ox - tw, rimY); ctx.lineTo(ox + tw, rimY); ctx.lineTo(ox + bw, baseY); ctx.lineTo(ox - bw, baseY); ctx.closePath(); };
  ctx.save(); bucket(); ctx.fillStyle = '#f2ece0'; ctx.fill(); ctx.clip();
  for (let i = -4; i <= 4; i += 2) { ctx.fillStyle = '#c8443a'; ctx.beginPath();
    ctx.moveTo(ox + i * 44, rimY); ctx.lineTo(ox + (i + 1) * 44, rimY); ctx.lineTo(ox + (i + 1) * 32, baseY); ctx.lineTo(ox + i * 32, baseY); ctx.closePath(); ctx.fill(); }
  const sh = ctx.createLinearGradient(ox - tw, 0, ox + tw, 0); sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(0.45, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = sh; ctx.fillRect(ox - tw, rimY, tw * 2, baseY - rimY);
  ctx.restore();
  bucket(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#e6dccb'; ctx.fillRect(ox - tw - 10, rimY - 8, tw * 2 + 20, 22); ctx.strokeRect(ox - tw - 10, rimY - 8, tw * 2 + 20, 22);
  // tetes minyak turun ke popcorn
  if (ok > 0) {
    const dx = ox + 30, dy = lerp(top - 40, top + 110, ok) + Math.sin(t * 5) * 3;
    ctx.save(); ctx.shadowColor = th.accent; ctx.shadowBlur = 26;
    const g = ctx.createLinearGradient(dx, dy - 50, dx, dy + 30); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, '#d98a1f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(dx, dy - 52); ctx.bezierCurveTo(dx + 34, dy - 6, dx + 30, dy + 30, dx, dy + 30); ctx.bezierCurveTo(dx - 30, dy + 30, dx - 34, dy - 6, dx, dy - 52); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(dx - 10, dy + 2, 6, 11, -0.3, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  // butiran garam berjatuhan
  if (sk > 0) {
    ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 8;
    for (let i = 0; i < 22; i++) {
      const fx = ox + 110 + ((i * 53) % 110), ph = (t * 0.9 + i * 0.137) % 1;
      const fy = top - 60 + ph * 250, a = sk * Math.sin(ph * Math.PI);
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.save(); ctx.translate(fx, fy); ctx.rotate(i + t * 3); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
    }
    ctx.restore();
  }
};
OBJECTS.popcorn.anchor = (part, ox, top) => (part === 'oil' ? [ox + 30, top + 110] : part === 'salt' ? [ox + 170, top + 170] : [ox + 40, top + 250]);

// Drivetrain sepeda gaya gambar teknis (garis tergambar sendiri).
// part: cassette (gir belakang), derailleur (pemindah gigi, rantai pindah ke gir lebih kecil), shifter (tuas klik), brake (rem), pedal, chainring (gir depan)
const BIKE = { cr: [190, 560], crR: 115, cs: [430, 360], rings: [70, 58, 46, 36], wheelR: 240 };
function toothed(ctx, cx, cy, r, n, h, rot) {
  ctx.beginPath();
  for (let i = 0; i < n * 4; i++) { const a = rot + (i / (n * 4)) * 6.2832; const rr = (i % 4 === 1 || i % 4 === 2) ? r + h : r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}
OBJECTS.bike = function (ctx, th, o) {
  const { top, t, hl } = o;
  const Y = (v) => top + v;
  const rv = ez('inOutCubic', prog(t, 0.05, 1.3));
  const base = 'rgba(205,230,255,0.85)', faint = 'rgba(205,230,255,0.3)';
  const stroke = (k, w, fn, len = 1600) => {
    ctx.save(); ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = k > 0 ? th.accent : base;
    if (k > 0) { ctx.shadowColor = th.accent; ctx.shadowBlur = 24 * k; }
    ctx.setLineDash([len * rv, len]); fn(); ctx.stroke(); ctx.restore();
  };
  const [crx, cry0] = BIKE.cr, cry = Y(cry0), [csx, csy0] = BIKE.cs, csy = Y(csy0);
  const shift = ez('inOutCubic', prog(hl.derailleur || 0, 0.15, 0.6));
  const rCur = lerp(BIKE.rings[0], BIKE.rings[2], shift);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 545, 1920); ctx.clip();
  // roda belakang + jari-jari
  stroke(0, 3, () => { ctx.arc(csx, csy, BIKE.wheelR, 0, 6.283); }, 1600);
  ctx.save(); ctx.globalAlpha = rv; ctx.strokeStyle = faint; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]);
  ctx.beginPath(); ctx.arc(csx, csy, BIKE.wheelR - 16, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 16; i++) { const a = t * 0.9 + i * 0.3927; ctx.beginPath(); ctx.moveTo(csx + Math.cos(a) * 22, csy + Math.sin(a) * 22); ctx.lineTo(csx + Math.cos(a + 0.2) * (BIKE.wheelR - 16), csy + Math.sin(a + 0.2) * (BIKE.wheelR - 16)); ctx.stroke(); }
  ctx.restore();
  // rem (kaliper di atas pelek)
  const ba = -1.75, bx = csx + Math.cos(ba) * BIKE.wheelR, by = csy + Math.sin(ba) * BIKE.wheelR;
  stroke(hl.brake || 0, 4, () => { ctx.moveTo(bx - 34, by + 26); ctx.lineTo(bx - 34, by - 18); ctx.quadraticCurveTo(bx, by - 52, bx + 34, by - 18); ctx.lineTo(bx + 34, by + 26); ctx.moveTo(bx - 44, by + 22); ctx.lineTo(bx - 24, by + 22); ctx.moveTo(bx + 24, by + 22); ctx.lineTo(bx + 44, by + 22); }, 400);
  ctx.restore();
  // stang + tuas klik
  const sk = hl.shifter || 0, pivX = 250, pivY = Y(70);
  stroke(0, 6, () => { ctx.moveTo(50, pivY); ctx.lineTo(320, pivY); }, 400);
  const la = 0.5 - 0.55 * ez('outBack', prog(sk, 0, 0.5)) + (sk > 0 ? 0.08 * Math.max(0, Math.sin(t * 9)) * (1 - sk) : 0);
  stroke(sk, 6, () => { ctx.moveTo(pivX, pivY); ctx.lineTo(pivX + Math.cos(la) * 70, pivY + Math.sin(la) * 70); }, 200);
  if (sk > 0) { ctx.save(); ctx.strokeStyle = th.accent; ctx.globalAlpha = (1 - prog(sk, 0.3, 0.7)) * 0.9; ctx.lineWidth = 3; const rr = 20 + 60 * prog(sk, 0.3, 0.7); ctx.beginPath(); ctx.arc(pivX + 40, pivY + 30, rr, 0, 6.283); ctx.stroke(); ctx.restore(); }
  // kabel ke derailleur
  const djx = csx + 15, djy = csy + 110, dlx = csx - 10, dly = csy + 180;
  ctx.save(); ctx.globalAlpha = rv; ctx.strokeStyle = sk > 0 ? th.accent : faint; ctx.lineWidth = 2; ctx.setLineDash([3, 6]);
  ctx.beginPath(); ctx.moveTo(pivX, pivY); ctx.bezierCurveTo(330, Y(200), 520, Y(330), djx + 30, djy - 20); ctx.stroke(); ctx.restore();
  // gir depan + crank + pedal
  const rot = t * 1.4;
  stroke(hl.chainring || 0, 3, () => toothed(ctx, crx, cry, BIKE.crR, 34, 7, rot), 1200);
  stroke(hl.chainring || 0, 2, () => { for (let i = 0; i < 5; i++) { const a = rot + i * 1.2566; ctx.moveTo(crx, cry); ctx.lineTo(crx + Math.cos(a) * (BIKE.crR - 12), cry + Math.sin(a) * (BIKE.crR - 12)); } ctx.moveTo(crx + 26, cry); ctx.arc(crx, cry, 26, 0, 6.283); }, 900);
  const pa = rot + 0.6, px = crx + Math.cos(pa) * 150, py = cry + Math.sin(pa) * 150;
  stroke(hl.pedal || 0, 9, () => { ctx.moveTo(crx, cry); ctx.lineTo(px, py); }, 200);
  stroke(hl.pedal || 0, 4, () => { ctx.rect(px - 34, py - 12, 68, 24); }, 300);
  // gir belakang (cassette)
  BIKE.rings.forEach((r, i) => stroke(hl.cassette || 0, i === 0 ? 3 : 2, () => toothed(ctx, csx, csy, r, Math.round(r / 3.4), 5, -t * 2.6 + i * 0.2), 800));
  // derailleur (pemindah gigi)
  const dk = hl.derailleur || 0, dOff = -24 * shift;
  stroke(dk, 4, () => { ctx.moveTo(csx + 8, csy + 8); ctx.lineTo(djx + 40 + dOff, djy - 34); ctx.lineTo(djx + dOff, djy); ctx.lineTo(dlx + dOff, dly); }, 500);
  stroke(dk, 3, () => { ctx.moveTo(djx + dOff + 14, djy); ctx.arc(djx + dOff, djy, 14, 0, 6.283); ctx.moveTo(dlx + dOff + 14, dly); ctx.arc(dlx + dOff, dly, 14, 0, 6.283); }, 300);
  // rantai (bergerak)
  ctx.save(); ctx.globalAlpha = rv; ctx.strokeStyle = dk > 0 ? th.accent : base; ctx.lineWidth = 5; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(crx, cry - BIKE.crR - 4); ctx.lineTo(csx, csy - rCur - 3);
  ctx.moveTo(crx, cry + BIKE.crR + 4); ctx.lineTo(dlx + dOff, dly + 15); ctx.lineTo(dlx + dOff - 14, dly); ctx.lineTo(djx + dOff - 14, djy); ctx.lineTo(csx, csy + rCur + 3); ctx.stroke(); ctx.restore();
  // garis ukur khas gambar teknik (tanpa teks)
  ctx.save(); ctx.globalAlpha = 0.5 * rv; ctx.strokeStyle = th.accent2 || base; ctx.lineWidth = 1.5;
  const my = cry + BIKE.crR + 70; ctx.beginPath(); ctx.moveTo(crx - BIKE.crR, my); ctx.lineTo(crx + BIKE.crR, my);
  [crx - BIKE.crR, crx + BIKE.crR].forEach((x) => { ctx.moveTo(x, my - 12); ctx.lineTo(x, my + 12); }); ctx.stroke(); ctx.restore();
};
OBJECTS.bike.anchor = (part, ox, top) => {
  const [csx, csy] = BIKE.cs, [crx, cry] = BIKE.cr;
  const m = { cassette: [csx + 66, top + csy - 30], derailleur: [csx + 10, top + csy + 120], shifter: [290, top + 50], brake: [csx - 42, top + csy - BIKE.wheelR + 10], pedal: [crx + 120, top + cry + 90], chainring: [crx + 80, top + cry - 80] };
  return m[part] || [csx, top + csy];
};

function gearIcon(ctx, x, y, r, a, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 20; i++) { const rr = i % 2 ? r : r * 0.8; const an = (i / 20) * Math.PI * 2; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, 6.283); ctx.fill();
  ctx.restore();
}

// ============ 2. BREAKDOWN: objek + label komponen tersinkron kata ============
const breakdown = {
  times(env) { return env.p.items.map((it, i) => wordTime(env, it.word, 0.3 + i * 0.15)); },
  draw(ctx, t, env) {
    const { D, th, p } = env; const out = outK(t, D);
    const items = p.items || [];
    const T = breakdown.times(env);
    backdrop(ctx, th, t, { spot: [330, 800, 500] });
    const xr = ez('outCubic', prog(t, 0.15, 0.5));
    ctx.fillStyle = `rgba(10,40,60,${0.22 * xr})`; ctx.fillRect(0, 0, W, H);
    camera(ctx, t, D, () => {
      ctx.save(); ctx.globalAlpha = 1 - out;
      const ox = 300, top = 400, bot = 1220;
      const enter = ez('outExpo', prog(t, 0, 0.7));
      ctx.translate(0, (1 - enter) * 140);
      const scanY = lerp(top - 140, bot + 60, ez('inOutCubic', prog(t, 0.35, 1.1)));
      const act = items.map((_, i) => ez('outCubic', prog(t, T[i], 0.35)));
      const hl = { metal: 0, tape: 0, dye: 0, machine: 0 };
      items.forEach((it, i) => { if (it.part) hl[it.part] = Math.max(hl[it.part] || 0, act[i]); });
      const obj = OBJECTS[p.object] || OBJECTS.layers;
      obj(ctx, th, { x: ox, top, bot, t, hl, scanY, brand: p.brand, items, active: act });
      // garis scan
      if (t < 1.6) {
        const sa = 1 - prog(t, 1.35, 0.25);
        ctx.fillStyle = `rgba(91,180,217,${0.10 * sa})`; ctx.fillRect(0, scanY - 70, W, 140);
        ctx.fillStyle = `rgba(160,220,245,${0.7 * sa})`; ctx.fillRect(0, scanY - 2, W, 4);
      }
      ctx.restore();
      // label X-RAY + titik rekam
      const a = 1 - out;
      revealText(ctx, p.title || 'X-RAY', 960, 300, { size: 34, font: 'Body', color: th.accent2, t, start: 0.2, align: 'right', spacing: 8, alpha: a });
      if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = `rgba(208,86,63,${a})`; ctx.beginPath(); ctx.arc(985, 300, 9, 0, 6.283); ctx.fill(); }
      // callout
      const n = items.length, step = (bot - top) / (n + 1), lx = 560;
      items.forEach((it, i) => {
        const k = act[i]; if (k <= 0) return;
        const y = top + step * (i + 1) + (1 - enter) * 140;
        const objFn = OBJECTS[p.object] || OBJECTS.layers;
        let ax = p.object === 'zipper' ? (it.part === 'metal' ? ox + 18 : it.part === 'dye' ? ox - 60 : ox + 62) : ox + 130, ay = y;
        if (objFn.anchor) { [ax, ay] = objFn.anchor(it.part, ox, top); ay += (1 - enter) * 140; }
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(ax, ay, 9 * ez('outBack', prog(t, T[i], 0.3)), 0, 6.283); ctx.fill();
        ctx.strokeStyle = th.accent; ctx.lineWidth = 2; ctx.globalAlpha = a * (1 - prog(t, T[i], 0.6));
        ctx.beginPath(); ctx.arc(ax, ay, 9 + 30 * prog(t, T[i], 0.6), 0, 6.283); ctx.stroke();
        ctx.restore();
        drawLine(ctx, ay === y ? [[ax, y], [ax + 60, y - 40], [lx - 16, y - 40]] : [[ax, ay], [lx - 60, y - 40], [lx - 16, y - 40]], ez('outCubic', prog(t, T[i] + 0.05, 0.35)), { strokeStyle: th.accent, lineWidth: 3, globalAlpha: a });
        revealText(ctx, String(i + 1).padStart(2, '0'), lx, y - 82, { size: 26, font: 'Body', color: th.accent, t, start: T[i] + 0.15, align: 'left', alpha: a, spacing: 4 });
        revealText(ctx, it.label, lx, y - 40, { size: 50, color: th.ink, t, start: T[i] + 0.2, align: 'left', alpha: a, stagger: 0.022 });
        if (it.sub) revealText(ctx, it.sub, lx, y + 4, { size: 28, font: 'Regular', color: th.dim, t, start: T[i] + 0.35, align: 'left', alpha: a, stagger: 0.008 });
        if (it.part === 'dye') ['#2f5d7c', '#7c2f35', '#2f7c55', '#7c6a2f'].forEach((c, j) => {
          const s = ez('outBack', prog(t, T[i] + 0.3 + j * 0.06, 0.3)); ctx.fillStyle = c; ctx.globalAlpha = a;
          ctx.beginPath(); ctx.arc(lx + 18 + j * 46, y + 14, 16 * s, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
        });
        if (it.part === 'machine') { const s = ez('outBack', prog(t, T[i] + 0.25, 0.4)); ctx.globalAlpha = a; gearIcon(ctx, lx + 34, y + 30, 30 * s, t * 1.6, th.accent); gearIcon(ctx, lx + 84, y + 50, 20 * s, -t * 2.4, th.ink); ctx.globalAlpha = 1; }
      });
    }, 0.02);
    let active = -1; T.forEach((tt, i) => { if (t >= tt) active = i; });
    const n = items.length, step = (1220 - 400) / (n + 1);
    const mx = 900, my = 1330, S = 0.6;
    const handY = my - 290 * S;
    const ang = (i) => Math.atan2(400 + step * (i + 1) - 40 - handY, mx - 780);
    const acts = [{ t: 0, a: 'present' }];
    T.forEach((tt, i) => acts.push({ t: tt, a: 'point', angle: ang(i) }));
    const tr = mascotTrack(env, { pos: [{ t: 0, x: 1250 }, { t: 0.9, x: mx }], y: my, scale: S, facing: -1, actions: acts });
    if (tr) drawDragon(ctx, th, tr, t, env.words);
    vignette(ctx); grain(ctx, t);
  },
  sfx(env) { return [{ sound: 'scan', at: 0.35 }, ...breakdown.times(env).map((at) => ({ sound: 'tick', at }))]; },
};

// ============ 3. TITLE: huruf besar pop + kilau + sub ============
const title = {
  draw(ctx, t, env) {
    const { D, th, p } = env; const out = outK(t, D);
    backdrop(ctx, th, t, { spot: [W / 2, 560, 600] });
    camera(ctx, t, D, () => {
      kicker(ctx, th, p.kicker, t, 300, out);
      const txt = p.text || 'TITLE';
      const chars = [...txt];
      let size = 300, ws, sp, total;
      for (;;) {
        ctx.font = `${size}px Display`;
        ws = chars.map((c) => ctx.measureText(c).width); sp = size * 0.06;
        total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
        if (total <= W - 170 || size <= 60) break;
        size -= 6;
      }
      let cx = W / 2 - total / 2; const cy = 590;
      const x0 = cx;
      const letters = (g, glow, fill) => {
        let lx = x0;
        chars.forEach((c, i) => {
          const k = ez('outBack', prog(t, 0.15 + i * 0.12, 0.55));
          g.save(); g.globalAlpha = clamp(k) * (1 - out); g.translate(lx + ws[i] / 2, cy + (1 - k) * 80); g.scale(lerp(0.6, 1, k), lerp(0.6, 1, k));
          g.font = `${size}px Display`; g.textAlign = 'center'; g.textBaseline = 'middle';
          if (glow) { g.shadowColor = th.accent; g.shadowBlur = 50 + Math.sin(t * 3 + i) * 14; }
          g.fillStyle = fill; g.fillText(c, 0, 0); g.restore();
          lx += ws[i] + sp;
        });
      };
      letters(ctx, true, th.accent);
      const sp2 = prog(t, 0.9 + chars.length * 0.12, 0.9);
      if (sp2 > 0 && sp2 < 1) {
        if (!title._off) title._off = createCanvas(W, H);
        const g = title._off.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
        letters(g, false, '#fff');
        g.globalCompositeOperation = 'source-in';
        const bx = lerp(x0 - 200, x0 + total + 200, ez('inOutSine', sp2));
        const gr = g.createLinearGradient(bx - 110, cy - size, bx + 110, cy + size);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,248,235,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        ctx.save(); ctx.globalAlpha = 0.85 * (1 - out); ctx.drawImage(title._off, 0, 0); ctx.restore();
      }
      const u = ez('outExpo', prog(t, 0.6, 0.8));
      drawLine(ctx, [[W / 2 - total / 2 * u, cy + size * 0.62], [W / 2 + total / 2 * u, cy + size * 0.62]], 1, { strokeStyle: th.ink, lineWidth: 5, globalAlpha: 1 - out });
      if (p.sub) revealText(ctx, p.sub, W / 2, cy + size * 0.62 + 64, { size: 32, font: 'Body', color: th.dim, t, start: 0.85, spacing: 4, alpha: 1 - out, stagger: 0.012 });
    });
    const tr = mascotTrack(env, {
      pos: [{ t: 0.2, x: W + 220 }, { t: 1.3, x: W / 2 + 60 }], y: 1340, scale: 0.68, facing: -1,
      actions: [{ t: 0, a: 'idle' }, { t: 1.45, a: 'wave' }],
    });
    if (tr) drawDragon(ctx, th, tr, t, env.words);
    vignette(ctx); grain(ctx, t);
  },
  sfx() { return [{ sound: 'pop', at: 1.5 }]; },
};

// ============ 4. TIMELINE vertikal ============
const timeline = {
  times(env) { return env.p.events.map((e, i) => wordTime(env, e.word || e.year, 0.2 + i * 0.25)); },
  draw(ctx, t, env) {
    const { D, th, p } = env; const out = outK(t, D);
    const ev = p.events || [], T = timeline.times(env);
    backdrop(ctx, th, t);
    camera(ctx, t, D, () => {
      kicker(ctx, th, p.kicker, t, 300, out);
      const x = 250, top = 420, bot = 1200, a = 1 - out;
      drawLine(ctx, [[x, top], [x, bot]], ez('inOutCubic', prog(t, 0.1, Math.max(0.6, (T[T.length - 1] || 1) - 0.1))), { strokeStyle: 'rgba(237,234,228,0.25)', lineWidth: 4, globalAlpha: a });
      const step = (bot - top) / Math.max(1, ev.length - 1);
      ev.forEach((e, i) => {
        const y = ev.length === 1 ? (top + bot) / 2 : top + step * i, k = ez('outBack', prog(t, T[i], 0.4));
        if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = th.bg0; ctx.strokeStyle = th.accent; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(x, y, 20 * k, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(x, y, 8 * k, 0, 6.283); ctx.fill();
        ctx.globalAlpha = a * (1 - prog(t, T[i], 0.7)); ctx.beginPath(); ctx.arc(x, y, 20 + 40 * prog(t, T[i], 0.7), 0, 6.283); ctx.stroke();
        ctx.restore();
        revealText(ctx, e.year, x + 60, y - 22, { size: 84, color: th.accent, t, start: T[i] + 0.05, align: 'left', alpha: a });
        revealText(ctx, e.label, x + 64, y + 46, { size: 38, font: 'Body', color: th.ink, t, start: T[i] + 0.2, align: 'left', alpha: a, stagger: 0.014 });
      });
    });
    let active = 0; T.forEach((tt, i) => { if (t >= tt) active = i; });
    const tr = mascotTrack(env, { pos: [{ t: 0, x: 1250 }, { t: 0.9, x: 900 }], y: 1340, scale: 0.6, facing: -1,
      actions: [{ t: 0, a: 'idle' }, ...T.map((tt) => ({ t: tt, a: 'point', angle: -0.55 }))] });
    if (tr) drawDragon(ctx, th, tr, t, env.words);
    vignette(ctx); grain(ctx, t);
  },
  sfx(env) { return timeline.times(env).map((at) => ({ sound: 'tick', at })); },
};

// ============ 5. TEXT kinetik: baris muncul bergantian, [kata] = aksen ============
const text = {
  draw(ctx, t, env) {
    const { D, th, p } = env; const out = outK(t, D);
    backdrop(ctx, th, t);
    const lines = p.lines || [];
    camera(ctx, t, D, () => {
      kicker(ctx, th, p.kicker, t, 300, out);
      const size = p.size || 84, lh = size * 1.15, y0 = 760 - ((lines.length - 1) * lh) / 2;
      lines.forEach((ln, i) => {
        const start = p.words && p.words[i] ? wordTime(env, p.words[i], 0.2 + i * 0.2) : 0.2 + i * 0.35;
        const acc = /^\[.*\]$/.test(ln); const s = ln.replace(/^\[|\]$/g, '');
        revealText(ctx, s, W / 2, y0 + i * lh, { size, color: acc ? th.accent : th.ink, t, start, alpha: 1 - out, glow: acc ? th.accent : null, glowBlur: 30 });
      });
    });
    const tr = mascotTrack(env, { pos: [{ t: 0, x: -220 }, { t: 0.9, x: 220 }], y: 1340, scale: 0.6, actions: [{ t: 0, a: 'idle' }, { t: 1.0, a: 'think' }] });
    if (tr) drawDragon(ctx, th, tr, t, env.words);
    vignette(ctx); grain(ctx, t);
  },
};

module.exports = { stat, breakdown, title, timeline, text };
