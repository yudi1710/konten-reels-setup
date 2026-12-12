// Music "fireside lo-fi": soft felt piano chords, warm sub bass, brushed lo-fi beat with vinyl crackle, a glockenspiel line on top.
// Original tune, F major, 4/4, 84 BPM. Different from #13's sleigh trot. The beat drops out on "Almost fifty years".
// SFX: whoosh (soft light-leak pass), click (light switch), ping (bulb on), pop, tick, save (bookmark tap), crackle (candle).
const fs = require('fs'), path = require('path');
const P = path.resolve(__dirname, '..'), SR = 48000, TAU = 2 * Math.PI;
const tl = fs.readFileSync(path.join(P, 'compositions/timeline.gen.ts'), 'utf8');
const SEGS = JSON.parse(tl.match(/SEGS = ([\s\S]*) as const/)[1]), TOTAL = +tl.match(/TOTAL = (\d+)/)[1] / 30;
const T = (id) => SEGS.find((x) => x.id === id).from / 30;
let seed = 1882; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function writeWav(file, L, R) {
  const n = L.length, ch = R ? 2 : 1, B = Buffer.alloc(44 + n * 2 * ch); let pk = 0;
  for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), R ? Math.abs(R[i]) : 0);
  const g = pk > 0 ? 0.89 / pk : 1;
  B.write('RIFF', 0); B.writeUInt32LE(36 + n * 2 * ch, 4); B.write('WAVEfmt ', 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(ch, 22);
  B.writeUInt32LE(SR, 24); B.writeUInt32LE(SR * 2 * ch, 28); B.writeUInt16LE(2 * ch, 32); B.writeUInt16LE(16, 34); B.write('data', 36); B.writeUInt32LE(n * 2 * ch, 40);
  for (let i = 0; i < n; i++) { B.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 2 * ch); if (R) B.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); }
  fs.writeFileSync(file, B);
}
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const drop = [T('s11') - 0.1, T('s12') - 0.05];
const beatOn = (t) => !(t > drop[0] && t < drop[1]);
const Q = 60 / 84;
function piano(t, notes, len, v) { const s = Math.round(t * SR); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.exp(-x * 1.4) * Math.min(1, x / 0.006) * Math.min(1, (len - x) / 0.15); let y = 0; for (const m of notes) { const f = hz(m); y += Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x) * Math.exp(-x * 3) + 0.1 * Math.sin(TAU * 3 * f * x) * Math.exp(-x * 6); } add(s + i, v * e * y / notes.length * (1 - 0.25 * Math.min(1, x * 3)), 0.12); } }
function sub(t, m, len, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.min(1, (len - x) / 0.1) * Math.exp(-x * 0.8); add(s + i, v * e * Math.sin(TAU * f * x), 0); } }
function kick(t, v) { if (!beatOn(t)) return; const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (48 + 90 * Math.exp(-x * 35)) / SR; add(s + i, v * Math.exp(-x * 9) * Math.sin(TAU * ph), 0); } }
function snare(t, v) { if (!beatOn(t)) return; const s = Math.round(t * SR); let lp = 0; for (let i = 0; i < 0.22 * SR; i++) { const x = i / SR; lp += 0.5 * (rnd() - lp); add(s + i, v * Math.exp(-x * 18) * (lp * 0.9 + 0.2 * Math.sin(TAU * 190 * x)), 0.1); } }
function hat(t, v) { if (!beatOn(t)) return; const s = Math.round(t * SR); let lp = 0; for (let i = 0; i < 0.05 * SR; i++) { const x = i / SR; lp += 0.8 * (rnd() - lp); add(s + i, v * Math.exp(-x * 70) * (rnd() - lp), -0.3); } }
function glock(t, m, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 1.3 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 3.6) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2.76 * f * x) * Math.exp(-x * 12)), -0.25); } }
const prog = [[41, [57, 60, 64, 65]], [38, [57, 60, 62, 65]], [46, [58, 62, 65, 69]], [48, [58, 60, 64, 67]]];
const mel = [[[81, 1.5], [79, 0.5], [77, 1], [0, 1]], [[76, 1], [77, 1], [74, 2]], [[74, 1.5], [77, 0.5], [81, 1], [82, 1]], [[79, 3], [0, 1]]];
let bar = 0;
for (let t = 0.2; t < TOTAL - 0.8; t += Q * 4, bar++) {
  const [r, ch] = prog[bar % 4];
  piano(t, ch, Q * 2.2, 0.3); piano(t + Q * 2.5, ch, Q * 1.4, 0.2); sub(t, r, Q * 3.8, 0.42);
  for (let b = 0; b < 4; b++) { if (b === 0 || b === 2.5) kick(t + b * Q, 0.5); if (b % 2) snare(t + b * Q, 0.22); hat(t + b * Q + Q / 2, 0.07); }
  kick(t + 2.5 * Q, 0.35);
  if (bar >= 1) { let o = 0; for (const [m, d] of mel[bar % 4]) { if (m) glock(t + o * Q, m, 0.12); o += d; } }
}
for (let i = 0; i < N; i++) { if (rnd() > 0.9993) { const a = 0.06 * Math.abs(rnd()); for (let k = 0; k < 40; k++) add(i + k, a * rnd() * Math.exp(-k / 6), rnd() * 0.5); } L[i] += 0.004 * rnd(); R[i] += 0.004 * rnd(); }
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.15) * Math.min(1, (TOTAL - t) / 1.4); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);
const mono = (len, fn) => { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; };
const sfx = {
  whoosh: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += (0.02 + 0.2 * x) * (rnd() - lp); w(i, lp * Math.sin(Math.PI * x / 0.6) ** 2 * 2.2); } }),
  click: mono(0.12, (w) => { for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 90) * (0.7 * rnd() + Math.sin(TAU * 1400 * x)) + (x > 0.035 ? 0.5 * Math.exp(-(x - 0.035) * 120) * rnd() : 0)); } }),
  ping: mono(1.2, (w) => { for (const [f, v] of [[1318, 0.5], [1976, 0.3], [2637, 0.15]]) for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; w(i, v * Math.exp(-x * 4) * Math.min(1, x / 0.002) * Math.sin(TAU * f * x)); } }),
  pop: mono(0.25, (w) => { let ph = 0; for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR; ph += (340 + 420 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 20) * Math.sin(TAU * ph)); } }),
  tick: mono(0.08, (w) => { for (let i = 0; i < 0.08 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 130) * (Math.sin(TAU * 2600 * x) + 0.3 * rnd())); } }),
  save: mono(0.5, (w) => { for (const [at, f] of [[0, 880], [0.07, 1320]]) { const s = Math.round(at * SR); for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; w(s + i, 0.5 * Math.exp(-x * 9) * Math.sin(TAU * f * x)); } } }),
  crackle: mono(0.8, (w) => { for (let i = 0; i < 0.8 * SR; i++) if (rnd() > 0.996) { const a = 0.6 * Math.abs(rnd()); for (let k = 0; k < 120; k++) w(i + k, a * rnd() * Math.exp(-k / 25)); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.03 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', TOTAL, Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
