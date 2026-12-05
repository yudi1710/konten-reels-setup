// Music "Viennese Schrammel polka": accordion chords (detuned reeds + bellows tremolo), violin melody (bowed additive + vibrato),
// contra-guitar oom-pah (Karplus-Strong). 2/4, 116 BPM, F major / D minor flavour.
// SFX: scribble (pencil on paper), sharpen (crank sharpener), brush (paint stroke), plop (gold dip), tick, pop, chime.
// node tools/sound19.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 57), P = path.resolve(__dirname, '..');
let seed = 1890; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const Q = 60 / 116; // quarter
function guitar(t, m, v, pan = -0.3, dur = 0.6) {
  const f = hz(m), per = Math.max(2, Math.round(SR / f)), buf = new Float32Array(per);
  for (let i = 0; i < per; i++) buf[i] = rnd();
  const s = Math.round(t * SR); let k = 0;
  for (let i = 0; i < dur * SR; i++) { const a = buf[k], b = buf[(k + 1) % per]; buf[k] = 0.497 * (a + b); add(s + i, v * a * Math.min(1, (dur - i / SR) / 0.05), pan); k = (k + 1) % per; }
}
function accordion(t, notes, len, v, pan = 0.2) {
  const s = Math.round(t * SR);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.03) * Math.min(1, (len - x) / 0.05) * (1 + 0.12 * Math.sin(TAU * 6 * x));
    let y = 0; for (const m of notes) { const f = hz(m); for (const dt of [-1.6, 1.6]) { const ph = (f + dt) * x; y += ((ph % 1) < 0.5 ? 1 : -1) * 0.35 + Math.sin(TAU * ph) * 0.4; } }
    add(s + i, v * e * y * 0.25, pan); }
}
function violin(t, m, len, v, pan = -0.1) {
  const s = Math.round(t * SR), f = hz(m); let lp = 0;
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.06) * Math.min(1, (len - x) / 0.07), vib = 1 + 0.006 * Math.sin(TAU * 5.5 * x) * Math.min(1, x / 0.25);
    let y = 0; for (let h = 1; h <= 7; h++) y += Math.sin(TAU * f * h * vib * x) / (h * 1.25);
    lp += 0.04 * (rnd() - lp); add(s + i, v * e * (y + 0.25 * lp), pan); }
}
// 8-bar loop, 2 beats per bar: F C7 F Bb | F C7 F(C7) F
const bars = [[41, [65, 69, 72]], [36, [64, 67, 70]], [41, [65, 69, 72]], [46, [65, 70, 74]], [41, [65, 69, 72]], [36, [64, 67, 70]], [36, [64, 67, 70]], [41, [65, 69, 72]]];
const mel = [ // [midi, quarters]
  [[72, 0.5], [74, 0.5], [76, 0.5], [77, 0.5]], [[79, 1], [76, 0.5], [72, 0.5]], [[77, 0.5], [76, 0.5], [74, 0.5], [72, 0.5]], [[74, 1.5], [70, 0.5]],
  [[69, 0.5], [72, 0.5], [77, 0.5], [76, 0.5]], [[76, 0.5], [74, 0.5], [72, 0.5], [70, 0.5]], [[67, 0.5], [70, 0.5], [76, 0.5], [74, 0.5]], [[77, 1.5], [0, 0.5]],
];
let bar = 0;
for (let t = 0.7; t < TOTAL - 1; t += Q * 2, bar++) {
  const [r, ch] = bars[bar % 8];
  guitar(t, r - 12, 0.34, -0.3, 0.45); guitar(t + Q, r - 5 - 12, 0.28, -0.3, 0.45);
  accordion(t + Q * 0.5, ch, Q * 0.38, 0.09); accordion(t + Q * 1.5, ch, Q * 0.38, 0.09);
  if (bar >= 2) { let o = 0; for (const [m, d] of mel[bar % 8]) { if (m) violin(t + o * Q, m, d * Q * 0.9, 0.05); o += d; } }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * f * 2.76 * x) * Math.exp(-x * 5))); } };
const sfx = {
  scribble: mono(0.5, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.85 * (hp + n - pr); pr = n;
    const strokes = Math.max(0, Math.sin(TAU * 7 * x)) ** 0.6; w(i, hp * strokes * Math.sin(Math.PI * x / 0.5) * 1.2); } }),
  sharpen: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += 0.3 * (rnd() - lp); const g = 0.5 + 0.5 * Math.sin(TAU * 38 * x); w(i, lp * g * Math.sin(Math.PI * x / 0.6) * 1.4); } }),
  brush: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.5); lp += (0.05 + 0.2 * x) * (rnd() - lp); w(i, e * e * lp * 1.8); } }),
  plop: mono(0.4, (w) => { let ph = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; ph += (220 + 600 * Math.min(1, x / 0.06)) / SR; w(i, Math.exp(-x * 14) * Math.sin(TAU * ph)); } }),
  tick: mono(0.12, (w) => { for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 90) * (Math.sin(TAU * 2400 * x) + 0.5 * rnd())); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 500 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  chime: mono(1.6, (w) => { ping(w, 0, 1397, 0.5, 2.2); ping(w, 0.12, 1760, 0.4, 2.4); }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
