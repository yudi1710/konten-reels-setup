// Music "boulangerie waltz": musette accordion (two detuned reeds, bellows swell) over an oom-pah-pah waltz bass, light glockenspiel.
// Original tune, G major, 3/4 at 168 BPM. Different from #11's bossa nova.
// SFX: ding (oven timer bell), roll (rolling pin), puff (flour), stamp, pop, clank (scale), coin, whoosh, tick, thud (loaf lands).
// node tools/sound24.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 60), P = path.resolve(__dirname, '..');
let seed = 1266; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const Q = 60 / 168;
function reed(t, notes, len, v, pan = 0.15) { const s = Math.round(t * SR); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.03) * Math.min(1, (len - x) / 0.05) * (0.85 + 0.15 * Math.sin(Math.PI * x / len)); let y = 0; for (const m of notes) for (const d of [1, 1.006]) { const ph = (hz(m) * d * x) % 1; y += (ph * 2 - 1) * 0.5 + Math.sin(TAU * hz(m) * d * x) * 0.5; } add(s + i, v * e * y / notes.length * 0.5, pan); } }
function bass(t, m, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < Q * 0.9 * SR; i++) { const x = i / SR, e = Math.exp(-x * 5) * Math.min(1, x / 0.004); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2 * f * x)), -0.1); } }
function chord(t, notes, v) { const s = Math.round(t * SR); for (let i = 0; i < Q * 0.45 * SR; i++) { const x = i / SR, e = Math.exp(-x * 9) * Math.min(1, x / 0.004); let y = 0; for (const m of notes) y += Math.sin(TAU * hz(m) * x) + 0.3 * Math.sin(TAU * 2 * hz(m) * x); add(s + i, v * e * y / notes.length, 0.2); } }
function glock(t, m, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 4) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2.76 * f * x) * Math.exp(-x * 10)), -0.35); } }
const prog = [[43, [59, 62, 67]], [50, [57, 62, 66]], [50, [57, 60, 66]], [43, [59, 62, 67]], [48, [60, 64, 67]], [43, [59, 62, 67]], [50, [57, 60, 66]], [43, [59, 62, 67]]];
const mel = [[[74, 1], [76, 1], [78, 1]], [[79, 2], [76, 1]], [[74, 1], [72, 1], [69, 1]], [[71, 3]], [[72, 1], [76, 1], [79, 1]], [[78, 1.5], [76, 0.5], [74, 1]], [[72, 1], [69, 1], [66, 1]], [[67, 3]]];
let bar = 0;
for (let t = 0.3; t < TOTAL - 1.2; t += Q * 3, bar++) {
  const [r, ch] = prog[bar % 8];
  bass(t, r, 0.45); chord(t + Q, ch, 0.18); chord(t + 2 * Q, ch, 0.15);
  if (bar >= 1) { let o = 0; for (const [m, d] of mel[bar % 8]) { reed(t + o * Q, [m, m - 12], d * Q * 0.97, 0.22); o += d; } }
  if (bar % 4 === 3) glock(t + 2 * Q, mel[bar % 8][0][0] + 12, 0.08);
}
for (let i = 0; i < N; i++) { const x = i / SR, fd = Math.min(1, x / 0.3) * Math.min(1, (TOTAL - x) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  ding: mono(1.5, (w) => { for (const [f, v, d] of [[1760, 0.5, 2.5], [1760 * 2.7, 0.2, 4], [880, 0.15, 2]]) for (let i = 0; i < 1.5 * SR; i++) { const x = i / SR; w(i, v * Math.exp(-x * d) * Math.min(1, x / 0.002) * Math.sin(TAU * f * x)); } }),
  roll: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += 0.05 * (rnd() - lp); w(i, lp * 4 * Math.sin(Math.PI * x / 0.5) * (0.8 + 0.2 * Math.sin(TAU * 30 * x))); } }),
  puff: mono(0.4, (w) => { let lp = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; lp += 0.25 * (rnd() - lp); w(i, lp * Math.exp(-x * 9) * Math.min(1, x / 0.01) * 1.5); } }),
  stamp: mono(0.35, (w) => { let ph = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += (110 + 150 * Math.exp(-x * 28)) / SR; w(i, Math.exp(-x * 15) * Math.sin(TAU * ph) + 0.25 * rnd() * Math.exp(-x * 70)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 480 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  clank: mono(0.6, (w) => { for (const [f, v] of [[620, 0.5], [1490, 0.3], [2730, 0.2]]) for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; w(i, v * Math.exp(-x * 7) * Math.sin(TAU * f * x) + 0.1 * rnd() * Math.exp(-x * 80)); } }),
  coin: mono(0.8, (w) => { for (const at of [0, 0.09, 0.15]) { const s = Math.round(at * SR); for (const f of [3950, 5230]) for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; w(s + i, 0.25 * Math.exp(-x * 9) * Math.sin(TAU * f * x)); } } }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.5) ** 2; lp += (0.03 + 0.3 * x) * (rnd() - lp); w(i, e * lp * 1.6); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 120) * (Math.sin(TAU * 2600 * x) * 0.7 + rnd() * 0.4)); } }),
  thud: mono(0.25, (w) => { let ph = 0; for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR; ph += (90 + 80 * Math.exp(-x * 40)) / SR; w(i, Math.exp(-x * 22) * Math.sin(TAU * ph) + 0.2 * rnd() * Math.exp(-x * 90)); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.03 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
