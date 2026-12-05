// Musik "dub pelabuhan": sub bas dalam, perkusi besi (clank), pad klakson kapal, akor ber-delay, 84 BPM, D minor.
// SFX: dentum kontainer jatuh, clank besi, rantai, klakson kapal, alarm mundur truk, desis hidrolik, kunci twistlock, stempel, pop, tick, whoosh.
// node tools/sound10.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 133), P = path.resolve(__dirname, '..');
let seed = 31; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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

function sub(t, m, len, v) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.015) * Math.min(1, (len - x) / 0.08) * (0.75 + 0.25 * Math.exp(-x * 3)); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.18 * Math.sin(TAU * 2 * f * x)), 0); } }
// clank: perkusi logam inharmonik
function clank(t, v, pan, base = 420) { const s = Math.round(t * SR), fr = [1, 2.31, 3.57, 4.83, 6.1].map((k) => base * k);
  for (let i = 0; i < 0.9 * SR; i++) { const x = i / SR; let o = 0; fr.forEach((f, j) => { o += Math.sin(TAU * f * x) * Math.exp(-x * (5 + j * 3)) / (j + 1); }); add(s + i, v * (o + 0.6 * rnd() * Math.exp(-x * 120)), pan); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (44 + 80 * Math.exp(-x * 30)) / SR; add(s + i, v * Math.exp(-x * 7) * Math.sin(TAU * ph), 0); } }
function hat(t, v) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.06 * SR; i++) { const n = rnd(); hp = 0.86 * (hp + n - pr); pr = n; add(s + i, v * hp * Math.exp(-i / SR * 70), 0.3); } }
// akor stab dengan delay (gaya dub)
function stab(t, notes, v) { for (let d = 0; d < 4; d++) { const tt = t + d * 0.535, g = v * Math.pow(0.45, d), pan = d % 2 ? 0.45 : -0.45, s = Math.round(tt * SR);
  notes.forEach((m) => { const f = hz(m); let lp = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; const saw = 2 * ((f * x) % 1) - 1; lp += (0.12 - d * 0.02) * (saw - lp); add(s + i, g * lp * Math.exp(-x * 9), pan); } }); } }
function horn(t, len, v) { const s = Math.round(t * SR); let lp = 0;
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.6) * Math.min(1, (len - x) / 1.2); const o = Math.sin(TAU * 73.4 * x) + 0.5 * Math.sin(TAU * 110 * x) + 0.3 * Math.sin(TAU * 146.8 * x * 1.003); lp += 0.08 * (o - lp); add(s + i, v * e * lp, 0); } }

const BPM = 84, b = 60 / BPM;
const prog = [[38, [62, 65, 69]], [34, [62, 65, 70]], [36, [60, 64, 67]], [33, [61, 64, 69]]]; // Dm - Bb - C - A
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const [root, ch] = prog[bar % 4];
  if (bar % 8 === 0) horn(t, b * 4, 0.05);
  if (bar >= 1) { sub(t, root, b * 1.5, 0.22); sub(t + b * 2, root, b * 0.9, 0.16); sub(t + b * 3, root + 7, b * 0.8, 0.13); }
  if (bar >= 1) { stab(t + b, ch, 0.05); stab(t + b * 3, ch, 0.04); }
  if (bar >= 2) { kick(t, 0.14); kick(t + b * 2.5, 0.09); clank(t + b * 2, 0.035, 0.2, 380); for (let k = 0; k < 8; k++) hat(t + k * b / 2 + b / 4, 0.022); }
  if (bar >= 4 && bar % 2 === 1) clank(t + b * 3.5, 0.025, -0.3, 610);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.8) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  thud: mono(1.2, (w) => { let ph = 0; for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; ph += (38 + 70 * Math.exp(-x * 25)) / SR; w(i, 0.9 * Math.exp(-x * 5) * Math.sin(TAU * ph)); }
    const fr = [180, 415, 655, 990]; for (let i = 0; i < 1.0 * SR; i++) { const x = i / SR; let o = 0; fr.forEach((f, j) => { o += Math.sin(TAU * f * x) * Math.exp(-x * (4 + j * 2)) / (j + 1); }); w(i, 0.35 * o + 0.4 * rnd() * Math.exp(-x * 60)); } }),
  clank: mono(0.9, (w) => { const fr = [520, 1201, 1856, 2512]; for (let i = 0; i < 0.9 * SR; i++) { const x = i / SR; let o = 0; fr.forEach((f, j) => { o += Math.sin(TAU * f * x) * Math.exp(-x * (6 + j * 3)) / (j + 1); }); w(i, 0.7 * o + 0.5 * rnd() * Math.exp(-x * 150)); } }),
  chain: mono(1.0, (w) => { for (let k = 0; k < 16; k++) { const at = k * 0.055 + Math.abs(rnd()) * 0.02, s = Math.round(at * SR), f = 1800 + Math.abs(rnd()) * 1600; for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR; w(s + i, (0.4 - k * 0.015) * (Math.sin(TAU * f * x) * 0.6 + rnd() * 0.4) * Math.exp(-x * 70)); } } }),
  horn: mono(2.6, (w) => { let lp = 0; for (let i = 0; i < 2.6 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.15) * Math.min(1, (2.6 - x) / 0.6); const o = Math.sign(Math.sin(TAU * 98 * x)) * 0.5 + Math.sin(TAU * 147 * x); lp += 0.06 * (o - lp); w(i, 0.8 * e * lp); } }),
  backup: mono(1.3, (w) => { for (let k = 0; k < 3; k++) { const s = Math.round(k * 0.45 * SR); for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.005) * Math.min(1, (0.25 - x) / 0.01); w(s + i, 0.5 * e * Math.sin(TAU * 1100 * x)); } } }),
  hydraulic: mono(1.2, (w) => { let lp = 0, ph = 0; for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 1.2); lp += 0.2 * (rnd() - lp); ph += (90 + 40 * x) / SR; w(i, e * (0.3 * lp + 0.25 * Math.sin(TAU * ph))); } }),
  lock: mono(0.4, (w) => { for (const [at, f, v] of [[0, 2400, 0.7], [0.09, 1500, 0.9]]) { const s = Math.round(at * SR); for (let i = 0; i < 0.08 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * 90) * (Math.sin(TAU * f * x) * 0.5 + rnd() * 0.5)); } } }),
  stamp: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (110 + 120 * Math.exp(-x * 40)) / SR; w(i, 0.8 * Math.exp(-x * 14) * Math.sin(TAU * ph) + 0.3 * rnd() * Math.exp(-x * 80)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 500 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 100) * (Math.sin(TAU * 2600 * x) * 0.5 + rnd() * 0.5)); } }),
  whoosh: mono(0.7, (w) => { let lp = 0; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.7)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.7)); } }),
  creak: mono(1.4, (w) => { let ph = 0; for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR, f = 60 + 25 * Math.sin(x * 5) + 10 * rnd(); ph += f / SR; const e = Math.sin(Math.PI * x / 1.4); w(i, e * 0.5 * (Math.sign(Math.sin(TAU * ph)) * 0.4 + Math.sin(TAU * ph * 2.9) * 0.4)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
