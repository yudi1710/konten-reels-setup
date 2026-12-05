// Music "campaign brass band": cornet melody (additive brass with vibrato), tuba oom-pah, snare, bass drum, glockenspiel. 2/4 march, 112 BPM, Bb major.
// SFX: clack (type sort dropped in the stick), roller (ink roller), stamp, cheer, bell, pop, paper.
// node tools/sound17.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 71), P = path.resolve(__dirname, '..');
let seed = 1840; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const b = 60 / 112;
function brass(t, m, len, v, pan = 0) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, att = Math.min(1, x / 0.04), e = att * Math.min(1, (len - x) / 0.05) * (0.85 + 0.15 * Math.exp(-x * 6)), vib = 1 + 0.004 * Math.sin(TAU * 5.5 * x) * Math.min(1, x / 0.3), bright = 0.4 + 0.6 * att;
  let y = 0; for (let h = 1; h <= 6; h++) y += Math.sin(TAU * f * h * vib * x) * (h === 1 ? 1 : bright * 0.55 / h); add(s + i, v * e * y, pan); } }
function tuba(t, m, len, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.exp(-x * 2.5) * Math.min(1, (len - x) / 0.04); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x) + 0.12 * Math.sin(TAU * 3 * f * x)), 0); } }
function snare(t, v) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.16 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.85 * (hp + n - pr); pr = n; add(s + i, v * (hp * Math.exp(-x * 22) + 0.4 * Math.sin(TAU * 190 * x) * Math.exp(-x * 30)), 0.15); } }
function bd(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (55 + 60 * Math.exp(-x * 25)) / SR; add(s + i, v * Math.exp(-x * 9) * Math.sin(TAU * ph), 0); } }
function glock(t, m, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 1.0 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 5) * (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * f * 2.76 * x) * Math.exp(-x * 12)), 0.4); } }
// Bb F7 Bb Eb / Bb F7 Bb Bb ; melody 8 eighths per bar (2 beats = 4 eighths per bar → use 2 bars per chord row step)
const chords = [[46, [70, 74, 77]], [41, [69, 72, 75]], [46, [70, 74, 77]], [51, [70, 75, 79]], [46, [70, 74, 77]], [41, [69, 72, 77]], [46, [74, 77, 82]], [46, [70, 74, 77]]];
const tunes = [[0, 1, 2, 1], [2, 1, 0, 1], [0, 1, 2, 2], [2, 1, 0, 0]];
let bar = 0;
for (let t = 0.9; t < TOTAL - 0.8; t += b * 2, bar++) {
  const [r, ch] = chords[bar % 8];
  tuba(t, r - 12, b * 0.8, 0.2); tuba(t + b, r - 5, b * 0.8, 0.16);
  brass(t + b * 0.5, ch[0] - 12, b * 0.35, 0.03, -0.3); brass(t + b * 1.5, ch[1] - 12, b * 0.35, 0.03, -0.3);
  const tune = tunes[bar % 4];
  if (bar % 8 !== 7) tune.forEach((n, k) => brass(t + k * b / 2, ch[n], b * 0.45, k === 0 ? 0.05 : 0.04, 0.25)); else brass(t, ch[0], b * 1.8, 0.05, 0.25);
  bd(t, 0.22); snare(t + b, 0.12); snare(t + b * 1.5, 0.05); snare(t + b * 1.75, 0.05);
  if (bar % 2 === 0) glock(t, ch[2] + 12, 0.03);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.01 * x) * Math.exp(-x * 6))); } };
const sfx = {
  clack: mono(0.25, (w) => { [2300, 3100, 4700].forEach((f, j) => { for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR; w(i, (0.5 / (j + 1)) * Math.exp(-x * 90) * Math.sin(TAU * f * x)); } }); let lp = 0; for (let i = 0; i < 0.02 * SR; i++) { lp += 0.5 * (rnd() - lp); w(i, 0.5 * lp); } }),
  roller: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.6); lp += 0.08 * (rnd() - lp); w(i, e * (1.4 * lp + 0.2 * Math.sin(TAU * 70 * x) * (0.5 + 0.5 * Math.sin(TAU * 18 * x)))); } }),
  stamp: mono(0.5, (w) => { let ph = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; ph += (60 + 160 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 12) * Math.sin(TAU * ph) + (x < 0.02 ? 0.4 * rnd() * (1 - x / 0.02) : 0)); } }),
  cheer: mono(2.0, (w) => { let lp = 0, lp2 = 0; for (let i = 0; i < 2.0 * SR; i++) { const x = i / SR; lp += 0.08 * (rnd() - lp); lp2 += 0.35 * (lp - lp2); w(i, 2.4 * lp2 * Math.min(1, x / 0.15) * Math.min(1, (2 - x) / 0.9) * (0.75 + 0.25 * Math.sin(TAU * 4 * x))); } }),
  bell: mono(1.3, (w) => { ping(w, 0, 1568, 0.6, 3); ping(w, 0, 2349, 0.3, 4); }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  paper: mono(0.4, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.9 * (hp + n - pr); pr = n; w(i, 0.5 * hp * Math.sin(Math.PI * x / 0.4) * (Math.abs(rnd()) > 0.6 ? 1 : 0.3)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
