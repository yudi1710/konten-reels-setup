// Music "school morning": glockenspiel melody, ukulele-like plucks, brushed snare march, soft bass. 116 BPM, F major.
// SFX: school bell, bus horn, door hiss, pop, whoosh, ding, tick, paint swipe. (Series sting is copied from episode #1, do not regenerate.)
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 43), P = path.resolve(__dirname, '..');
let seed = 101; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), TAU = 2 * Math.PI;
function writeWav(file, L, R) { const n = L.length, st = !!R, ch = st ? 2 : 1, B = Buffer.alloc(44 + n * 2 * ch); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), st ? Math.abs(R[i]) : 0); const g = pk > 0 ? 0.89 / pk : 1;
  B.write('RIFF', 0); B.writeUInt32LE(36 + n * 2 * ch, 4); B.write('WAVEfmt ', 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(ch, 22); B.writeUInt32LE(SR, 24); B.writeUInt32LE(SR * 2 * ch, 28); B.writeUInt16LE(2 * ch, 32); B.writeUInt16LE(16, 34); B.write('data', 36); B.writeUInt32LE(n * 2 * ch, 40);
  for (let i = 0; i < n; i++) { B.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 2 * ch); if (st) B.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4); } fs.writeFileSync(file, B); }
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
function glock(t, m, v, pan = 0) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 1.0 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 4) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2.76 * f * x) * Math.exp(-x * 12)), pan); } }
function pluck(t, m, v, pan = 0) { const s = Math.round(t * SR), f = hz(m), Np = Math.round(SR / f); const buf = new Float32Array(Np).map(() => rnd()); let k = 0; for (let i = 0; i < 0.7 * SR; i++) { const a = buf[k % Np], b = buf[(k + 1) % Np]; buf[k % Np] = 0.5 * (a + b) * 0.985; k++; add(s + i, v * a, pan); } }
function bass(t, m, len, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.01) * Math.exp(-x * 3) * Math.min(1, (len - x) / 0.04); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * 2 * f * x)), 0); } }
function snare(t, v) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.6 * (hp + n - pr); pr = n; add(s + i, v * (hp * Math.exp(-x * 30) + 0.3 * Math.sin(TAU * 190 * x) * Math.exp(-x * 40)), 0.15); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (55 + 60 * Math.exp(-x * 30)) / SR; add(s + i, v * Math.exp(-x * 11) * Math.sin(TAU * ph), 0); } }
const b = 60 / 116; const prog = [[41, [65, 69, 72]], [46, [65, 70, 74]], [48, [64, 67, 72]], [41, [65, 69, 72]]];
const mel = [[77, 76, 77, 81], [82, 81, 77, 74], [76, 77, 79, 76], [77, 72, 69, 72]];
let bar = 0; for (let t = 1.0; t < TOTAL - 0.5; t += b * 4, bar++) { const [r, ch] = prog[bar % 4];
  for (let k = 0; k < 8; k++) pluck(t + k * b / 2, ch[k % 3] - 12 + (k % 4 === 3 ? 12 : 0), 0.05, k % 2 ? 0.3 : -0.3);
  bass(t, r - 12, b * 0.9, 0.14); bass(t + 2 * b, r - 5, b * 0.9, 0.11);
  if (bar >= 1) { for (let k = 0; k < 4; k++) { kick(t + k * b, k % 2 ? 0.05 : 0.08); snare(t + k * b + b / 2, 0.04); } }
  if (bar >= 2) mel[bar % 4].forEach((m, j) => glock(t + j * b, m, 0.05, 0.1)); }
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.2) * Math.min(1, (TOTAL - t) / 1.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true }); writeWav(path.join(P, 'assets/music.wav'), L, R);
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.4 * x) * Math.exp(-x * 9))); } };
const sfx = {
  bell: mono(1.4, (w) => { for (let k = 0; k < 10; k++) ping(w, k * 0.07, 1800 + (k % 2) * 60, 0.25, 6); }),
  horn: mono(0.9, (w) => { let lp = 0; for (let i = 0; i < 0.8 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.03) * Math.min(1, (0.8 - x) / 0.08); const o = Math.sign(Math.sin(TAU * 330 * x)) * 0.5 + Math.sign(Math.sin(TAU * 415 * x)) * 0.5; lp += 0.12 * (o - lp); w(i, 0.6 * e * lp); } }),
  door: mono(0.9, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 0.8 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.93 * (hp + n - pr); pr = n; w(i, 0.45 * hp * Math.min(1, x / 0.02) * Math.exp(-x * 4)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.5)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.5)); } }),
  ding: mono(1.2, (w) => { ping(w, 0, 1318, 0.7, 3.5); }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 100) * (Math.sin(TAU * 3000 * x) * 0.6 + rnd() * 0.4)); } }),
  swipe: mono(0.4, (w) => { let lp = 0; for (let i = 0; i < 0.4 * SR; i++) { const x = i / SR; lp += 0.3 * (rnd() - lp); w(i, 0.5 * (rnd() - lp) * Math.sin(Math.PI * x / 0.4)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
