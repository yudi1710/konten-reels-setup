// Minimal house 120 BPM + SFX sobekan perekat. node tools/music3.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 75), P = path.resolve(__dirname, '..');
let seed = 11; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function save(file, L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); let pk = 0;
  for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.89 / (pk || 1);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4); }
  fs.writeFileSync(file, b);
}
// --- musik ---
const N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N);
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan); R[i] += v * (1 + pan); } };
const BPM = 120, beat = 60 / BPM;
function kick(t, v) { const s = Math.round(t * SR); for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR, f = 48 + 110 * Math.exp(-x * 30); add(s + i, v * Math.sin(6.2832 * f * x) * Math.exp(-x * 8)); } }
function hat(t, v, open) { const s = Math.round(t * SR); let lp = 0; for (let i = 0; i < (open ? 0.12 : 0.04) * SR; i++) { const x = rnd(); lp += 0.7 * (x - lp); add(s + i, v * (x - lp) * Math.exp(-i / SR * (open ? 25 : 90)), 0.25); } }
function clap(t, v) { const s = Math.round(t * SR); let lp = 0; for (let i = 0; i < 0.18 * SR; i++) { const x = i / SR, e = (x < 0.01 ? 1 : 0.6) * Math.exp(-x * 22); const n = rnd(); lp += 0.25 * (n - lp); add(s + i, v * (n - lp) * e, -0.1); } }
function bassN(t, m, v, len) { const s = Math.round(t * SR), f = hz(m); let ph = 0; for (let i = 0; i < len * SR; i++) { const x = i / SR; ph += f / SR; const saw = 2 * (ph % 1) - 1; add(s + i, v * (Math.sin(6.2832 * f * x) * 0.8 + saw * 0.15) * Math.min(1, x / 0.004) * Math.exp(-x * 5)); } }
function stab(t, notes, v) { notes.forEach((m, j) => { const s = Math.round(t * SR), f = hz(m); for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; add(s + i, v * Math.sin(6.2832 * f * x + 1.5 * Math.sin(6.2832 * f * 2.01 * x) * Math.exp(-x * 10)) * Math.exp(-x * 9), (j - 1) * 0.3); } }); }
const prog = [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]];
let bar = 0;
for (let t = 0; t < TOTAL - 0.5; t += beat * 4, bar++) {
  const [b, ch] = prog[Math.floor(bar / 2) % 4];
  const full = bar >= 2, breakBar = bar % 16 === 15;
  for (let q = 0; q < 4; q++) {
    const tq = t + q * beat;
    if (!breakBar || q < 2) kick(tq, full ? 0.55 : 0.35);
    hat(tq + beat / 2, 0.06, q === 3);
    if (full && (q === 1 || q === 3)) clap(tq, 0.12);
    if (full) for (let s16 = 0; s16 < 4; s16++) if (s16 !== 0) hat(tq + s16 * beat / 4, 0.018);
    if (full) bassN(tq + beat / 2, b + (q === 3 ? 12 : 0), 0.22, beat * 0.45);
  }
  if (bar % 2 === 0) stab(t + beat * 1.5, ch, 0.05); else stab(t + beat * 3.5, ch, 0.04);
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.4) * Math.min(1, (TOTAL - t) / 1.5); L[i] *= fd; R[i] *= fd; }
save(path.join(P, 'assets/music.wav'), L, R);
// --- SFX sobekan perekat (krek-krek): rentetan klik noise acak ---
const RN = Math.round(0.7 * SR), rl = new Float32Array(RN), rr = new Float32Array(RN);
let t = 0.005; while (t < 0.62) { const s = Math.round(t * SR), amp = 0.5 + 0.5 * Math.random(); for (let i = 0; i < 0.004 * SR && s + i < RN; i++) { const v = amp * rnd() * Math.exp(-i / SR * 900) * Math.sin(Math.PI * t / 0.62); rl[s + i] += v; rr[s + i] += v * 0.9; } t += 0.004 + Math.random() * 0.012; }
save(path.join(P, 'assets/sfx/rip.wav'), rl, rr);
// tekan / tempel: dentum pendek
const TN = Math.round(0.25 * SR), tl = new Float32Array(TN), tr = new Float32Array(TN);
for (let i = 0; i < TN; i++) { const x = i / SR, v = Math.sin(6.2832 * (90 + 160 * Math.exp(-x * 40)) * x) * Math.exp(-x * 18) + (x < 0.006 ? rnd() * 0.5 : 0); tl[i] = v; tr[i] = v; }
save(path.join(P, 'assets/sfx/press.wav'), tl, tr);
console.log('ok');
