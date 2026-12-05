// Musik lo-fi electric piano + kick lembut (gaya video Nokia). node tools/music2.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 80), P = path.resolve(__dirname, '..');
let seed = 3; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const L = new Float32Array(Math.round(TOTAL * SR)), Rr = new Float32Array(L.length);
function add(i, v, pan = 0) { if (i >= 0 && i < L.length) { L[i] += v * (1 - pan) ; Rr[i] += v * (1 + pan); } }
function epiano(t0, midi, vel, len, pan) {
  const f = hz(midi), s0 = Math.round(t0 * SR), n = Math.round((len + 1.2) * SR);
  for (let i = 0; i < n; i++) { const t = i / SR; const env = Math.min(1, t / 0.008) * Math.exp(-t * 1.1) * (t > len ? Math.exp(-(t - len) * 5) : 1);
    const trem = 1 + 0.12 * Math.sin(6.2832 * 4.5 * t);
    add(s0 + i, vel * env * trem * (Math.sin(6.2832 * f * t + 0.6 * Math.sin(6.2832 * f * 2 * t) * Math.exp(-t * 4)) ), pan); }
}
function kick(t0, vel) { const s0 = Math.round(t0 * SR); for (let i = 0; i < 0.35 * SR; i++) { const t = i / SR; const f = 45 + 90 * Math.exp(-t * 28); add(s0 + i, vel * Math.sin(6.2832 * f * t) * Math.exp(-t * 9)); } }
function hat(t0, vel) { const s0 = Math.round(t0 * SR); let lp = 0; for (let i = 0; i < 0.05 * SR; i++) { const x = rnd(); lp += 0.6 * (x - lp); add(s0 + i, vel * (x - lp) * Math.exp(-i / SR * 90), 0.3); } }
const BPM = 88, beat = 60 / BPM;
const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]]; // Am7 Fmaj7 Cmaj7 G6
const bassN = [45, 41, 36, 43];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += beat * 4, bar++) {
  const k = bar % 4, intro = bar < 2;
  chords[k].forEach((m, j) => epiano(t + j * 0.012, m, 0.09, beat * 3.6, (j - 1.5) * 0.15));
  if (bar % 2 === 1) epiano(t + beat * 2.5, chords[k][3] + 12, 0.05, beat, 0.3);
  // bass
  const f = hz(bassN[k]); const s0 = Math.round(t * SR);
  for (let i = 0; i < beat * 3.8 * SR; i++) { const tt = i / SR; add(s0 + i, 0.14 * Math.min(1, tt / 0.02) * Math.exp(-tt * 0.8) * Math.sin(6.2832 * f * tt)); }
  if (!intro) { kick(t, 0.5); kick(t + beat * 2.5, 0.35); for (let h = 0; h < 8; h++) hat(t + h * beat / 2 + (h % 2 ? 0.03 : 0), h % 2 ? 0.05 : 0.03); }
}
// fade + simpan stereo
const n = L.length, b = Buffer.alloc(44 + n * 4);
let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i]));
const g = 0.89 / pk;
b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) { const t = i / SR, fd = Math.min(1, t / 1) * Math.min(1, (TOTAL - t) / 1.5);
  b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * fd)) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Rr[i] * g * fd)) * 32767), 46 + i * 4); }
fs.writeFileSync(path.join(P, 'assets/music.wav'), b); console.log('music ok');
