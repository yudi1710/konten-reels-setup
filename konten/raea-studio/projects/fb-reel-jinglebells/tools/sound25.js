// Music "sleigh trot": plucked strings + celesta over a trotting bass, sleigh bells on every beat. Original tune, D major, 4/4, 112 BPM.
// The bells drop out where the narrator says a sleigh is silent, the space scene is a soft pad with radio beeps, and a harmonica quotes
// two bars of the (public domain) Jingle Bells refrain on "played". Cue times come from timeline.gen.ts.
const fs = require('fs'), path = require('path');
const P = path.resolve(__dirname, '..'), SR = 48000, TAU = 2 * Math.PI;
const tl = fs.readFileSync(path.join(P, 'compositions/timeline.gen.ts'), 'utf8');
const SEGS = JSON.parse(tl.match(/SEGS = ([\s\S]*) as const/)[1]), TOTAL = +tl.match(/TOTAL = (\d+)/)[1] / 30;
const T = (id, word) => { const s = SEGS.find((x) => x.id === id); return (word ? s.words.find((w) => w.text.toLowerCase().startsWith(word)).from : s.from) / 30; };
let seed = 1857; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const quiet = [T('s06', 'silent') - 1.5, T('s07')], space = [T('s09') + 0.1, T('s11')], harp = T('s10', 'played') - 0.1;
const env = (t) => { const ramp = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))); let g = 1; g *= 1 - 0.85 * ramp(quiet[0], quiet[0] + 0.5) * (1 - ramp(quiet[1], quiet[1] + 0.2)); return g * (1 - ramp(space[0] - 0.3, space[0] + 0.3) * (1 - ramp(space[1] - 0.2, space[1] + 0.2))); };
const Q = 60 / 112;
function pluck(t, m, v, pan) { const s = Math.round(t * SR), f = hz(m), g = env(t); if (g < 0.02) return; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; let y = 0; for (let h = 1; h < 6; h++) y += Math.sin(TAU * f * h * x) * Math.exp(-x * (4 + h * 3)) / h; add(s + i, v * g * y * Math.min(1, x / 0.003) * Math.min(1, (0.7 - x) / 0.05), pan); } }
function celesta(t, m, v) { const s = Math.round(t * SR), f = hz(m), g = env(t); if (g < 0.02) return; for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; add(s + i, v * g * Math.exp(-x * 3) * Math.min(1, x / 0.002) * Math.min(1, (1.4 - x) / 0.1) * (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * 4 * f * x) * Math.exp(-x * 8)), 0.25); } }
function bells(write, t, v) { const s = Math.round(t * SR); for (let k = 0; k < 7; k++) { const a = s + Math.round((k * 0.009 + 0.004 * Math.abs(rnd())) * SR), f = 4300 + k * 530 + 120 * rnd(); for (let i = 0; i < 0.14 * SR; i++) { const x = i / SR; write(a + i, v * Math.exp(-x * 32) * (Math.sin(TAU * f * x) + 0.5 * Math.sin(TAU * f * 1.51 * x)) * Math.min(1, x / 0.001)); } } }
const prog = [[38, [62, 66, 69]], [43, [62, 67, 71]], [45, [61, 64, 69]], [38, [62, 66, 69]], [47, [62, 66, 71]], [43, [62, 67, 71]], [45, [61, 67, 69]], [38, [62, 66, 69]]];
const mel = [[[78, 1], [81, 0.5], [78, 0.5], [74, 1], [76, 1]], [[79, 1.5], [78, 0.5], [76, 1], [71, 1]], [[73, 0.5], [76, 0.5], [81, 1], [79, 1], [76, 1]], [[78, 2], [74, 2]], [[83, 1], [81, 0.5], [78, 0.5], [74, 1], [78, 1]], [[79, 1], [83, 1], [81, 0.5], [79, 0.5], [76, 1]], [[76, 0.5], [73, 0.5], [76, 1], [79, 1], [73, 1]], [[74, 3], [0, 1]]];
let bar = 0;
for (let t = 0.25; t < TOTAL - 1; t += Q * 4, bar++) {
  const [r, ch] = prog[bar % 8];
  for (let b = 0; b < 4; b++) { pluck(t + b * Q, b % 2 ? r + 7 : r, 0.4, -0.1); pluck(t + (b + 0.5) * Q, ch[b % 3], 0.16, 0.3); pluck(t + (b + 0.5) * Q, ch[(b + 1) % 3], 0.12, -0.3); const tt = t + b * Q, g = env(tt); if (g > 0.5) { bells((i, v) => add(i, v, 0.2), tt, 0.035); bells((i, v) => add(i, v, -0.2), tt + Q / 2, 0.018); } }
  let o = 0; for (const [m, d] of mel[bar % 8]) { if (m) celesta(t + o * Q, m, 0.2); o += d; }
}
for (let i = Math.round((space[0] - 0.2) * SR); i < (space[1] + 0.3) * SR; i++) { const t = i / SR, e = Math.min(1, (t - space[0] + 0.2) / 0.8) * Math.min(1, (space[1] + 0.3 - t) / 0.6); let y = 0; for (const [m, d] of [[38, 1], [50, 1.002], [57, 0.998], [62, 1.003]]) y += Math.sin(TAU * hz(m) * d * t + 0.5 * Math.sin(TAU * 0.2 * t)); add(i, 0.09 * e * y, 0.15 * Math.sin(t)); }
{ // harmonica: two bars of the refrain
  const q = 0.23, tune = [[78, 1], [78, 1], [78, 2], [78, 1], [78, 1], [78, 2], [78, 1], [81, 1], [74, 1.5], [76, 0.5], [78, 2]]; let o = 0;
  for (const [m, d] of tune) { const t = harp + o * q, len = d * q * 0.92, s = Math.round(t * SR), f = hz(m); o += d; if (t + len > space[1] + 0.6) break; for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.min(1, (len - x) / 0.03) * (1 + 0.15 * Math.sin(TAU * 6 * x)); let y = 0; for (let h = 1; h < 8; h++) y += Math.sin(TAU * f * h * x * (h % 2 ? 1 : 1.002)) / (h * 0.9); add(s + i, 0.2 * e * y, 0.1); } if (d >= 1) bells((i, v) => add(i, v, -0.2), t, 0.04); }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.2) * Math.min(1, (TOTAL - t) / 1.5); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);
const mono = (len, fn) => { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; };
const sfx = {
  jingle: mono(0.9, (w) => { for (let k = 0; k < 6; k++) bells(w, k * 0.11, 0.4 * (1 - k / 8)); }),
  snow: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += (0.06 + 0.16 * x) * (rnd() - lp); w(i, lp * Math.sin(Math.PI * x / 0.6) ** 2 * 2); } }),
  soft: mono(0.3, (w) => { for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 16) * Math.min(1, x / 0.004) * (Math.sin(TAU * 587 * x) + 0.4 * Math.sin(TAU * 880 * x))); } }),
  off: mono(0.2, (w) => { let ph = 0; for (let i = 0; i < 0.2 * SR; i++) { const x = i / SR; ph += (520 - 900 * x) / SR; w(i, Math.exp(-x * 24) * Math.sin(TAU * ph)); } }),
  page: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += 0.35 * (rnd() - lp); w(i, lp * Math.sin(Math.PI * x / 0.5) ** 1.5 * (0.6 + 0.4 * Math.sin(TAU * 15 * x))); } }),
  beep: mono(0.3, (w) => { for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR; w(i, Math.sin(TAU * 2525 * x) * Math.min(1, x / 0.005) * Math.min(1, (0.25 - x) / 0.01)); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 110) * (Math.sin(TAU * 2200 * x) + 0.3 * rnd())); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.04 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', TOTAL, Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
