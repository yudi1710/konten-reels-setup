// Music "Americana": plucked banjo-like strings (Karplus-Strong), soft upright bass, warm pad, light shaker. 104 BPM, G major.
// SFX: series sting (the same for every episode of "Why is it like that?"), pop, whoosh, ding, coin, brush, crowd, rain, shimmer.
// node tools/sound13.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 38), P = path.resolve(__dirname, '..');
let seed = 91; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
function pluck(t, m, v, pan = 0, damp = 0.993) { const s = Math.round(t * SR), f = hz(m), Np = Math.round(SR / f); const buf = new Float32Array(Np).map(() => rnd()); let k = 0;
  for (let i = 0; i < 1.2 * SR; i++) { const a = buf[k % Np], b = buf[(k + 1) % Np]; buf[k % Np] = 0.5 * (a + b) * damp; k++; add(s + i, v * a * Math.min(1, i / 30), pan); } }
function bass(t, m, len, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.01) * Math.exp(-x * 2.6) * Math.min(1, (len - x) / 0.05); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * 2 * f * x)), 0); } }
function pad(t, ms, len, v) { const s = Math.round(t * SR); ms.forEach((m, j) => { const f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.7) * Math.min(1, (len - x) / 0.7); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.2 * Math.sin(TAU * 2 * f * x)), j % 2 ? 0.35 : -0.35); } }); }
function shk(t, v) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.9 * (hp + n - pr); pr = n; add(s + i, v * hp * Math.sin(Math.PI * x / 0.06), 0.3); } }
const b = 60 / 104;
const prog = [[43, [67, 71, 74]], [40, [64, 67, 71]], [36, [60, 64, 67]], [38, [62, 66, 69]]]; // G Em C D
const roll = [0, 1, 2, 1, 0, 2, 1, 2];
let bar = 0;
for (let t = 1.0; t < TOTAL - 0.5; t += b * 4, bar++) {
  const [r, ch] = prog[bar % 4];
  pad(t, ch.map((m) => m - 12), b * 4 + 0.4, 0.016);
  for (let k = 0; k < 8; k++) pluck(t + k * b / 2, ch[roll[k]] + (k === 6 ? 12 : 0), 0.07, k % 2 ? 0.3 : -0.3);
  bass(t, r, b * 1.5, 0.15); bass(t + 2 * b, r + 7, b * 1.4, 0.12);
  if (bar >= 1) for (let k = 0; k < 8; k++) shk(t + k * b / 2, k % 2 ? 0.03 : 0.018);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.2) * Math.min(1, (TOTAL - t) / 1.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.01 * x) * Math.exp(-x * 6))); } };
const sfx = {
  // series sting: rising whoosh + two-note chime (G5 -> D6). Keep identical across episodes.
  sting: mono(1.4, (w) => { let lp = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; lp += (0.05 + 0.5 * x / 0.35) * (rnd() - lp); w(i, 0.5 * lp * Math.sin(Math.PI * x / 0.35)); } ping(w, 0.3, 784, 0.6, 4); ping(w, 0.42, 1175, 0.55, 3.5); }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.5)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.5)); } }),
  ding: mono(1.2, (w) => { ping(w, 0, 1318, 0.7, 3.5); }),
  coin: mono(0.8, (w) => { ping(w, 0, 3400, 0.5, 9); ping(w, 0.07, 4100, 0.4, 10); }),
  brush: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += 0.25 * (rnd() - lp); w(i, 0.5 * (rnd() - lp) * Math.sin(Math.PI * x / 0.6)); } }),
  crowd: mono(2.2, (w) => { let lp = 0, lp2 = 0; for (let i = 0; i < 2.2 * SR; i++) { const x = i / SR; lp += 0.06 * (rnd() - lp); lp2 += 0.3 * (lp - lp2); w(i, 2.2 * lp2 * Math.sin(Math.PI * x / 2.2) * (0.7 + 0.3 * Math.sin(TAU * 3 * x))); } }),
  rain: mono(2.0, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 2.0 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.95 * (hp + n - pr); pr = n; w(i, 0.3 * hp * Math.sin(Math.PI * x / 2)); } for (let k = 0; k < 30; k++) { const s = Math.round(Math.abs(rnd()) * 1.9 * SR); for (let i = 0; i < 0.01 * SR; i++) w(s + i, 0.3 * rnd() * Math.exp(-i / SR * 400)); } }),
  shimmer: mono(1.4, (w) => { [1568, 1976, 2349, 3136].forEach((f, j) => ping(w, j * 0.06, f, 0.25, 3)); }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
