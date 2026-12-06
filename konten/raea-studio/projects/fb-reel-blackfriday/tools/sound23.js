// Music "department store muzak 1962": bossa nova, Rhodes-style electric piano comping, plucked nylon guitar (Karplus-Strong),
// bass on 1 and the "and" of 2, rimshot clave, soft shaker 16ths. Original tune, C major, 132 BPM. Different from #10's organ.
// SFX: ching (cash register), shutter (roll-up door), gun (price gun), stamp, pop, horn (car horn), marker, whoosh, tick, flip.
// node tools/sound23.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 50), P = path.resolve(__dirname, '..');
let seed = 1961; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const Q = 60 / 132, E = Q / 2;
function rhodes(t, notes, len, v) { const s = Math.round(t * SR); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.exp(-x * 2.2) * Math.min(1, x / 0.004) * Math.min(1, (len - x) / 0.04), trem = 1 + 0.15 * Math.sin(TAU * 4.5 * x); let y = 0; for (const m of notes) { const f = hz(m); y += Math.sin(TAU * f * x + 0.8 * Math.sin(TAU * f * x) * Math.exp(-x * 6)) + 0.2 * Math.sin(TAU * 7 * f * x) * Math.exp(-x * 30); } add(s + i, v * e * trem * y / notes.length, 0.25 * Math.sin(TAU * 0.5 * x)); } }
function pluck(t, m, v, pan = -0.3) { const f = hz(m), n = Math.round(SR / f), buf = new Float32Array(n); for (let k = 0; k < n; k++) buf[k] = rnd() * 0.5; const s = Math.round(t * SR); let idx = 0; for (let i = 0; i < 1.2 * SR; i++) { const a = buf[idx], b = buf[(idx + 1) % n]; buf[idx] = 0.497 * (a + b); add(s + i, v * a * Math.min(1, (1.2 * SR - i) / 2000), pan); idx = (idx + 1) % n; } }
function bass(t, m, v, len) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.exp(-x * 3) * Math.min(1, x / 0.005) * Math.min(1, (len - x) / 0.03); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2 * f * x)), 0); } }
function rim(t, v) { const s = Math.round(t * SR); for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 90) * (Math.sin(TAU * 1700 * x) + 0.6 * rnd()), 0.3); } }
function shaker(t, v) { const s = Math.round(t * SR); let lp = 0; for (let i = 0; i < 0.05 * SR; i++) { const x = i / SR; lp += 0.7 * (rnd() - lp); add(s + i, v * (rnd() - lp) * Math.sin(Math.PI * x / 0.05), -0.4); } }
const prog = [[[48, 52, 55, 59], 36], [[45, 48, 52, 55], 45], [[50, 53, 57, 60], 38], [[43, 47, 50, 53], 43]];
const mel = [[[76, 1.5], [74, 0.5], [72, 1], [69, 1]], [[72, 1.5], [71, 0.5], [69, 2]], [[74, 1], [77, 1], [76, 1], [74, 1]], [[71, 1], [74, 1], [79, 2]]];
const clave = [0, 1.5, 3, 4.5, 6, 7.5]; // over 2 bars (8 beats) -> use first bar positions + second
let bar = 0;
for (let t = 0.4; t < TOTAL - 1.2; t += Q * 4, bar++) {
  const [ch, root] = prog[bar % 4];
  bass(t, root, 0.5, Q * 1.4); bass(t + Q * 1.5, root + 7, 0.4, Q * 0.9); bass(t + Q * 2, root + 7, 0.45, Q * 1.4); bass(t + Q * 3.5, root, 0.35, Q * 0.5);
  for (const b of [0.5, 1.5, 2.5, 3]) rhodes(t + b * Q, ch.map((m) => m + 12), Q * 0.8, 0.13);
  for (const c of clave) if (c >= (bar % 2) * 4 && c < (bar % 2) * 4 + 4) rim(t + (c - (bar % 2) * 4) * Q, 0.12);
  for (let k = 0; k < 8; k++) shaker(t + k * E, k % 2 ? 0.03 : 0.05);
  if (bar >= 1) { let o = 0; for (const [m, d] of mel[bar % 4]) { pluck(t + o * Q, m, 0.35); o += d; } }
}
for (let i = 0; i < N; i++) { const x = i / SR, fd = Math.min(1, x / 0.3) * Math.min(1, (TOTAL - x) / 1.8); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  ching: mono(1.5, (w) => { let lp = 0; for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; lp += 0.3 * (rnd() - lp); w(i, lp * Math.exp(-x * 25) * 1.2); } for (const [f, v] of [[2093, 0.5], [2637, 0.4], [3136, 0.3], [4186, 0.2]]) { const s = Math.round(0.08 * SR); for (let i = 0; i < 1.3 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * 3) * Math.sin(TAU * f * x) * (1 + 0.3 * Math.sin(TAU * 7 * x))); } } }),
  shutter: mono(0.45, (w) => { for (let k = 0; k < 14; k++) { const s = Math.round(k * 0.03 * SR); for (let i = 0; i < 0.03 * SR; i++) { const x = i / SR; w(s + i, 0.5 * Math.exp(-x * 120) * (rnd() * 0.7 + Math.sin(TAU * (900 + 40 * k) * x) * 0.5)); } } }),
  gun: mono(0.18, (w) => { for (const at of [0, 0.05]) { const s = Math.round(at * SR); for (let i = 0; i < 0.05 * SR; i++) { const x = i / SR; w(s + i, Math.exp(-x * 150) * (rnd() * 0.8 + Math.sin(TAU * 2200 * x) * 0.5)); } } }),
  stamp: mono(0.35, (w) => { let ph = 0; for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += (110 + 150 * Math.exp(-x * 28)) / SR; w(i, Math.exp(-x * 15) * Math.sin(TAU * ph) + 0.25 * rnd() * Math.exp(-x * 70)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 480 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  horn: mono(0.8, (w) => { for (let i = 0; i < 0.75 * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.min(1, (0.75 - x) / 0.05); let y = 0; for (const f of [415, 523]) for (let h = 1; h < 6; h++) y += Math.sin(TAU * f * h * x) / h; w(i, 0.25 * e * Math.tanh(y)); } }),
  marker: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += 0.35 * (rnd() - lp); const sq = Math.sin(TAU * (1800 + 300 * Math.sin(TAU * 3 * x)) * x) * 0.3; w(i, (lp * 0.8 + sq * 0.4) * Math.sin(Math.PI * x / 0.5)); } }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 0.5) ** 2; lp += (0.03 + 0.3 * x) * (rnd() - lp); w(i, e * lp * 1.6); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 120) * (Math.sin(TAU * 2600 * x) * 0.7 + rnd() * 0.4)); } }),
  flip: mono(0.1, (w) => { let lp = 0; for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; lp += 0.5 * (rnd() - lp); w(i, lp * Math.exp(-x * 50)); } }),
};
for (const a of Object.values(sfx)) { const n = Math.round(0.03 * SR); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; }
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
