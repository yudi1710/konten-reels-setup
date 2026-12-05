// Music "Renaissance galliard": plucked lute (Karplus-Strong), recorder melody (sine + breath, gentle vibrato), tabor drum + small bells.
// 6/8 feel, 96 BPM (dotted quarter), D dorian.
// SFX: snip (scissors), strop (razor on leather), clink (brass basin), spiral (pole wipe), chime, pop, drip.
// node tools/sound18.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 57), P = path.resolve(__dirname, '..');
let seed = 1540; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
// eighth note at 96 dotted-quarter BPM: dotted quarter = 0.625 s, eighth = 0.2083 s
const E = 0.625 / 3;
function lute(t, m, v, pan = -0.2, dur = 1.6) {
  const f = hz(m), per = Math.max(2, Math.round(SR / f)), buf = new Float32Array(per);
  for (let i = 0; i < per; i++) buf[i] = rnd() * (0.6 + 0.4 * Math.sin(i * 0.7));
  const s = Math.round(t * SR); let k = 0;
  for (let i = 0; i < dur * SR; i++) { const a = buf[k], b = buf[(k + 1) % per]; buf[k] = 0.4985 * (a + b); const x = i / SR;
    add(s + i, v * a * Math.min(1, (dur - x) / 0.08), pan); k = (k + 1) % per; }
}
function recorder(t, m, len, v, pan = 0.25) {
  const s = Math.round(t * SR), f = hz(m); let lp = 0;
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.05) * Math.min(1, (len - x) / 0.06), vib = 1 + 0.005 * Math.sin(TAU * 5 * x) * Math.min(1, x / 0.35);
    lp += 0.05 * (rnd() - lp);
    add(s + i, v * e * (Math.sin(TAU * f * vib * x) + 0.18 * Math.sin(TAU * 2 * f * vib * x) + 0.07 * Math.sin(TAU * 3 * f * vib * x) + 0.5 * lp * Math.min(1, x / 0.03)), pan); }
}
function tabor(t, v, hi = false) {
  const s = Math.round(t * SR); let ph = 0, hp = 0, pr = 0;
  for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += ((hi ? 180 : 95) + 70 * Math.exp(-x * 30)) / SR; const n = rnd(); hp = 0.8 * (hp + n - pr); pr = n;
    add(s + i, v * (Math.exp(-x * (hi ? 16 : 9)) * Math.sin(TAU * ph) + 0.35 * hp * Math.exp(-x * 40)), -0.05); }
}
function jingle(t, v) { const s = Math.round(t * SR); for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 14) * (Math.sin(TAU * 5200 * x) * 0.5 + Math.sin(TAU * 6900 * x) * 0.4 + Math.sin(TAU * 8300 * x) * 0.3) * (0.7 + 0.3 * rnd()), 0.45); }
}
// D dorian progression, 2 dotted-quarter beats per bar (6 eighths): Dm C Dm Am | F C Dm(A) Dm
const bars = [[50, [62, 65, 69]], [48, [60, 64, 67]], [50, [62, 65, 69]], [45, [57, 60, 64]], [53, [65, 69, 72]], [48, [60, 64, 67]], [45, [61, 64, 69]], [50, [62, 65, 69]]];
// galliard rhythm in eighths: long-short-long pattern (hemiola every 4th bar)
const mel = [
  [[74, 2], [72, 1], [74, 2], [76, 1]], [[72, 3], [71, 1], [72, 2]], [[74, 2], [76, 1], [77, 2], [76, 1]], [[76, 2], [74, 2], [72, 2]],
  [[77, 2], [76, 1], [74, 2], [72, 1]], [[72, 2], [74, 1], [76, 3]], [[76, 2], [74, 1], [73, 2], [76, 1]], [[74, 6]],
];
let bar = 0;
for (let t = 0.8; t < TOTAL - 1; t += E * 6, bar++) {
  const [r, ch] = bars[bar % 8];
  lute(t, r - 12, 0.32, -0.25, 1.4); lute(t + E * 3, r - 5, 0.22, -0.25, 1.0);
  [0, 1, 2, 3, 4, 5].forEach((k) => { if (k !== 0 && k !== 3) lute(t + k * E + 0.006, ch[k % 3], 0.11, -0.35, 0.7); });
  tabor(t, 0.25); tabor(t + E * 2, 0.1, true); tabor(t + E * 3, 0.17); tabor(t + E * 5, 0.08, true);
  if (bar % 2 === 1) jingle(t + E * 3, 0.03);
  if (bar >= 2) { let o = 0; for (const [m, d] of mel[bar % 8]) { recorder(t + o * E, m, d * E * 0.92, 0.06); o += d; } }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * f * 2.76 * x) * Math.exp(-x * 5) + 0.25 * Math.sin(TAU * f * 5.4 * x) * Math.exp(-x * 9))); } };
const sfx = {
  snip: mono(0.3, (w) => { [0, 0.09].forEach((at) => { const s = Math.round(at * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.6 * (hp + n - pr); pr = n; w(s + i, Math.exp(-x * 70) * (0.8 * hp + 0.5 * Math.sin(TAU * 3800 * x))); } }); }),
  strop: mono(0.45, (w) => { let lp = 0; for (let i = 0; i < 0.45 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.45); lp += 0.25 * (rnd() - lp); w(i, e * e * lp * 1.6); } }),
  clink: mono(1.6, (w) => { ping(w, 0, 1180, 0.6, 2.6); ping(w, 0.004, 1745, 0.35, 3.4); ping(w, 0.002, 2630, 0.2, 5); }),
  spiral: mono(0.55, (w) => { let lp = 0; for (let i = 0; i < 0.55 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.55); lp += (0.04 + 0.25 * x) * (rnd() - lp); w(i, e * (1.3 * lp * (0.6 + 0.4 * Math.sin(TAU * 22 * x)))); } }),
  chime: mono(1.6, (w) => { ping(w, 0, 1175, 0.5, 2.2); ping(w, 0.12, 1568, 0.4, 2.4); }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 500 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  drip: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (700 + 900 * Math.min(1, x / 0.05)) / SR; w(i, Math.exp(-x * 22) * Math.sin(TAU * ph)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
