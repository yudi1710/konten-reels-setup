// Musik "kaca & air": celesta/glass arpeggio + pad hangat + sub pulse + tetes air, 84 BPM. SFX air.
// node tools/sound6.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 90), P = path.resolve(__dirname, '..');
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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

// ---------- musik ----------
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
function celesta(t, m, v, pan) { const f = hz(m), s = Math.round(t * SR);
  for (let i = 0; i < 2.4 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.002) * Math.exp(-x * 2.1);
    add(s + i, v * e * (Math.sin(6.2832 * f * x) + 0.28 * Math.sin(6.2832 * f * 4.01 * x) * Math.exp(-x * 7) + 0.12 * Math.sin(6.2832 * f * 2 * x)), pan); } }
function pad(t, m, v, len, pan) { const f = hz(m), s = Math.round(t * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.9) * Math.min(1, (len - x) / 0.9);
    const o = Math.sin(6.2832 * f * x) + 0.5 * Math.sin(6.2832 * f * 1.003 * x + 1) + 0.25 * Math.sin(6.2832 * 2 * f * x) * (0.6 + 0.4 * Math.sin(6.2832 * 0.3 * x));
    add(s + i, v * e * o, pan); } }
function sub(t, m, v, len) { const f = hz(m), s = Math.round(t * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.exp(-x * 1.8); add(s + i, v * e * Math.sin(6.2832 * f * x), 0); } }
function drop(buf, t, v, f0 = 900, pan = 0) { // tetes air: sinus yang naik cepat
  const s = Math.round(t * SR); let ph = 0;
  for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; ph += (f0 * (1 + 2.2 * (1 - Math.exp(-x * 40)))) / SR;
    const val = v * Math.exp(-x * 38) * Math.sin(6.2832 * ph); if (buf) buf(s + i, val, pan); } }
function shaker(t, v, pan) { const s = Math.round(t * SR); let hp = 0, prev = 0;
  for (let i = 0; i < 0.07 * SR; i++) { const n = rnd(); hp = 0.9 * (hp + n - prev); prev = n; add(s + i, v * hp * Math.exp(-i / SR * 55), pan); } }
const BPM = 84, b = 60 / BPM;
// Dmaj9 - Bm9 - Gmaj9 - A6sus
const prog = [[38, [62, 66, 69, 73, 76]], [35, [61, 62, 66, 69, 73]], [31, [59, 62, 66, 69, 74]], [33, [61, 64, 66, 69, 71]]];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const [root, ch] = prog[bar % 4];
  ch.slice(0, 3).forEach((m, j) => pad(t, m - 12, 0.012, b * 4 + 0.6, (j - 1) * 0.4));
  sub(t, root, 0.2, b * 1.8); sub(t + b * 2.5, root, 0.12, b * 1.2);
  const arp = [0, 2, 4, 3, 1, 3, 2, 4];
  arp.forEach((k, j) => { if (bar >= 1 && !(bar % 8 === 7 && j > 4)) celesta(t + j * b / 2, ch[k] + 12, j % 2 ? 0.022 : 0.03, (j % 3 - 1) * 0.5); });
  if (bar >= 2) for (let k = 0; k < 8; k++) shaker(t + k * b / 2 + 0.01, k % 2 ? 0.012 : 0.02, 0.3);
  if (bar >= 2) [b * 1, b * 3].forEach((o) => drop(add, t + o, 0.09, 520, -0.2));
  if (bar >= 4 && bar % 2 === 0) drop(add, t + b * 3.5, 0.05, 1300, 0.4);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 1.2) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX (mono) ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  drop: mono(0.25, (w) => drop(w, 0.005, 1, 700)),
  bubbles: mono(0.9, (w) => { for (let k = 0; k < 9; k++) drop(w, 0.02 + k * 0.08 + Math.abs(rnd()) * 0.04, 0.5 + 0.4 * Math.abs(rnd()), 500 + Math.abs(rnd()) * 900); }),
  clink: mono(1.4, (w) => { const P = [1, 2.76, 5.4, 8.93]; for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; let v = 0; P.forEach((p, j) => v += Math.sin(6.2832 * 1850 * p * x) * Math.exp(-x * (3 + j * 4)) / (j + 1)); w(i, v * Math.min(1, x / 0.001)); } }),
  pour: mono(1.3, (w) => { let lp = 0, bp = 0; for (let i = 0; i < 1.3 * SR; i++) { const x = i / SR, n = rnd(); lp += 0.25 * (n - lp); bp = lp - bp * 0.2; const e = Math.min(1, x / 0.15) * Math.min(1, (1.3 - x) / 0.4); w(i, e * bp * (0.7 + 0.3 * Math.sin(6.2832 * 13 * x + Math.sin(x * 40)))); } }),
  swish: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR, c = 0.03 + 0.4 * Math.sin(Math.PI * x / 0.6) ** 2; lp += c * (rnd() - lp); w(i, lp * Math.sin(Math.PI * x / 0.6) ** 2); } }),
  thud: mono(0.7, (w) => { let ph = 0; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; ph += (42 + 70 * Math.exp(-x * 25)) / SR; w(i, Math.exp(-x * 6) * Math.sin(6.2832 * ph) + 0.15 * rnd() * Math.exp(-x * 60)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok');
