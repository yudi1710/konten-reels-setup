// Music "scriptorium": a soft pipe-organ drone on D and A, a plainchant-like recorder line in D Dorian, a frame drum on 1,
// handbells at phrase ends. Original tune, 76 BPM, gently swelling. Different from #9's swing.
// SFX: bell (church handbell), page (page turn), quill (nib scratch), stamp (thud), pop, shimmer (gold leaf), whoosh, tick, rub (eraser).
// node tools/sound22.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 44), P = path.resolve(__dirname, '..');
let seed = 1100; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const Q = 60 / 76;
// organ drone: additive flue pipes (1, 2, 3, 4 harmonics), slow swell, the drone shifts D/A -> C/G -> D/A
function organ(t0, len, notes, v) {
  const s = Math.round(t0 * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.6) * Math.min(1, (len - x) / 0.6);
    let y = 0; for (const m of notes) { const f = hz(m); y += Math.sin(TAU * f * x) + 0.5 * Math.sin(TAU * 2 * f * x) + 0.22 * Math.sin(TAU * 3 * f * x) + 0.12 * Math.sin(TAU * 4 * f * x); }
    add(s + i, v * e * y / notes.length * (1 + 0.04 * Math.sin(TAU * 0.3 * x)), 0); }
}
// recorder: sine + breath noise + gentle vibrato
function recorder(t0, m, len, v) {
  const s = Math.round(t0 * SR), f = hz(m); let ph = 0, lp = 0;
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.05) * Math.min(1, (len - x) / 0.08);
    ph += f * (1 + 0.006 * Math.sin(TAU * 5 * x) * Math.min(1, x / 0.3)) / SR; lp += 0.2 * (rnd() - lp);
    add(s + i, v * e * (Math.sin(TAU * ph) + 0.12 * Math.sin(TAU * 2 * ph) + 0.05 * lp), 0.2); }
}
function drum(t0, v) { const s = Math.round(t0 * SR); let ph = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; ph += (70 + 40 * Math.exp(-x * 20)) / SR; add(s + i, v * Math.exp(-x * 7) * (Math.sin(TAU * ph) + 0.15 * rnd() * Math.exp(-x * 40)), -0.1); } }
function handbell(t0, m, v) { const s = Math.round(t0 * SR), f = hz(m); for (let i = 0; i < 2.5 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 1.8) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.45 * Math.sin(TAU * f * 2.4 * x) * Math.exp(-x * 3) + 0.25 * Math.sin(TAU * f * 3.0 * x) * Math.exp(-x * 4)), -0.3); } }
// D Dorian chant phrases (midi, beats)
const phr = [
  [[62, 1], [64, 1], [65, 2], [64, 1], [62, 1], [64, 2]],
  [[65, 1], [67, 1], [69, 2], [67, 1], [65, 1], [64, 2]],
  [[69, 1], [72, 1], [71, 1], [69, 1], [67, 2], [65, 2]],
  [[64, 1], [65, 1], [64, 1], [60, 1], [62, 4]],
];
const drones = [[38, 45, 50], [36, 43, 48], [38, 45, 50], [38, 45, 50]];
let t = 0.3, k = 0;
while (t < TOTAL - 1) {
  const len = Q * 8;
  organ(t, Math.min(len + 0.5, TOTAL - t), drones[k % 4], 0.22);
  if (k >= 0) { let o = 0; for (const [m, d] of phr[k % 4]) { recorder(t + o * Q, m + 12, d * Q * 0.98, 0.12); o += d; } }
  for (let b = 0; b < 8; b += 2) drum(t + b * Q, b === 0 ? 0.28 : 0.15);
  handbell(t + 7 * Q, k % 2 ? 74 : 81, 0.07);
  t += len; k++;
}
for (let i = 0; i < N; i++) { const x = i / SR, fd = Math.min(1, x / 0.4) * Math.min(1, (TOTAL - x) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  bell: mono(2.2, (w) => { for (const [f, v, d] of [[880, 0.5, 1.6], [880 * 2.4, 0.25, 2.6], [880 * 3.0, 0.15, 3.5], [880 * 0.5, 0.2, 1.2]]) for (let i = 0; i < 2.2 * SR; i++) { const x = i / SR; w(i, v * Math.exp(-x * d) * Math.min(1, x / 0.002) * Math.sin(TAU * f * x)); } }),
  page: mono(0.45, (w) => { let lp = 0; for (let i = 0; i < 0.45 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.45) ** 1.5; lp += (0.08 + 0.25 * Math.sin(Math.PI * x / 0.45)) * (rnd() - lp); const fl = 0.6 + 0.4 * Math.abs(Math.sin(TAU * 18 * x)); w(i, e * lp * fl * 1.5); } }),
  quill: mono(0.7, (w) => { let lp = 0; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; lp += 0.5 * (rnd() - lp); const stroke = Math.max(0, Math.sin(TAU * 4.3 * x)) ** 2; w(i, (rnd() - lp) * stroke * 0.7 * Math.min(1, (0.7 - x) / 0.1)); } }),
  stamp: mono(0.35, (w) => { let ph = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += (110 + 150 * Math.exp(-x * 28)) / SR; w(i, Math.exp(-x * 15) * Math.sin(TAU * ph) + 0.25 * rnd() * Math.exp(-x * 70)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 480 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  shimmer: mono(1.6, (w) => { for (let k = 0; k < 7; k++) { const at = k * 0.06, f = hz(86 + [0, 3, 5, 7, 10, 12, 15][k]), s = Math.round(at * SR); for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; w(s + i, 0.22 * Math.exp(-x * 3.5) * Math.sin(TAU * f * x)); } } }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.5) ** 2; lp += (0.03 + 0.3 * x) * (rnd() - lp); w(i, e * lp * 1.6); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 120) * (Math.sin(TAU * 2600 * x) * 0.7 + rnd() * 0.4)); } }),
  rub: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += 0.12 * (rnd() - lp); w(i, lp * (0.5 + 0.5 * Math.abs(Math.sin(TAU * 9 * x))) * Math.sin(Math.PI * x / 0.5) * 2); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.08 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
