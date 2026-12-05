// Music "1940s Christmas swing": walking upright bass, brushed snare (swung), vibraphone comping with tremolo, sleigh bells on 2 and 4.
// Original tune, F major, 4/4 swing at 124 BPM.
// SFX: jingle (sleigh bell shake), seal (wax stamp thud), tear (paper rip), tick (clock), pop, chime, whoosh.
// node tools/sound21.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 50), P = path.resolve(__dirname, '..');
let seed = 1902; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const Q = 60 / 124, SW = Q * 0.62; // swung eighth: long-short
function bass(t, m, v) { // plucked upright: sine + 2nd harmonic, fast thump then decay
  const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < Q * 0.95 * SR; i++) { const x = i / SR, e = Math.exp(-x * 4) * Math.min(1, x / 0.004);
    add(s + i, v * e * (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x) + 0.1 * Math.sin(TAU * 3 * f * x) * Math.exp(-x * 20)), -0.15); }
}
function vibes(t, notes, len, v, pan = 0.3) { // vibraphone: bar partials (1, 4) with motor tremolo
  const s = Math.round(t * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.exp(-x * 1.6) * Math.min(1, x / 0.003) * Math.min(1, (len - x) / 0.05), trem = 1 + 0.25 * Math.sin(TAU * 5.5 * x);
    let y = 0; for (const m of notes) { const f = hz(m); y += Math.sin(TAU * f * x) + 0.18 * Math.sin(TAU * 4 * f * x) * Math.exp(-x * 9); }
    add(s + i, v * e * trem * y / notes.length, pan); }
}
function brush(t, v, len = 0.12) { let lp = 0; const s = Math.round(t * SR); for (let i = 0; i < len * SR; i++) { const x = i / SR; lp += 0.6 * (rnd() - lp); add(s + i, v * (rnd() - lp) * Math.exp(-x * 30), 0.1); } }
function bells(t, v) { // sleigh bells: cluster of short high metallic partials
  const s = Math.round(t * SR);
  for (let k = 0; k < 6; k++) { const at = s + Math.round(k * 0.012 * SR), f = 5200 + k * 610;
    for (let i = 0; i < 0.09 * SR; i++) { const x = i / SR; add(at + i, v * Math.exp(-x * 55) * (Math.sin(TAU * f * x) + 0.6 * Math.sin(TAU * f * 1.47 * x)) * (0.6 + 0.4 * rnd()), 0.4); } }
}
// F  Dm  Gm7 C7 | F  D7  Gm7 C7
const prog = [[41, [57, 60, 64, 69]], [38, [57, 60, 65, 69]], [43, [58, 62, 65, 70]], [36, [58, 60, 64, 67]],
  [41, [57, 60, 64, 69]], [38, [57, 60, 63, 66]], [43, [58, 62, 65, 70]], [36, [58, 60, 64, 67]]];
const walk = (r) => [r, r + 4, r + 7, r + 9];
const mel = [
  [[72, 1], [69, 0.5], [72, 0.5], [77, 1.5], [0, 0.5]], [[76, 1], [74, 0.5], [72, 0.5], [69, 2]],
  [[70, 0.5], [72, 0.5], [74, 0.5], [77, 0.5], [76, 1], [74, 1]], [[72, 3], [0, 1]],
  [[72, 1], [69, 0.5], [72, 0.5], [79, 1], [77, 1]], [[78, 1], [76, 0.5], [74, 0.5], [72, 2]],
  [[70, 0.5], [74, 0.5], [77, 0.5], [76, 0.5], [74, 1], [70, 1]], [[77, 2.5], [0, 1.5]],
];
let bar = 0;
for (let t = 0.5; t < TOTAL - 1.2; t += Q * 4, bar++) {
  const [r, ch] = prog[bar % 8], wl = walk(r);
  for (let b = 0; b < 4; b++) {
    bass(t + b * Q, wl[b], 0.5);
    brush(t + b * Q, 0.08, 0.16); brush(t + b * Q + SW, 0.05);
    if (b % 2 === 1) bells(t + b * Q, 0.05);
  }
  vibes(t + SW, ch, Q * 1.4, 0.12); vibes(t + Q * 2 + SW, ch, Q * 1.4, 0.1);
  if (bar >= 1) { let o = 0; for (const [m, d] of mel[bar % 8]) { if (m) vibes(t + o * Q + (o % 1 ? SW - Q / 2 : 0), [m], d * Q * 1.1, 0.16, -0.1); o += d; } }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * f * 2.76 * x) * Math.exp(-x * 5))); } };
const sfx = {
  jingle: mono(0.9, (w) => { for (let k = 0; k < 9; k++) { const at = k * 0.07 + 0.02 * rnd(); for (let j = 0; j < 5; j++) { const f = 4800 + j * 700 + 200 * rnd(), s = Math.round((at + j * 0.008) * SR); for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; w(s + i, 0.25 * Math.exp(-x * 45) * Math.sin(TAU * f * x) * (1 - k / 11)); } } } }),
  seal: mono(0.35, (w) => { let ph = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += (140 + 160 * Math.exp(-x * 25)) / SR; w(i, Math.exp(-x * 14) * Math.sin(TAU * ph) + 0.3 * rnd() * Math.exp(-x * 60)); } }),
  tear: mono(0.45, (w) => { let lp = 0; for (let i = 0; i < 0.45 * SR; i++) { const x = i / SR; lp += 0.45 * (rnd() - lp); const crackle = Math.abs(Math.sin(TAU * 31 * x + 3 * Math.sin(TAU * 7 * x))) ** 3; w(i, lp * crackle * Math.sin(Math.PI * x / 0.45) * 1.6); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 120) * (Math.sin(TAU * 2600 * x) * 0.7 + rnd() * 0.4)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 520 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  chime: mono(1.6, (w) => { ping(w, 0, 1568, 0.5, 2.2); ping(w, 0.1, 2093, 0.4, 2.4); }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.5) ** 2; lp += (0.03 + 0.3 * x) * (rnd() - lp); w(i, e * lp * 1.6); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.08 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
