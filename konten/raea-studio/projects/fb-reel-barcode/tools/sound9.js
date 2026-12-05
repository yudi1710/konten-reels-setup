// Musik "supermarket bossa": electric piano (Rhodes), bas bossa, rim click, shaker. 100 BPM, C mayor.
// SFX: bip scanner, printer struk, laci kasir, desir pasir, ombak, tinta meleber, klik label harga, laser, pop, tick.
// node tools/sound9.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 130), P = path.resolve(__dirname, '..');
let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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

// electric piano: sinus + partial lonceng yang cepat hilang + tremolo stereo
function ep(t, m, len, v) {
  const s = Math.round(t * SR), f = hz(m), n = Math.round((len + 0.8) * SR);
  for (let i = 0; i < n; i++) { const x = i / SR, rel = x > len ? Math.exp(-(x - len) * 9) : 1;
    const e = Math.min(1, x / 0.004) * Math.exp(-x * 1.1) * rel;
    const o = Math.sin(TAU * f * x + 0.9 * Math.exp(-x * 5) * Math.sin(TAU * f * x)) + 0.25 * Math.exp(-x * 14) * Math.sin(TAU * f * 7 * x);
    const tr = 0.5 + 0.5 * Math.sin(TAU * 4.5 * x);
    const val = v * e * o; add(s + i, val * (0.6 + 0.4 * tr), -0.25); add(s + i, val * (0.6 + 0.4 * (1 - tr)), 0.25); }
}
function bass(t, m, len, v) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.01) * Math.exp(-x * 2.2) * Math.min(1, (len - x) / 0.06); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * 2 * f * x)), 0); } }
function rim(t, v) { const s = Math.round(t * SR); for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 90) * (Math.sin(TAU * 1700 * x) * 0.6 + rnd() * 0.4), 0.2); } }
function shk(t, v) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.07 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.9 * (hp + n - pr); pr = n; add(s + i, v * hp * Math.sin(Math.PI * x / 0.07), -0.3); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (50 + 60 * Math.exp(-x * 40)) / SR; add(s + i, v * Math.exp(-x * 12) * Math.sin(TAU * ph), 0); } }

const BPM = 100, b = 60 / BPM;
// Cmaj9 - Am9 - Dm9 - G13
const prog = [[36, [64, 67, 71, 74]], [33, [60, 64, 67, 71]], [38, [65, 69, 72, 76]], [31, [65, 69, 71, 76]]];
const bossaBass = [[0, 0, 1.3], [1.5, 7, 0.45], [2, 7, 1.3], [3.5, 0, 0.45]];
const comp = [0, 1.5, 2.5, 3.5]; // ketukan comping ala bossa
const rims = [0, 0.75, 1.5, 2.5, 3.25];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const [root, ch] = prog[bar % 4];
  const full = bar >= 2;
  comp.forEach((k, j) => { if (bar === 0 && j > 0) return; ch.forEach((m, q) => ep(t + k * b + q * 0.008, m - 12 + (q === 3 ? 0 : 0), b * (j === 0 ? 1.2 : 0.7), 0.03 * (j === 0 ? 1 : 0.75))); });
  if (bar >= 1) bossaBass.forEach(([k, iv, len]) => bass(t + k * b, root + iv, b * len, 0.17));
  if (full) { rims.forEach((k) => rim(t + k * b, 0.05)); for (let k = 0; k < 16; k++) shk(t + k * b / 4, k % 4 === 2 ? 0.035 : 0.02); kick(t, 0.09); kick(t + 2 * b, 0.07); }
  if (bar >= 4 && bar % 2 === 0) [0, 0.5, 1, 1.5].forEach((k, j) => ep(t + (2 + k) * b, ch[(j + 1) % 4] + 12, b * 0.5, 0.016));
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.6) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  beep: mono(0.22, (w) => { for (let i = 0; i < 0.2 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.004) * Math.min(1, (0.2 - x) / 0.02); w(i, 0.8 * e * (Math.sin(TAU * 2850 * x) + 0.2 * Math.sin(TAU * 5700 * x))); } }),
  printer: mono(1.0, (w) => { for (let i = 0; i < 0.95 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.03) * Math.min(1, (0.95 - x) / 0.06); const g = (Math.floor(x * 260) % 2) ? 1 : 0.4;
    w(i, e * (0.35 * rnd() * g + 0.25 * Math.sign(Math.sin(TAU * 130 * x)) * 0.5 + 0.15 * Math.sin(TAU * 820 * x))); } }),
  register: mono(1.4, (w) => { for (const [at, f] of [[0, 2093], [0.05, 2637]]) { const s = Math.round(at * SR); for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; w(s + i, 0.45 * Math.exp(-x * 3.5) * (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * f * 2.4 * x))); } }
    const s2 = Math.round(0.12 * SR); let lp = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; lp += 0.25 * (rnd() - lp); w(s2 + i, 0.6 * lp * Math.exp(-x * 8)); }
    const s3 = Math.round(0.45 * SR); for (let i = 0; i < 0.08 * SR; i++) { const x = i / SR; w(s3 + i, 0.7 * Math.exp(-x * 60) * (rnd() * 0.6 + Math.sin(TAU * 180 * x) * 0.6)); } }),
  sand: mono(0.8, (w) => { let lp = 0; for (let i = 0; i < 0.8 * SR; i++) { const x = i / SR; lp += 0.5 * (rnd() - lp); w(i, 0.5 * (rnd() - lp) * Math.sin(Math.PI * x / 0.8) ** 2 * (0.6 + 0.4 * Math.abs(Math.sin(TAU * 11 * x)))); } }),
  wave: mono(3.0, (w) => { let lp = 0, lp2 = 0; for (let i = 0; i < 3 * SR; i++) { const x = i / SR; lp += 0.08 * (rnd() - lp); lp2 += 0.6 * (rnd() - lp2); const e = Math.sin(Math.PI * x / 3) ** 2; w(i, e * (lp * 1.4 + 0.25 * (rnd() - lp2) * Math.max(0, Math.sin(Math.PI * (x - 1) / 2)))); } }),
  splat: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += (0.6 * Math.exp(-x * 6) + 0.05) * (rnd() - lp); w(i, 0.8 * lp * Math.exp(-x * 7)); }
    let ph = 0; for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR; ph += (220 - 160 * x / 0.25) / SR; w(i, 0.4 * Math.exp(-x * 14) * Math.sin(TAU * ph)); } }),
  sticker: mono(0.35, (w) => { for (const [at, v] of [[0, 0.8], [0.06, 0.5]]) { const s = Math.round(at * SR); for (let i = 0; i < 0.05 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * 120) * (rnd() * 0.7 + Math.sin(TAU * 900 * x) * 0.4)); } }
    let lp = 0; const s3 = Math.round(0.09 * SR); for (let i = 0; i < 0.2 * SR; i++) { const x = i / SR; lp += 0.4 * (rnd() - lp); w(s3 + i, 0.25 * (rnd() - lp) * Math.exp(-x * 25)); } }),
  laser: mono(0.6, (w) => { let ph = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; ph += (600 + 2600 * (x / 0.6) ** 1.5) / SR; const e = Math.sin(Math.PI * x / 0.6); w(i, 0.35 * e * Math.sin(TAU * ph) + 0.15 * e * rnd()); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 100) * (Math.sin(TAU * 3200 * x) * 0.6 + rnd() * 0.4)); } }),
  ding: mono(1.4, (w) => { for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 3) * Math.min(1, x / 0.003) * (Math.sin(TAU * 1318 * x) + 0.3 * Math.sin(TAU * 3637 * x) * Math.exp(-x * 8))); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
