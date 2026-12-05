// Retro 70-an: organ drawbar + bass + drum brush, 96 BPM, ringan. node tools/music5.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 90), P = path.resolve(__dirname, '..');
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
// organ: drawbar 16' 8' 4' 2 2/3', leslie pelan
function organ(t, m, v, len, pan) { const f = hz(m), s = Math.round(t * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.01) * Math.min(1, (len - x) / 0.06);
    const vib = 1 + 0.0025 * Math.sin(6.2832 * 5.6 * x), am = 0.85 + 0.15 * Math.sin(6.2832 * 5.6 * x + pan * 3);
    const o = Math.sin(6.2832 * f * 0.5 * x * vib) * 0.5 + Math.sin(6.2832 * f * x * vib) + 0.6 * Math.sin(6.2832 * 2 * f * x * vib) + 0.25 * Math.sin(6.2832 * 3 * f * x * vib);
    add(s + i, v * e * am * o, pan); } }
function bass(t, m, v, len) { const f = hz(m), s = Math.round(t * SR); let lp = 0;
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.004) * Math.exp(-x * 2.5) * Math.min(1, (len - x) / 0.03);
    const raw = Math.sin(6.2832 * f * x) + 0.3 * Math.sin(6.2832 * 2 * f * x); lp += 0.3 * (raw - lp); add(s + i, v * e * lp, 0); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += (48 + 90 * Math.exp(-x * 30)) / SR; add(s + i, v * Math.exp(-x * 9) * Math.sin(6.2832 * ph)); } }
function brush(t, v, len, pan) { const s = Math.round(t * SR); let hp = 0, prev = 0; for (let i = 0; i < len * SR; i++) { const x = i / SR, n = rnd(); hp = 0.85 * (hp + n - prev); prev = n;
  add(s + i, v * hp * Math.exp(-x * (3 / len)), pan); } }
function snare(t, v) { const s = Math.round(t * SR); for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR; add(s + i, v * (0.6 * rnd() * Math.exp(-x * 14) + 0.4 * Math.sin(6.2832 * 190 * x) * Math.exp(-x * 25)), 0.05); } }
function vib(t, m, v, pan) { const f = hz(m), s = Math.round(t * SR); for (let i = 0; i < 2 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.003) * Math.exp(-x * 2.2) * (0.8 + 0.2 * Math.sin(6.2832 * 6 * x));
  add(s + i, v * e * (Math.sin(6.2832 * f * x) + 0.2 * Math.sin(6.2832 * 4 * f * x) * Math.exp(-x * 8)), pan); } }
const BPM = 96, b = 60 / BPM;
// F maj7 - Dm7 - Gm7 - C7
const prog = [[53, [57, 60, 64]], [50, [57, 60, 65]], [55, [58, 62, 65]], [48, [58, 60, 64]]];
const mel = [72, 69, 67, 69, 72, 74, 72, 69];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const [root, ch] = prog[bar % 4];
  // organ comping: tahan di ketukan 1, stab di 2.5
  ch.forEach((m, j) => { organ(t, m, 0.022, b * 1.6, (j - 1) * 0.3); organ(t + b * 2.5, m, 0.018, b * 0.9, (j - 1) * 0.3); });
  // bass: 1, 2&, 3, 4 (root - fifth)
  bass(t, root - 12, 0.16, b * 0.9); bass(t + b * 1.5, root - 12, 0.11, b * 0.45); bass(t + b * 2, root - 5, 0.13, b * 0.9); bass(t + b * 3, root - 10, 0.1, b * 0.9);
  if (bar >= 1) { kick(t, 0.22); kick(t + b * 2.5, 0.15); snare(t + b, 0.07); snare(t + b * 3, 0.07);
    for (let k = 0; k < 8; k++) brush(t + k * b / 2, k % 2 ? 0.018 : 0.03, b / 2, 0.25); }
  if (bar >= 4 && bar % 8 >= 4) mel.forEach((m, j) => { if (j % 3 !== 2) vib(t + j * b / 2, m + (bar % 4 === 3 ? -2 : 0), 0.035, -0.3); });
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 1.0) * Math.min(1, (TOTAL - t) / 2); L[i] *= fd; R[i] *= fd; }
const B = Buffer.alloc(44 + N * 4); let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / pk;
B.write('RIFF', 0); B.writeUInt32LE(36 + N * 4, 4); B.write('WAVEfmt ', 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(2, 22);
B.writeUInt32LE(SR, 24); B.writeUInt32LE(SR * 4, 28); B.writeUInt16LE(4, 32); B.writeUInt16LE(16, 34); B.write('data', 36); B.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { B.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); B.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
fs.writeFileSync(path.join(P, 'assets/music.wav'), B); console.log('music ok');
