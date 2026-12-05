// Music "road trip twang": tremolo electric guitar (Karplus-Strong + drive), brushed snare, soft kick, walking bass. 108 BPM, E major/blues.
// SFX: ticker (turn signal), clang (sheet metal), snip (shears), whoosh, ding, pop, beam (headlight sweep), thunk.
// node tools/sound15.js <seconds>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 46), P = path.resolve(__dirname, '..');
let seed = 1517; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
const b = 60 / 108;
// guitar: KS pluck, soft drive, tremolo at 1/8 notes
function gtr(t, m, v, len = 0.9, pan = 0.25) { const s = Math.round(t * SR), f = hz(m), Np = Math.round(SR / f); const buf = new Float32Array(Np).map(() => rnd() * 0.8); let k = 0, lp = 0;
  for (let i = 0; i < len * SR; i++) { const a = buf[k % Np], c = buf[(k + 1) % Np]; buf[k % Np] = 0.5 * (a + c) * 0.996; k++; lp += 0.35 * (a - lp);
    const x = i / SR, trem = 0.7 + 0.3 * Math.sin(TAU * (2 / b) * (t + x)), env = Math.min(1, x / 0.004) * Math.min(1, (len - x) / 0.06);
    add(s + i, v * Math.tanh(lp * 2.2) * trem * env, pan); } }
function bass(t, m, len, v) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.008) * Math.exp(-x * 3) * Math.min(1, (len - x) / 0.04); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2 * f * x)), 0); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.25 * SR; i++) { const x = i / SR; ph += (48 + 90 * Math.exp(-x * 35)) / SR; add(s + i, v * Math.exp(-x * 14) * Math.sin(TAU * ph), 0); } }
function brush(t, v, len = 0.18) { const s = Math.round(t * SR); let lp = 0; for (let i = 0; i < len * SR; i++) { const x = i / SR, n = rnd(); lp += 0.5 * (n - lp); add(s + i, v * (n - lp) * Math.exp(-x * (3 / len)), -0.2); } }
function organ(t, ms, len, v) { const s = Math.round(t * SR); ms.forEach((m, j) => { const f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.4) * Math.min(1, (len - x) / 0.4); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * 2 * f * x) + 0.2 * Math.sin(TAU * 3 * f * x)), j % 2 ? 0.4 : -0.4); } }); }
// 12-bar-ish loop in E: E E A E B A E E (one chord per bar)
const prog = [[40, [64, 68, 71]], [40, [64, 68, 71]], [45, [64, 69, 73]], [40, [64, 68, 71]], [47, [63, 66, 71]], [45, [64, 69, 73]], [40, [64, 68, 71]], [47, [63, 66, 71]]];
const riff = [0, 2, 1, 2, 0, 2, 1, 2];
let bar = 0;
for (let t = 0.9; t < TOTAL - 0.6; t += b * 4, bar++) {
  const [r, ch] = prog[bar % prog.length];
  organ(t, ch.map((m) => m - 12), b * 4 + 0.3, 0.012);
  for (let k = 0; k < 8; k++) if (k !== 3 && k !== 7) gtr(t + k * b / 2, ch[riff[k]] - 12 + (k === 6 ? 12 : 0), 0.09, 0.5, k % 2 ? 0.35 : 0.15);
  const walk = [r, r + 4, r + 7, r + 9];
  for (let k = 0; k < 4; k++) bass(t + k * b, walk[k], b * 0.9, 0.16);
  if (bar >= 1) for (let k = 0; k < 4; k++) { if (k % 2 === 0) kick(t + k * b, 0.22); else brush(t + k * b, 0.09); brush(t + k * b + b / 2, 0.035, 0.08); }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.6); L[i] *= fd; R[i] *= fd; }
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const ping = (w, at, f, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.002) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * f * 2.01 * x) * Math.exp(-x * 6))); } };
const click = (w, at, f, v) => { const s = Math.round(at * SR); for (let i = 0; i < 0.03 * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * 220) * (Math.sin(TAU * f * x) + 0.5 * rnd())); } };
const sfx = {
  ticker: mono(0.5, (w) => { click(w, 0, 2200, 0.8); click(w, 0.25, 1700, 0.7); }),
  clang: mono(1.2, (w) => { [212, 347, 513, 731, 1043].forEach((f, j) => ping(w, 0, f, 0.35 / (j + 1) ** 0.4, 3 + j)); let lp = 0; for (let i = 0; i < 0.04 * SR; i++) { lp += 0.4 * (rnd() - lp); w(i, 0.6 * lp * (1 - i / (0.04 * SR))); } }),
  snip: mono(0.25, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 0.09 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.8 * (hp + n - pr); pr = n; w(i, 0.7 * hp * Math.exp(-x * 40)); } click(w, 0.07, 3400, 0.6); }),
  whoosh: mono(0.5, (w) => { let lp = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.5)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.5)); } }),
  ding: mono(1.2, (w) => { ping(w, 0, 1318, 0.7, 3.5); ping(w, 0.08, 1976, 0.4, 4); }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  beam: mono(1.4, (w) => { let lp = 0, ph = 0; for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR, e = Math.sin(Math.PI * x / 1.4); lp += 0.03 * (rnd() - lp); ph += (90 + 60 * x) / SR; w(i, e * (1.5 * lp + 0.25 * Math.sin(TAU * ph))); } }),
  thunk: mono(0.5, (w) => { let ph = 0; for (let i = 0; i < 0.5 * SR; i++) { const x = i / SR; ph += (70 + 140 * Math.exp(-x * 25)) / SR; w(i, Math.exp(-x * 11) * Math.sin(TAU * ph)); } click(w, 0, 900, 0.4); }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
