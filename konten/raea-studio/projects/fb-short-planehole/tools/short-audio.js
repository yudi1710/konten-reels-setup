// Musik + SFX untuk video pendek. node short-audio.js <proyek> <hud|doodle> <detik>
// hud: synth pulse arpeggio 112 BPM (nuansa kokpit). doodle: marimba + klap jari 120 BPM (ceria, buku catatan).
const fs = require('fs'), path = require('path');
const P = path.resolve(process.argv[2]), MODE = process.argv[3], TOTAL = +(process.argv[4] || 30);
const SR = 48000; let seed = 77; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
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
function kick(t, v) { const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (50 + 70 * Math.exp(-x * 35)) / SR; add(s + i, v * Math.exp(-x * 10) * Math.sin(TAU * ph), 0); } }
function hat(t, v, pan = 0.3) { const s = Math.round(t * SR); let hp = 0, pr = 0; for (let i = 0; i < 0.04 * SR; i++) { const n = rnd(); hp = 0.85 * (hp + n - pr); pr = n; add(s + i, v * hp * Math.exp(-i / SR * 90), pan); } }

if (MODE === 'hud') {
  const b = 60 / 112; const prog = [[45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [43, [59, 62, 67, 71]], [40, [56, 59, 64, 68]]];
  function saw(t, m, len, v, pan, cut) { const s = Math.round(t * SR), f = hz(m); let lp = 0; for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.005) * Math.exp(-x * 7); const o = 2 * ((f * x) % 1) - 1 + 0.6 * (2 * ((f * 1.005 * x) % 1) - 1); lp += cut * (o - lp); add(s + i, v * e * lp, pan); } }
  function pad(t, ms, len, v) { const s = Math.round(t * SR); ms.forEach((m, j) => { const f = hz(m); for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.8) * Math.min(1, (len - x) / 0.8); add(s + i, v * e * Math.sin(TAU * f * x + 0.3 * Math.sin(TAU * 0.3 * x)), (j % 2 ? 0.4 : -0.4)); } }); }
  let bar = 0; for (let t = 0; t < TOTAL - 0.5; t += b * 4, bar++) { const [r, ch] = prog[bar % 4]; pad(t, ch.map((m) => m - 12), b * 4 + 0.3, 0.02);
    for (let k = 0; k < 16; k++) saw(t + k * b / 4, ch[(k * 3) % 4] + (k % 8 > 5 ? 12 : 0), b / 4 * 0.9, 0.04, k % 2 ? 0.35 : -0.35, 0.12);
    for (let k = 0; k < 4; k++) { const s = Math.round((t + k * b) * SR), f = hz(r - 12); for (let i = 0; i < b * 0.9 * SR; i++) { const x = i / SR; add(s + i, 0.13 * Math.exp(-x * 4) * Math.sin(TAU * f * x), 0); } }
    if (bar >= 1) { for (let k = 0; k < 4; k++) kick(t + k * b, 0.09); for (let k = 0; k < 8; k++) hat(t + k * b / 2 + b / 4, 0.025); } }
} else {
  const b = 60 / 120; const prog = [[48, [72, 76, 79]], [45, [72, 76, 81]], [41, [72, 77, 81]], [43, [71, 74, 79]]];
  function mar(t, m, v, pan) { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 9) * (Math.sin(TAU * f * x) + 0.25 * Math.sin(TAU * 4 * f * x) * Math.exp(-x * 30)), pan); } }
  function snap(t, v) { const s = Math.round(t * SR); for (let i = 0; i < 0.05 * SR; i++) { const x = i / SR; add(s + i, v * Math.exp(-x * 120) * (rnd() * 0.6 + Math.sin(TAU * 1800 * x) * 0.4), 0.2); } }
  const pat = [0, 2, 1, 2, 0, 2, 1, 0];
  let bar = 0; for (let t = 0; t < TOTAL - 0.5; t += b * 4, bar++) { const [r, ch] = prog[bar % 4];
    for (let k = 0; k < 8; k++) mar(t + k * b / 2 + (k % 2 ? 0.04 : 0), ch[pat[k]] - (k % 4 === 3 ? 12 : 0), 0.06, k % 2 ? 0.3 : -0.3);
    for (let k = 0; k < 4; k++) { const s = Math.round((t + k * b) * SR), f = hz(r - 12 + [0, 7, 12, 7][k]); for (let i = 0; i < b * 0.7 * SR; i++) { const x = i / SR; add(s + i, 0.12 * Math.exp(-x * 5) * Math.sin(TAU * f * x), 0); } }
    if (bar >= 1) { snap(t + b, 0.08); snap(t + 3 * b, 0.08); kick(t, 0.07); kick(t + 2 * b, 0.06); } }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.3) * Math.min(1, (TOTAL - t) / 1.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const sfx = {
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (320 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
  tick: mono(0.1, (w) => { for (let i = 0; i < 0.1 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 100) * (Math.sin(TAU * 3000 * x) * 0.6 + rnd() * 0.4)); } }),
  whoosh: mono(0.6, (w) => { let lp = 0; for (let i = 0; i < 0.6 * SR; i++) { const x = i / SR; lp += (0.05 + 0.4 * Math.sin(Math.PI * x / 0.6)) * (rnd() - lp); w(i, 0.6 * lp * Math.sin(Math.PI * x / 0.6)); } }),
  ding: mono(1.2, (w) => { for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 3.5) * Math.min(1, x / 0.003) * (Math.sin(TAU * 1318 * x) + 0.3 * Math.sin(TAU * 3637 * x) * Math.exp(-x * 8))); } }),
  beep: mono(0.25, (w) => { for (const [at, f] of [[0, 1760], [0.11, 2350]]) { const s = Math.round(at * SR); for (let i = 0; i < 0.09 * SR; i++) { const x = i / SR; w(s + i, 0.6 * Math.min(1, x / 0.004) * Math.min(1, (0.09 - x) / 0.01) * Math.sin(TAU * f * x)); } } }),
  scribble: mono(0.7, (w) => { let lp = 0; for (let i = 0; i < 0.7 * SR; i++) { const x = i / SR; lp += 0.35 * (rnd() - lp); w(i, 0.6 * (rnd() - lp) * Math.sin(Math.PI * x / 0.7) * (0.5 + 0.5 * Math.abs(Math.sin(TAU * 9 * x)))); } }),
  air: mono(1.2, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 1.2 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.9 * (hp + n - pr); pr = n; w(i, 0.45 * hp * Math.sin(Math.PI * x / 1.2)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('ok', MODE, Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
