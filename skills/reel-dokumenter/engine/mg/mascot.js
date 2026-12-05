// Maskot naga kartun dengan rig sederhana: tulang lengan/kaki 2 ruas, ekor berantai, sayap,
// mata berkedip/melirik, mulut ikut kata-kata VO. Koordinat lokal: titik (0,0) = tanah di antara kaki,
// tinggi karakter ~560 unit pada scale 1, menghadap ke kanan (+x).
const { clamp, lerp, ez, prog, smoothPath } = require('./core');

const REST = { tilt: 0, bob: 0, head: 0, lookX: 3, lookY: 0, brow: 0, eye: 1, nA1: 1.3, nA2: -0.35, fA1: 1.45, fA2: -0.3, wing: 0, flap: 0.1, tail: 1, jump: 0, hand: 0, finger: 0, squash: 0 };
const KEYS = Object.keys(REST);

// Setiap aksi mengembalikan pose; t = detik sejak aksi dimulai, o = opsi aksi
const ACTIONS = {
  idle: (t) => ({ ...REST, bob: Math.sin(t * 2.6) * 4, head: Math.sin(t * 1.2) * 0.04 }),
  point: (t, o) => { const g = o.angle ?? -0.35, a = clamp(g, -0.28, 0.7); return { ...REST, nA1: a + 0.08, nA2: -0.12, finger: 1, head: clamp(g * 0.35, -0.32, 0.2), lookX: Math.cos(g) * 6, lookY: Math.sin(g) * 7, brow: 0.25, bob: Math.sin(t * 2.6) * 3, fA1: 1.2 }; },
  present: (t) => ({ ...REST, nA1: 0.25, nA2: -0.75, hand: 1, fA1: 1.15, head: -0.06, brow: 0.2, bob: Math.sin(t * 2.6) * 3 }),
  wave: (t) => ({ ...REST, nA1: 0.35, nA2: -0.9, fA1: -1.95, fA2: -0.15 + Math.sin(t * 10) * 0.55, hand: 1, head: -0.08 + Math.sin(t * 3) * 0.05, brow: 0.35, bob: Math.sin(t * 3) * 4, wing: 0.25 }),
  surprised: (t) => { const j = Math.sin(clamp(t / 0.42) * Math.PI); return { ...REST, jump: j * 46, nA1: 0.3, nA2: -1.4, fA1: -2.25, fA2: 0.45, eye: 1.28, brow: 0.9, wing: 0.7, flap: 0.45, hand: 1, squash: t < 0.07 ? 0.35 : 0, lookY: -2 }; },
  think: (t) => ({ ...REST, nA1: 1.0, nA2: -2.45, head: 0.12, lookX: 5, lookY: -7, brow: -0.25, tail: 1.6, bob: Math.sin(t * 2) * 2 }),
  nod: (t) => ({ ...REST, head: Math.sin(t * 9) * 0.12 * Math.max(0, 1 - t / 0.9), brow: 0.2 }),
  walk: (t) => ({ ...REST, tilt: 0.07, bob: -Math.abs(Math.sin(t * 8)) * 9, nA1: 1.25 + Math.sin(t * 8) * 0.55, fA1: 1.4 - Math.sin(t * 8) * 0.55, head: 0.04, flap: 0.18 }),
};

const mix = (A, B, k) => { const o = {}; for (const key of KEYS) o[key] = lerp(A[key] ?? REST[key], B[key] ?? REST[key], k); return o; };

function ik2(ax, ay, bx, by, l1, l2) {
  let dx = bx - ax, dy = by - ay; let d = Math.hypot(dx, dy);
  d = Math.min(d, l1 + l2 - 0.5);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const base = Math.atan2(dy, dx);
  return [ax + Math.cos(base - a) * l1, ay + Math.sin(base - a) * l1];
}

// Evaluasi track: posisi (keyframe x/y) + daftar aksi -> pose dan status jalan
function evalTrack(tr, t) {
  const pos = tr.pos || [{ t: 0, x: 540 }];
  let x = pos[0].x, moving = 0, dir = 0;
  for (let i = 0; i < pos.length - 1; i++) {
    const a = pos[i], b = pos[i + 1];
    if (t >= a.t && t <= b.t) {
      const k = (t - a.t) / Math.max(0.001, b.t - a.t);
      x = lerp(a.x, b.x, ez('inOutSine', k));
      moving = Math.abs(b.x - a.x) > 2 ? Math.sin(clamp(k) * Math.PI) ** 0.35 : 0; dir = Math.sign(b.x - a.x);
    } else if (t > b.t) x = b.x;
  }
  const acts = tr.actions || [{ t: 0, a: 'idle' }];
  let i = 0; while (i + 1 < acts.length && acts[i + 1].t <= t) i++;
  const cur = acts[i], prev = acts[i - 1] || cur;
  const P1 = (ACTIONS[prev.a] || ACTIONS.idle)(t - prev.t, prev);
  const P2 = (ACTIONS[cur.a] || ACTIONS.idle)(t - cur.t, cur);
  let pose = mix(P1, P2, ez('inOutCubic', prog(t, cur.t, 0.3)));
  if (moving > 0) pose = mix(pose, ACTIONS.walk(t), moving);
  const facing = tr.facing ?? (dir || tr.facingRest || 1);
  return { x, y: tr.y ?? 1320, pose, moving, facing };
}

function mouthOpen(words, t) {
  if (!words) return 0;
  for (const w of words) if (t >= w.rel && t <= w.rel + w.d) return 0.25 + 0.6 * Math.abs(Math.sin((t - w.rel) * 17));
  return 0;
}

function drawDragon(ctx, th, tr, t, words) {
  const D = th.dragon, LW = 6;
  const { x, y, pose: P, moving, facing } = evalTrack(tr, t);
  const S = tr.scale ?? 0.7;
  const talk = tr.talk === false ? 0 : mouthOpen(words, t);
  const enter = tr.enter ? ez('outBack', prog(t, tr.enter, 0.45)) : 1;
  if (enter <= 0) return;

  ctx.save();
  // bayangan di tanah
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 95 * S * (1 - P.jump / 160), 15 * S, 0, 0, 6.283); ctx.fill();
  ctx.translate(x, y - P.jump * S);
  ctx.scale(S * facing * enter * (1 + P.squash * 0.12), S * enter * (1 - P.squash * 0.15));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const ink = D.line;
  const tube = (pts, w, fill) => {
    ctx.strokeStyle = ink; ctx.lineWidth = w + LW * 2; ctx.beginPath(); smoothPath(ctx, pts, false); ctx.stroke();
    ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.beginPath(); smoothPath(ctx, pts, false); ctx.stroke();
  };
  const shape = (pts, fill, closed = true) => { ctx.beginPath(); smoothPath(ctx, pts, closed); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke(); };
  const bob = P.bob;
  const hip = [0, -150 + bob];
  const upper = (fn) => { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(P.tilt); ctx.translate(-hip[0], -hip[1]); ctx.translate(0, bob); fn(); ctx.restore(); };

  // --- sayap (di belakang badan)
  const wing = (dx, dy, sc, col) => upper(() => {
    ctx.save(); ctx.translate(-24 + dx, -298 + dy); ctx.scale(sc, sc);
    ctx.rotate(-P.wing * 0.55 - P.flap * Math.sin(t * 6.5) - 0.05);
    const el = [-60, -74], tips = [[-158, -104], [-182, -38], [-140, 10]];
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(el[0], el[1]); ctx.lineTo(tips[0][0], tips[0][1]);
    ctx.quadraticCurveTo(-140, -52, tips[1][0], tips[1][1]);
    ctx.quadraticCurveTo(-130, -10, tips[2][0], tips[2][1]);
    ctx.quadraticCurveTo(-80, 0, -36, 34); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke();
    ctx.strokeStyle = D.shade; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(el[0], el[1]); tips.forEach((p) => { ctx.moveTo(el[0], el[1]); ctx.lineTo(p[0], p[1]); }); ctx.stroke();
    ctx.restore();
  });
  wing(20, -10, 0.82, '#4a1e0d');
  wing(0, 0, 1, D.wing);

  // --- ekor: rantai ruas yang mengecil, bergelombang
  {
    const pts = [[-36, -160 + bob * 0.5]];
    let ang = 2.55;
    for (let i = 0; i < 10; i++) {
      ang += 0.11 + P.tail * 0.15 * Math.sin(t * 2.6 - i * 0.55) * (i / 10 + 0.3);
      const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(ang) * 23, p[1] + Math.sin(ang) * 23]);
    }
    const r = (i) => lerp(26, 7, i / 10);
    for (const pass of [0, 1]) {
      for (let i = 0; i < pts.length - 1; i++) {
        ctx.strokeStyle = pass ? D.body : ink; ctx.lineWidth = r(i) * 2 + (pass ? 0 : LW * 2);
        ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
      }
    }
    const tp = pts[pts.length - 1], tq = pts[pts.length - 2], ta = Math.atan2(tp[1] - tq[1], tp[0] - tq[0]);
    ctx.save(); ctx.translate(tp[0], tp[1]); ctx.rotate(ta);
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(10, -26, 40, 0); ctx.quadraticCurveTo(10, 26, -4, 0); ctx.closePath();
    ctx.fillStyle = D.shade; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke(); ctx.restore();
  }

  // --- kaki (IK), siklus jalan
  const legs = (near) => {
    const hx = near ? 16 : -16, ph = t * 8 + (near ? 0 : Math.PI);
    const fx = (near ? 22 : -16) + (moving ? Math.sin(ph) * 32 * moving : 0);
    const fy = moving ? -Math.max(0, Math.cos(ph)) * 24 * moving : 0;
    const hy = hip[1] + 4;
    const knee = ik2(hx, hy, fx, fy - 8, 76, 76);
    const col = near ? D.body : D.shade;
    tube([[hx, hy], knee, [fx, fy - 8]], near ? 30 : 27, col);
    ctx.save(); ctx.translate(fx + 8, fy - 6);
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 15, 0, 0, 6.283); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke();
    ctx.fillStyle = D.horn; [14, 26].forEach((cx) => { ctx.beginPath(); ctx.arc(cx, 4, 4, 0, 6.283); ctx.fill(); });
    ctx.restore();
  };

  // --- lengan (FK 2 ruas)
  const arm = (near) => upper(() => {
    const sh = near ? [34, -290] : [-6, -296];
    const a1 = near ? P.nA1 : P.fA1, a2 = near ? P.nA2 : P.fA2;
    const el = [sh[0] + Math.cos(a1) * 62, sh[1] + Math.sin(a1) * 62];
    const hd = [el[0] + Math.cos(a1 + a2) * 58, el[1] + Math.sin(a1 + a2) * 58];
    const col = near ? D.body : D.shade;
    tube([sh, el, hd], near ? 25 : 22, col);
    const fa = a1 + a2;
    if (near && P.finger > 0.5) {
      const fx = hd[0] + Math.cos(fa) * 28, fy = hd[1] + Math.sin(fa) * 28;
      tube([hd, [fx, fy]], 9, col);
    }
    ctx.beginPath(); ctx.arc(hd[0], hd[1], 15, 0, 6.283); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = LW; ctx.stroke();
    if (P.hand > 0.5) {
      ctx.strokeStyle = D.horn; ctx.lineWidth = 5;
      [-0.6, 0, 0.6].forEach((o) => { ctx.beginPath(); ctx.moveTo(hd[0] + Math.cos(fa + o) * 13, hd[1] + Math.sin(fa + o) * 13); ctx.lineTo(hd[0] + Math.cos(fa + o) * 22, hd[1] + Math.sin(fa + o) * 22); ctx.stroke(); });
    }
  });

  legs(false);
  arm(false);

  // --- badan + perut + duri punggung
  upper(() => {
    const body = [[4, -118], [54, -150], [66, -215], [52, -286], [22, -332], [-22, -324], [-50, -270], [-58, -195], [-40, -136]];
    // duri di punggung
    [[-56, -205], [-52, -248], [-40, -288], [-20, -320]].forEach(([sx, sy], i) => {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(-2.6 + i * 0.22);
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(4, -6, 30, 0); ctx.quadraticCurveTo(4, 6, -14, 0); ctx.closePath();
      ctx.fillStyle = D.shade; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
    });
    shape(body, D.body);
    // bayangan lembut di sisi punggung
    ctx.save(); ctx.beginPath(); smoothPath(ctx, body, true); ctx.clip();
    ctx.fillStyle = 'rgba(120,50,10,0.22)'; ctx.beginPath(); ctx.ellipse(-60, -230, 50, 140, 0.1, 0, 6.283); ctx.fill(); ctx.restore();
    const belly = [[14, -128], [46, -160], [54, -222], [42, -282], [22, -314], [8, -282], [4, -214], [4, -154]];
    shape(belly, D.belly);
    ctx.strokeStyle = 'rgba(26,17,10,0.28)'; ctx.lineWidth = 4;
    [-172, -206, -240, -272].forEach((yy) => { ctx.beginPath(); ctx.moveTo(10, yy); ctx.quadraticCurveTo(30, yy + 8, 48, yy); ctx.stroke(); });
  });

  legs(true);

  // --- kepala
  upper(() => {
    tube([[16, -316], [32, -360]], 50, D.body);
    ctx.save(); ctx.translate(34, -378); ctx.rotate(P.head - 0.05);
    // tanduk
    const horn = (bx, by, tx, ty, cx, cy, w) => {
      ctx.beginPath(); ctx.moveTo(bx - w, by - w * 0.3); ctx.quadraticCurveTo(cx - w * 0.6, cy - w * 0.6, tx, ty); ctx.quadraticCurveTo(cx + w * 1.4, cy + w * 1.4, bx + w, by + w * 0.5); ctx.closePath();
      ctx.fillStyle = D.horn; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
    };
    horn(-30, -44, -112, -84, -70, -50, 17);
    horn(-10, -56, -82, -138, -32, -110, 19);
    // sirip belakang kepala
    [[-50, -14], [-52, -36]].forEach(([fx, fy]) => { ctx.beginPath(); ctx.moveTo(fx + 8, fy - 8); ctx.lineTo(fx - 20, fy); ctx.lineTo(fx + 8, fy + 8); ctx.closePath(); ctx.fillStyle = D.shade; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke(); });
    // mulut (bagian dalam) + rahang bawah yang membuka
    const open = talk;
    ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(112, 4); ctx.lineTo(104, 4 + open * 34); ctx.lineTo(24, 24 + open * 22); ctx.closePath();
    ctx.fillStyle = '#3a0f08'; ctx.fill();
    if (open > 0.3) { ctx.fillStyle = '#c4473a'; ctx.beginPath(); ctx.ellipse(60, 16 + open * 22, 24, 7 * open, -0.1, 0, 6.283); ctx.fill(); }
    ctx.save(); ctx.translate(-8, 16); ctx.rotate(open * 0.26);
    shape([[0, 4], [40, 8], [86, 4], [116, -8], [110, 6], [76, 20], [26, 24], [-4, 18]], D.belly);
    ctx.restore();
    // kepala atas
    shape([[-44, 8], [-52, -28], [-32, -58], [6, -66], [42, -54], [72, -40], [106, -34], [122, -16], [116, 4], [82, 10], [32, 14], [-18, 16]], D.body);
    ctx.save(); ctx.beginPath(); smoothPath(ctx, [[-44, 8], [-52, -28], [-32, -58], [6, -66], [42, -54], [72, -40], [106, -34], [122, -16], [116, 4], [82, 10], [32, 14], [-18, 16]], true); ctx.clip();
    ctx.fillStyle = 'rgba(255,240,210,0.18)'; ctx.beginPath(); ctx.ellipse(20, -52, 60, 16, -0.15, 0, 6.283); ctx.fill(); ctx.restore();
    // lubang hidung, pipi
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(108, -22, 5, 3, 0.3, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(214,76,60,0.35)'; ctx.beginPath(); ctx.ellipse(54, -4, 13, 6, 0, 0, 6.283); ctx.fill();
    // mata
    const blink = (t + (tr.blinkOffset || 0)) % 3.6 < 0.13 ? 0.12 : 1;
    const er = P.eye;
    ctx.beginPath(); ctx.ellipse(26, -30, 21 * er, 25 * er * blink, 0, 0, 6.283); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
    if (blink > 0.5) {
      const px = 28 + P.lookX, py = -29 + P.lookY;
      ctx.fillStyle = D.pupil; ctx.beginPath(); ctx.ellipse(px, py, 10 * er, 12 * er, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 3, py - 5, 3.6, 0, 6.283); ctx.fill();
    }
    // alis
    ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(8, -62 - P.brow * 10); ctx.quadraticCurveTo(26, -70 - P.brow * 14, 46, -62 - P.brow * 6); ctx.stroke();
    ctx.restore();
  });

  arm(true);
  ctx.restore();
}

module.exports = { drawDragon, evalTrack, ACTIONS };
