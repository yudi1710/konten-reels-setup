// Music "Victorian parlour pizzicato": plucked violins + pizzicato double bass + a soft clarinet tune (odd harmonics),
// with a telegraph sounder as percussion that spells H-E-L-L-O in Morse every two bars. 4/4, 100 BPM, G major.
// SFX: ring (two-gong electric bell), click (plug / key), gong (single brass bell strike), horn (ship horn), rustle (paper), pop, whoosh.
// node tools/sound20.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 49), P = path.resolve(__dirname, '..');
let seed = 1877; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const Q = 60 / 100;
// pizzicato: Karplus-Strong with a bright attack and a quick body decay
function pizz(t, m, v, pan, dur = 0.5, damp = 0.496) {
  const f = hz(m), per = Math.max(2, Math.round(SR / f)), buf = new Float32Array(per);
  for (let i = 0; i < per; i++) buf[i] = rnd() * (i < per / 2 ? 1 : 0.6);
  const s = Math.round(t * SR); let k = 0;
  for (let i = 0; i < dur * SR; i++) { const a = buf[k], b = buf[(k + 1) % per]; buf[k] = damp * (a + b); add(s + i, v * a * Math.exp(-i / SR * 5) * Math.min(1, (dur - i / SR) / 0.04), pan); k = (k + 1) % per; }
}
function clarinet(t, m, len, v, pan = 0.15) {
  const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.05) * Math.min(1, (len - x) / 0.08), vib = 1 + 0.004 * Math.sin(TAU * 5 * x) * Math.min(1, x / 0.3);
    let y = 0; for (let h = 1; h <= 9; h += 2) y += Math.sin(TAU * f * h * vib * x) / (h * h * 0.6 + 0.4);
    add(s + i, v * e * y, pan); }
}
// telegraph sounder: a hard click on key-down, a softer one on key-up
function sounder(t, len, v) {
  const clk = (at, g, fr) => { const s = Math.round(at * SR); for (let i = 0; i < 0.03 * SR; i++) { const x = i / SR; add(s + i, g * Math.exp(-x * 260) * (Math.sin(TAU * fr * x) * 0.6 + rnd() * 0.5), -0.35); } };
  clk(t, v, 1900); clk(t + len, v * 0.55, 1300);
}
// G  Em  C  D  | G  Em  Am D7
const prog = [[43, [67, 71, 74]], [40, [67, 71, 76]], [36, [67, 72, 76]], [38, [66, 69, 74]], [43, [67, 71, 74]], [40, [67, 71, 76]], [45, [69, 72, 76]], [38, [66, 69, 72]]];
const mel = [
  [[74, 1], [71, 0.5], [74, 0.5], [79, 1.5], [0, 0.5]], [[76, 1], [74, 0.5], [71, 0.5], [67, 1.5], [0, 0.5]],
  [[72, 0.5], [74, 0.5], [76, 0.5], [79, 0.5], [76, 1], [72, 1]], [[74, 3], [0, 1]],
  [[74, 1], [71, 0.5], [74, 0.5], [79, 1], [83, 1]], [[81, 1], [79, 0.5], [76, 0.5], [71, 1.5], [0, 0.5]],
  [[72, 0.5], [76, 0.5], [81, 0.5], [79, 0.5], [78, 1], [74, 1]], [[79, 2.5], [0, 1.5]],
];
// HELLO in Morse, one unit = 1/16 note (29 units fit in two bars)
const morse = '.... . .-.. .-.. ---';
let bar = 0;
for (let t = 0.6; t < TOTAL - 1.2; t += Q * 4, bar++) {
  const [r, ch] = prog[bar % 8];
  for (let b = 0; b < 4; b++) {
    pizz(t + b * Q, b % 2 ? r + 7 : r, 0.42, -0.1, 0.55, 0.497);
    pizz(t + b * Q + Q * 0.5, ch[(b + 1) % 3], 0.16, 0.35, 0.3);
    pizz(t + b * Q + Q * 0.5 + 0.012, ch[(b + 2) % 3], 0.12, 0.45, 0.3);
  }
  if (bar >= 1) { let o = 0; for (const [m, d] of mel[bar % 8]) { if (m) clarinet(t + o * Q, m - 12, d * Q * 0.92, 0.07); o += d; } }
  if (bar % 2 === 0) { // two bars of Morse
    let o = 0, u = Q / 4;
    for (const c of morse) { if (c === ' ') { o += u * 2; continue; } const len = c === '.' ? u * 0.5 : u * 1.4; sounder(t + o * 1, len, 0.22); o += (c === '.' ? u : u * 2); }
  }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const bellPartials = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.5 * SR; i++) { const x = i / SR; w(s + i, v * Math.min(1, x / 0.001) * (Math.sin(TAU * f * x) * Math.exp(-x * dec) + 0.5 * Math.sin(TAU * f * 2.41 * x) * Math.exp(-x * dec * 1.6) + 0.3 * Math.sin(TAU * f * 3.9 * x) * Math.exp(-x * dec * 2.4))); } };
const sfx = {
  // electric bell: a striker hitting two gongs alternately at ~20 Hz, two bursts like an old telephone
  ring: mono(3.2, (w) => { for (const st of [0, 0.85]) for (let k = 0; k < 14; k++) bellPartials(w, st + k * 0.05, k % 2 ? 1180 : 1320, 0.22, 9); }),
  click: mono(0.08, (w) => { for (let i = 0; i < 0.08 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 160) * (Math.sin(TAU * 1600 * x) * 0.7 + rnd() * 0.6)); } }),
  gong: mono(1.5, (w) => bellPartials(w, 0, 880, 0.6, 3.2)),
  horn: mono(1.4, (w) => { for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.12) * Math.min(1, (1.4 - x) / 0.4); let y = 0; for (let h = 1; h <= 8; h++) y += Math.sin(TAU * 98 * h * x + h) / h; w(i, e * y * 0.5); } }),
  rustle: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += 0.5 * (rnd() - lp); const g = Math.abs(Math.sin(TAU * 11 * x)) ** 2; w(i, lp * g * Math.sin(Math.PI * x / 0.5) * 1.2); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 520 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.5) ** 2; lp += (0.03 + 0.3 * x) * (rnd() - lp); w(i, e * lp * 1.6); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.08 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
