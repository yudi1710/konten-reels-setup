// Piano dokumenter + motif bonang slendro, 76 BPM. node tools/music4.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 88), P = path.resolve(__dirname, '..');
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function piano(t, m, v, pan) { const f = hz(m), s = Math.round(t * SR); for (let i = 0; i < 3.5 * SR; i++) { const x = i / SR; const e = Math.min(1, x / 0.005) * Math.exp(-x * 1.3);
  add(s + i, v * e * (Math.sin(6.2832 * f * x) + 0.4 * Math.sin(6.2832 * 2 * f * x) * Math.exp(-x * 3) + 0.15 * Math.sin(6.2832 * 3 * f * x) * Math.exp(-x * 5)), pan); } }
function bonang(t, f, v, pan) { const s = Math.round(t * SR); for (let i = 0; i < 2.5 * SR; i++) { const x = i / SR; const e = Math.min(1, x / 0.002) * Math.exp(-x * 2.2);
  add(s + i, v * e * (Math.sin(6.2832 * f * x) + 0.5 * Math.sin(6.2832 * f * 2.76 * x) * Math.exp(-x * 6) + 0.25 * Math.sin(6.2832 * f * 5.4 * x) * Math.exp(-x * 12)), pan); } }
function strings(t, m, v, len) { const s = Math.round(t * SR); [m, m + 7, m + 12].forEach((mm, j) => { const f = hz(mm); let ph = 0, lp = 0; for (let i = 0; i < len * SR; i++) { const x = i / SR; ph += f * (1 + 0.003 * Math.sin(6.2832 * 5 * x + j)) / SR; const saw = 2 * (ph % 1) - 1; lp += 0.04 * (saw - lp);
  const e = Math.sin(Math.PI * Math.min(1, x / len)) ** 2; add(s + i, v * e * lp, (j - 1) * 0.4); } }); }
const BPM = 76, beat = 60 / BPM;
// slendro (perkiraan, ~240 cent per langkah) dari D4
const sl = [0, 2.4, 4.8, 7.2, 9.6, 12].map((c) => 293.66 * Math.pow(2, c / 12));
const chords = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60]]; // Dm Bb C Am
const motif = [0, 2, 3, 2, 4, 3, 2, 0];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += beat * 4, bar++) {
  const ch = chords[bar % 4];
  piano(t, ch[0] - 12, 0.08, -0.1);
  ch.slice(1).forEach((m, j) => piano(t + beat * (j * 0.5 + 0.5), m, 0.05, 0.2 * (j - 1)));
  piano(t + beat * 2.5, ch[2] + 12, 0.035, 0.3);
  if (bar >= 2) motif.forEach((k, j) => { if ((bar + j) % 3 !== 2) bonang(t + j * beat / 2, sl[k], 0.035, 0.35); });
  if (bar % 4 === 0 && bar >= 4) strings(t, ch[0], 0.05, beat * 16);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 1.5) * Math.min(1, (TOTAL - t) / 2); L[i] *= fd; R[i] *= fd; }
const b = Buffer.alloc(44 + N * 4); let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / pk;
b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { b.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); b.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
fs.writeFileSync(path.join(P, 'assets/music.wav'), b); console.log('music ok');
