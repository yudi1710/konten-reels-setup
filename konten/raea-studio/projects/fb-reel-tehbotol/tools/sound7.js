// Musik "warung keroncong": betot (cello pizz), cak & cuk (petik Karplus-Strong), seruling lembut, 100 BPM, F mayor.
// SFX warung: clank seng, rolling door, mesin truk, gedebuk, cipratan, tutup botol, bel sepeda, detak jam, stempel.
// node tools/sound7.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 80), P = path.resolve(__dirname, '..');
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
// Karplus-Strong
function pluck(w, t, f, v, len, damp = 0.996, bright = 0.5, pan = 0) {
  const s = Math.round(t * SR), p = Math.max(2, Math.round(SR / f)), buf = new Float32Array(p);
  let lp = 0; for (let i = 0; i < p; i++) { lp += bright * (rnd() - lp); buf[i] = lp; }
  let k = 0;
  for (let i = 0; i < len * SR; i++) {
    const a = buf[k], b = buf[(k + 1) % p]; buf[k] = damp * 0.5 * (a + b);
    const e = Math.min(1, (len * SR - i) / (0.05 * SR));
    w(s + i, v * a * e, pan); k = (k + 1) % p;
  }
}
function flute(t, m, v, len, pan) { const f = hz(m), s = Math.round(t * SR); let lp = 0;
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.12) * Math.min(1, (len - x) / 0.25);
    const vib = 1 + 0.004 * Math.sin(6.2832 * 5.2 * x) * Math.min(1, x / 0.4); lp += 0.08 * (rnd() - lp);
    add(s + i, v * e * (Math.sin(6.2832 * f * vib * x) + 0.18 * Math.sin(6.2832 * 2 * f * vib * x) + 0.5 * lp), pan); } }
function shaker(t, v, pan) { const s = Math.round(t * SR); let hp = 0, prev = 0;
  for (let i = 0; i < 0.06 * SR; i++) { const n = rnd(); hp = 0.9 * (hp + n - prev); prev = n; add(s + i, v * hp * Math.exp(-i / SR * 60), pan); } }

const BPM = 100, b = 60 / BPM;
// F - Dm - Bb - C7 (MIDI)
const prog = [[41, [65, 69, 72]], [38, [62, 65, 69]], [34, [62, 65, 70]], [36, [64, 67, 70]]];
const mel = [[72, 2], [74, 1], [72, 1], [69, 4], [69, 2], [70, 1], [69, 1], [65, 4], [70, 2], [72, 1], [74, 1], [72, 4], [70, 2], [69, 1], [67, 1], [65, 4]];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const [root, ch] = prog[bar % 4];
  // betot: dung (1) .. dung (3) + pickup
  pluck(add, t, hz(root), 0.55, b * 1.6, 0.995, 0.35, -0.1);
  pluck(add, t + b * 2, hz(root + 7), 0.45, b * 1.4, 0.995, 0.35, -0.1);
  if (bar % 2) pluck(add, t + b * 3.5, hz(root + 5), 0.3, b * 0.6, 0.994, 0.35, -0.1);
  if (bar >= 1) {
    // cak: genjrengan di off-beat
    for (let k = 0; k < 4; k++) ch.forEach((m, j) => pluck(add, t + k * b + b / 2 + j * 0.012, hz(m), k % 2 ? 0.07 : 0.09, b * 0.45, 0.99, 0.8, 0.35));
    // cuk: petikan tinggi sinkop
    [0.25, 0.75, 1.75, 2.25, 2.75, 3.75].forEach((o, j) => pluck(add, t + o * b, hz(ch[j % 3] + 12), 0.05, b * 0.3, 0.985, 0.9, -0.4));
  }
  if (bar >= 2) for (let k = 0; k < 8; k++) shaker(t + k * b / 2 + 0.01, k % 2 ? 0.01 : 0.016, 0.2);
  if (bar >= 4 && bar % 8 < 4) { let o = 0; const ph = (bar % 4) * 4; for (const [m, d] of mel) { const st = o - ph; if (st >= 0 && st < 4) flute(t + st * b, m, 0.03, d * b * 0.95, 0.15); o += d; } }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.6) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }, a.length); return a; }
const metal = (w, at, f0, len, v) => { const P = [1, 2.32, 3.87, 5.12, 7.3]; const s = Math.round(at * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR; let o = 0; P.forEach((p, j) => o += Math.sin(6.2832 * f0 * p * x + j) * Math.exp(-x * (9 + j * 7)) / (j + 1)); w(s + i, v * o * Math.min(1, x / 0.001)); } };
const sfx = {
  clank: mono(0.6, (w) => { metal(w, 0, 420, 0.6, 1); for (let i = 0; i < 0.03 * SR; i++) w(i, 0.5 * rnd() * Math.exp(-i / SR * 120)); }),
  shutter: mono(0.9, (w) => { for (let k = 0; k < 26; k++) { const at = k * 0.03 + Math.abs(rnd()) * 0.01; metal(w, at, 900 + Math.abs(rnd()) * 500, 0.08, 0.35 * Math.sin(Math.PI * k / 26)); }
    let lp = 0; for (let i = 0; i < 0.9 * SR; i++) { lp += 0.2 * (rnd() - lp); w(i, 0.25 * lp * Math.sin(Math.PI * i / (0.9 * SR))); } }),
  truck: mono(2.4, (w) => { let ph = 0, lp = 0; for (let i = 0; i < 2.4 * SR; i++) { const x = i / SR; ph += (38 + 4 * Math.sin(x * 3)) / SR; lp += 0.05 * (rnd() - lp);
    const e = Math.min(1, x / 0.3) * Math.min(1, (2.4 - x) / 0.6); w(i, e * (0.6 * Math.sign(Math.sin(6.2832 * ph)) * 0.3 + 0.5 * Math.sin(6.2832 * ph * 2) + 1.2 * lp) * (0.75 + 0.25 * Math.sin(6.2832 * 19 * x))); } }),
  bump: mono(0.6, (w) => { let ph = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; ph += (50 + 90 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 9) * Math.sin(6.2832 * ph) + 0.25 * rnd() * Math.exp(-x * 50)); } metal(w, 0.02, 300, 0.4, 0.25); }),
  splash: mono(1.0, (w) => { let lp = 0, hp = 0, pr = 0; for (let i = 0; i < 1.0 * SR; i++) { const x = i / SR, n = rnd(); lp += 0.35 * (n - lp); hp = 0.8 * (hp + lp - pr); pr = lp;
    w(i, hp * Math.min(1, x / 0.01) * Math.exp(-x * 4.5) * (0.6 + 0.4 * Math.sin(6.2832 * 9 * x))); } }),
  pour: mono(1.2, (w) => { let lp = 0, bp = 0; for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR, n = rnd(); lp += 0.25 * (n - lp); bp = lp - bp * 0.2; const e = Math.min(1, x / 0.12) * Math.min(1, (1.2 - x) / 0.35); w(i, e * bp * (0.7 + 0.3 * Math.sin(6.2832 * 11 * x + Math.sin(x * 37)))); } }),
  cap: mono(0.5, (w) => { for (let i = 0; i < 0.01 * SR; i++) w(i, rnd() * (1 - i / (0.01 * SR))); metal(w, 0.004, 1600, 0.45, 0.6); }),
  bell: mono(1.6, (w) => { [0, 0.18].forEach((o) => metal(w, o, 2350, 1.4, 0.7)); }),
  tick: mono(0.12, (w) => { for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 90) * (Math.sin(6.2832 * 2600 * x) * 0.6 + rnd() * 0.4)); } }),
  stamp: mono(0.5, (w) => { let ph = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; ph += (70 + 120 * Math.exp(-x * 40)) / SR; w(i, Math.exp(-x * 14) * Math.sin(6.2832 * ph) + 0.4 * rnd() * Math.exp(-x * 70)); } }),
  swing: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, c = 0.03 + 0.3 * Math.sin(Math.PI * x / 0.5) ** 2; lp += c * (rnd() - lp); w(i, lp * Math.sin(Math.PI * x / 0.5) ** 2); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
