// Musik "diner boogie": piano boogie-woogie (bas jalan 8 ketuk, akor swing), kontrabas, snare brush, 132 BPM swing, C mayor blues.
// SFX: cipratan saus, botol dikocok, tutup botol pop, desis penggorengan, bel kasir diner, tick, pop, whoosh, stempel, tetes.
// node tools/sound12.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 115), P = path.resolve(__dirname, '..');
let seed = 53; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function writeWav(file, L, R) {
  const n = L.length, st = !!R, ch = st ? 2 : 1, B = Buffer.alloc(44 + n * 2 * ch);
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), st ? Math.abs(R[i]) : 0);
  const g = pk > 0 ? 0.89 / pk : 1;
  B.write('RIFF', 0); B.writeUInt32LE(36 + n * 2 * ch, 4); B.write('WAVEfmt ', 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(ch, 22);
  B.writeUInt32LE(SR, 24); B.writeUInt32LE(SR * 2 * ch, 28); B.writeUInt16LE(2 * ch, 32); B.writeUInt16LE(16, 34); B.write('data', 36); B.writeUInt32LE(n * 2 * ch, 40);
  for (let i = 0; i < n; i++) { B.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 2 * ch); if (st) B.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
  fs.writeFileSync(file, B);
}
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const TAU = 2 * Math.PI;

// piano: beberapa harmonik dengan peluruhan berbeda + sedikit detune
function piano(t, m, len, v, pan = 0) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < (len + 0.3) * SR; i++) { const x = i / SR, rel = x > len ? Math.exp(-(x - len) * 14) : 1, e = Math.min(1, x / 0.003) * rel;
    const o = Math.sin(TAU * f * x) * Math.exp(-x * 1.8) + 0.5 * Math.sin(TAU * 2.003 * f * x) * Math.exp(-x * 3) + 0.25 * Math.sin(TAU * 3.01 * f * x) * Math.exp(-x * 5) + 0.12 * Math.sin(TAU * 4.02 * f * x) * Math.exp(-x * 8);
    add(s + i, v * e * o, pan); } }
function upright(t, m, len, v) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.01) * Math.exp(-x * 3) * Math.min(1, (len - x) / 0.04); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2 * f * x)), 0); } }
function brush(t, v) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.14 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.7 * (hp + n - pr); pr = n; add(s + i, v * hp * Math.exp(-x * 25), 0.25); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (55 + 60 * Math.exp(-x * 30)) / SR; add(s + i, v * Math.exp(-x * 11) * Math.sin(TAU * ph), 0); } }

const BPM = 132, b = 60 / BPM, sw = b * 2 / 3; // ketukan swing: 2/3 + 1/3
// 12 bar blues di C: I I I I IV IV I I V IV I V
const form = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
const boog = [0, 4, 7, 9, 10, 9, 7, 4]; // pola bas boogie (nada relatif)
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const r = 36 + form[bar % 12];
  for (let k = 0; k < 8; k++) { const tt = t + Math.floor(k / 2) * b + (k % 2 ? sw : 0); piano(tt, r + boog[k], b * 0.45, 0.05, -0.25); }
  if (bar >= 1) for (let k = 0; k < 4; k++) upright(t + k * b, r - 12 + [0, 7, 9, 7][k], b * 0.9, 0.08);
  if (bar >= 1) [[1, 0.5], [2 + 2 / 3, 0.33], [3, 0.5]].forEach(([k, l]) => [64, 67, 70].forEach((m, j) => piano(t + k * b + j * 0.004, m + form[bar % 12], b * l, 0.024, 0.25)));
  if (bar >= 2) { for (let k = 0; k < 4; k++) brush(t + k * b, k % 2 ? 0.05 : 0.03); for (let k = 0; k < 4; k++) brush(t + k * b + sw, 0.02); kick(t, 0.08); kick(t + 2 * b, 0.06); }
  if (bar >= 4 && bar % 4 === 2) [76, 79, 81, 79, 76, 72].forEach((m, j) => piano(t + j * b / 2 + (j % 2 ? sw / 2 : 0), m, b * 0.4, 0.03, 0.15));
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.6) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  splat: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += (0.5 * Math.exp(-x * 8) + 0.05) * (rnd() - lp); w(i, 0.9 * lp * Math.exp(-x * 6)); }
    let ph = 0; for (let i = 0; i < 0.2 * SR; i++) { const x = i / SR; ph += (260 - 180 * x / 0.2) / SR; w(i, 0.5 * Math.exp(-x * 16) * Math.sin(TAU * ph)); } }),
  shake: mono(0.8, (w) => { for (let k = 0; k < 6; k++) { const s = Math.round(k * 0.12 * SR); let lp = 0; for (let i = 0; i < 0.09 * SR; i++) { const x = i / SR; lp += 0.3 * (rnd() - lp); w(s + i, 0.6 * lp * Math.sin(Math.PI * x / 0.09)); } } }),
  cap: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (500 + 900 * Math.exp(-x * 40)) / SR; w(i, 0.8 * Math.exp(-x * 25) * Math.sin(TAU * ph)); } for (let i = 0; i < 0.02 * SR; i++) w(i, 0.5 * rnd() * Math.exp(-i / SR * 200)); }),
  sizzle: mono(1.6, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.97 * (hp + n - pr); pr = n; w(i, 0.35 * hp * Math.min(1, x / 0.1) * Math.min(1, (1.6 - x) / 0.4) * (0.6 + 0.4 * Math.abs(Math.sin(TAU * 13 * x)))); } }),
  bell: mono(1.8, (w) => { for (const f of [1568, 2093]) for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR; w(i, 0.4 * Math.exp(-x * 3) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.76 * x) * Math.exp(-x * 9))); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 100) * (Math.sin(TAU * 2800 * x) * 0.6 + rnd() * 0.4)); } }),
  whoosh: mono(0.7, (w) => { let lp = 0; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.7)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.7)); } }),
  stamp: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (110 + 120 * Math.exp(-x * 40)) / SR; w(i, 0.8 * Math.exp(-x * 14) * Math.sin(TAU * ph) + 0.3 * rnd() * Math.exp(-x * 80)); } }),
  drip: mono(0.5, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (700 + 1200 * x / 0.06) / SR; w(i, 0.6 * Math.exp(-x * 35) * Math.sin(TAU * ph)); } }),
  boing: mono(0.6, (w) => { let ph = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; ph += (220 + 80 * Math.sin(TAU * 9 * x) * Math.exp(-x * 4)) / SR; w(i, 0.6 * Math.exp(-x * 6) * Math.sin(TAU * ph)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
