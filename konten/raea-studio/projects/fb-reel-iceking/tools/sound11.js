// Musik "waltz es": glass harmonica, petikan senar (pizzicato), bas lembut, 3/4 96 BPM, A minor -> C.
// SFX: denting es di gelas, es retak, angin dingin, ombak, gergaji es, lonceng kapal, koin, stempel, pop, tick, whoosh.
// node tools/sound11.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 124), P = path.resolve(__dirname, '..');
let seed = 41; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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

// glass harmonica: sinus murni, serangan lambat, sedikit vibrato
function glass(t, m, len, v, pan = 0) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < (len + 0.6) * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.18) * (x > len ? Math.exp(-(x - len) * 6) : 1) * (0.9 + 0.1 * Math.sin(TAU * 5 * x));
    add(s + i, v * e * (Math.sin(TAU * f * x) + 0.12 * Math.sin(TAU * 2 * f * x) + 0.05 * Math.sin(TAU * 3 * f * x)), pan); } }
// pizzicato: senar dipetik (Karplus-Strong)
function pizz(t, m, v, pan = 0) { const s = Math.round(t * SR), f = hz(m), Np = Math.round(SR / f); const buf = new Float32Array(Np).map(() => rnd()); let k = 0;
  for (let i = 0; i < 0.9 * SR; i++) { const a = buf[k % Np], b = buf[(k + 1) % Np]; buf[k % Np] = 0.5 * (a + b) * 0.985; k++; add(s + i, v * a * Math.min(1, i / 40), pan); } }
function bass(t, m, len, v) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.exp(-x * 2.5) * Math.min(1, (len - x) / 0.05); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.2 * Math.sin(TAU * 2 * f * x)), 0); } }

const BPM = 96, b = 60 / BPM, BAR = 3 * b;
// Am - F - C - E  |  Am - Dm - E - Am
const prog = [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [40, [56, 59, 64]], [45, [57, 60, 64]], [38, [57, 62, 65]], [40, [56, 59, 64]], [45, [57, 60, 64]]];
const mel = [[76, 74, 72], [72, 69, 72], [71, 72, 74], [76, 71, 68], [69, 72, 76], [77, 74, 72], [71, 68, 71], [69, 69, 69]];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += BAR, bar++) {
  const [root, ch] = prog[bar % 8];
  if (bar >= 1) bass(t, root, b * 1.2, 0.16);
  if (bar >= 1) { ch.forEach((m, j) => { pizz(t + b, m, 0.06, j % 2 ? 0.3 : -0.3); pizz(t + 2 * b, m, 0.05, j % 2 ? -0.3 : 0.3); }); }
  glass(t, ch[0] + 12, BAR * 0.95, 0.018, -0.2); glass(t, ch[2] + 12, BAR * 0.95, 0.014, 0.2);
  if (bar >= 4) { const mm = mel[bar % 8]; mm.forEach((m, j) => { if (bar % 8 === 7 && j > 0) return; glass(t + j * b, m, b * (bar % 8 === 7 ? 2.8 : 0.9), 0.03, 0); }); }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.8) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * f * 2.7 * x) * Math.exp(-x * 20))); } };
const sfx = {
  clink: mono(1.2, (w) => { ping(w, 0, 2350, 0.6, 7); ping(w, 0.09, 3100, 0.45, 9); ping(w, 0.21, 2700, 0.3, 10); }),
  crack: mono(0.9, (w) => { for (let k = 0; k < 18; k++) { const at = k * 0.018 * (1 + k * 0.1), s = Math.round(at * SR); for (let i = 0; i < 0.025 * SR; i++) w(s + i, (0.8 - k * 0.035) * rnd() * Math.exp(-i / SR * 200)); }
    ping(w, 0, 900, 0.3, 14); }),
  wind: mono(2.6, (w) => { let lp = 0, lp2 = 0; for (let i = 0; i < 2.6 * SR; i++) { const x = i / SR, c = 0.02 + 0.05 * Math.sin(Math.PI * x / 2.6) * (1 + 0.5 * Math.sin(TAU * 0.9 * x)); lp += c * (rnd() - lp); lp2 += 0.3 * (lp - lp2); w(i, 3 * lp2 * Math.sin(Math.PI * x / 2.6)); } }),
  wave: mono(3.0, (w) => { let lp = 0; for (let i = 0; i < 3 * SR; i++) { const x = i / SR; lp += 0.08 * (rnd() - lp); w(i, 1.4 * lp * Math.sin(Math.PI * x / 3) ** 2); } }),
  saw: mono(1.4, (w) => { for (let k = 0; k < 4; k++) { const s = Math.round(k * 0.34 * SR); let lp = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; lp += 0.5 * (rnd() - lp); w(s + i, 0.5 * (rnd() - lp) * Math.sin(Math.PI * x / 0.3) * (0.6 + 0.4 * Math.sign(Math.sin(TAU * 60 * x)))); } } }),
  bell: mono(2.4, (w) => { ping(w, 0, 880, 0.5, 2.2); ping(w, 0, 1320, 0.25, 3); ping(w, 0.55, 880, 0.4, 2.4); }),
  coin: mono(0.8, (w) => { ping(w, 0, 3500, 0.5, 9); ping(w, 0.06, 4200, 0.4, 10); }),
  stamp: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (110 + 120 * Math.exp(-x * 40)) / SR; w(i, 0.8 * Math.exp(-x * 14) * Math.sin(TAU * ph) + 0.3 * rnd() * Math.exp(-x * 80)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 100) * (Math.sin(TAU * 3000 * x) * 0.6 + rnd() * 0.4)); } }),
  whoosh: mono(0.7, (w) => { let lp = 0; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.7)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.7)); } }),
  drip: mono(0.5, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (900 + 1400 * x / 0.06) / SR; w(i, 0.6 * Math.exp(-x * 40) * Math.sin(TAU * ph)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
