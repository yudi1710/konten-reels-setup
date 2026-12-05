// Music "federal minuet": harpsichord (bright Karplus-Strong, two choirs), pizzicato bass, soft string pad. 3/4, 104 BPM, D major.
// SFX: brush (limewash stroke), flame, stamp, drip, chime, pop, paper.
// node tools/sound16.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 44), P = path.resolve(__dirname, '..');
let seed = 1800; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), TAU = 2 * Math.PI;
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
function harp(t, m, v, pan = 0) { [0, 0.07].forEach((det, c) => { const s = Math.round(t * SR) + c * 24, f = hz(m) * (1 + det / 100), Np = Math.round(SR / f); const buf = new Float32Array(Np).map(() => rnd()); let k = 0;
  for (let i = 0; i < 1.1 * SR; i++) { const a = buf[k % Np], b = buf[(k + 1) % Np]; buf[k % Np] = (0.5 * (a + b) * 0.997 + 0.0 * a); k++; add(s + i, v * 0.6 * (a - 0.5 * b) * Math.min(1, i / 8), pan + (c ? 0.2 : -0.2)); } }); }
function pizz(t, m, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 9) * Math.min(1, x / 0.004) * (Math.sin(TAU * f * x) + 0.2 * Math.sin(TAU * 2 * f * x)), 0); } }
function pad(t, ms, len, v) { const s = Math.round(t * SR); ms.forEach((m, j) => { const f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.5) * Math.min(1, (len - x) / 0.5), vib = 1 + 0.003 * Math.sin(TAU * 5 * x); add(s + i, v * e * (Math.sin(TAU * f * vib * x) + 0.3 * Math.sin(TAU * 2 * f * x) + 0.15 * Math.sin(TAU * 3 * f * x)), j % 2 ? 0.4 : -0.4); } }); }
const b = 60 / 104;
// D G A D | Bm G A D  (3/4); melody: one arpeggio figure per bar
const prog = [[50, [62, 66, 69]], [55, [62, 67, 71]], [57, [61, 64, 69]], [50, [62, 66, 69]], [47, [62, 66, 71]], [55, [62, 67, 71]], [57, [61, 64, 69]], [50, [62, 66, 69]]];
const fig = [[2, 1, 0, 1, 2, 3], [0, 1, 2, 3, 2, 1], [2, 3, 2, 1, 0, 1], [3, 2, 1, 2, 0, 0]];
let bar = 0;
for (let t = 0.8; t < TOTAL - 0.6; t += b * 3, bar++) {
  const [r, ch] = prog[bar % 8];
  const notes = [ch[0], ch[1], ch[2], ch[0] + 12];
  pad(t, ch.map((m) => m - 12), b * 3 + 0.3, 0.010);
  pizz(t, r - 12 + 12, 0.17); pizz(t + b, r + 7 - 12 + 12, 0.1); pizz(t + 2 * b, r + 7 - 12 + 12, 0.1);
  fig[bar % 4].forEach((n, k) => harp(t + k * b / 2, notes[n] + 12, k === 0 ? 0.11 : 0.08, 0.1));
  harp(t, ch[0], 0.06, -0.3); harp(t, ch[2], 0.05, -0.3);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.6); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.01 * x) * Math.exp(-x * 6))); } };
const sfx = {
  brush: mono(0.55, (w) => { let lp = 0, hp = 0, pr = 0; for (let i = 0; i < 0.55 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.7 * (hp + n - pr); pr = n; lp += 0.3 * (hp - lp); const e = Math.sin(Math.PI * Math.min(1, x / 0.5)); w(i, 0.8 * lp * e * (0.8 + 0.2 * Math.sin(TAU * 23 * x))); } }),
  flame: mono(1.6, (w) => { let lp = 0; for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.2) * Math.min(1, (1.6 - x) / 0.6); lp += 0.05 * (rnd() - lp); w(i, e * (1.6 * lp + (Math.abs(rnd()) > 0.997 ? 0.6 * rnd() : 0))); } }),
  stamp: mono(0.5, (w) => { let ph = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; ph += (60 + 160 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 12) * Math.sin(TAU * ph) + (x < 0.02 ? 0.4 * rnd() * (1 - x / 0.02) : 0)); } }),
  drip: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (900 + 1400 * x / 0.06) / SR; w(i, x < 0.08 ? Math.exp(-x * 40) * Math.sin(TAU * ph) : 0); } }),
  chime: mono(1.4, (w) => { [1175, 1480, 1760].forEach((f, j) => ping(w, j * 0.07, f, 0.35, 3)); }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  paper: mono(0.4, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.9 * (hp + n - pr); pr = n; w(i, 0.5 * hp * Math.sin(Math.PI * x / 0.4) * (Math.abs(rnd()) > 0.6 ? 1 : 0.3)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
