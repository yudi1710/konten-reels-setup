// Musik "ruang tunggu bandara": pad hangat, arpeggio bel FM, bas lembut, denyut pelan. 88 BPM, D mayor.
// SFX: chime PA (ding-dong), ding sabuk, desau jet, tirai jendela, papan split-flap, erangan logam, robek logam, desis pompa, air.
// node tools/sound8.js <detik>
const fs = require('fs'), path = require('path');
const SR = 48000, TOTAL = +(process.argv[2] || 88), P = path.resolve(__dirname, '..');
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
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
const TAU = 2 * Math.PI;

function pad(t, notes, len, v) {
  const s = Math.round(t * SR);
  notes.forEach((m, j) => { const f = hz(m), d = 1 + (j % 2 ? 0.003 : -0.003), pan = ((j % 3) - 1) * 0.35;
    for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.9) * Math.min(1, (len - x) / 1.1);
      const o = Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * d * x) + 0.12 * Math.sin(TAU * 3 * f * x);
      add(s + i, v * e * o * (0.85 + 0.15 * Math.sin(TAU * 0.25 * x + j)), pan); } });
}
function bell(t, m, v, pan = 0, dec = 2.2) {
  const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < 2.2 * SR; i++) { const x = i / SR, e = Math.exp(-x * dec) * Math.min(1, x / 0.004);
    add(s + i, v * e * Math.sin(TAU * f * x + 1.4 * Math.exp(-x * 3) * Math.sin(TAU * f * 3.5 * x)), pan); }
}
function bass(t, m, len, v) { const s = Math.round(t * SR), f = hz(m);
  for (let i = 0; i < len * SR; i++) { const x = i / SR, e = Math.min(1, x / 0.02) * Math.exp(-x * 1.4) * Math.min(1, (len - x) / 0.1); add(s + i, v * e * (Math.sin(TAU * f * x) + 0.2 * Math.sin(TAU * 2 * f * x)), 0); } }
function kick(t, v) { const s = Math.round(t * SR); let ph = 0;
  for (let i = 0; i < 0.35 * SR; i++) { const x = i / SR; ph += (48 + 70 * Math.exp(-x * 35)) / SR; add(s + i, v * Math.exp(-x * 10) * Math.sin(TAU * ph), 0); } }
function hat(t, v, pan) { const s = Math.round(t * SR); let hp = 0, pr = 0;
  for (let i = 0; i < 0.05 * SR; i++) { const n = rnd(); hp = 0.85 * (hp + n - pr); pr = n; add(s + i, v * hp * Math.exp(-i / SR * 80), pan); } }

const BPM = 88, b = 60 / BPM;
// Dmaj9 - Bm9 - Gmaj9 - A6/9
const prog = [[38, [62, 66, 69, 73, 76]], [35, [62, 66, 69, 73, 74]], [31, [59, 62, 66, 69, 74]], [33, [61, 64, 66, 69, 71]]];
const arp = [0, 2, 1, 3, 2, 4, 3, 1];
let bar = 0;
for (let t = 0; t < TOTAL - 1; t += b * 4, bar++) {
  const [root, ch] = prog[bar % 4];
  pad(t, ch.slice(0, 4).map((m) => m - 12), b * 4 + 0.6, 0.022);
  if (bar >= 1) bass(t, root, b * 1.8, 0.16), bass(t + b * 2.5, root, b * 1.3, 0.1);
  if (bar >= 1) for (let k = 0; k < 8; k++) bell(t + k * b / 2, ch[arp[k]] + (k > 5 ? 12 : 0), 0.035 * (k % 2 ? 0.7 : 1), (k % 2 ? 0.4 : -0.4));
  if (bar >= 3) { for (let k = 0; k < 4; k++) kick(t + k * b, k % 2 ? 0.07 : 0.11); for (let k = 0; k < 8; k++) hat(t + k * b / 2 + b / 4, 0.02, 0.25); }
}
for (let i = 0; i < N; i++) { const t = i / SR, fd = Math.min(1, t / 0.8) * Math.min(1, (TOTAL - t) / 2.5); L[i] *= fd; R[i] *= fd; }
fs.mkdirSync(path.join(P, 'assets/sfx'), { recursive: true });
writeWav(path.join(P, 'assets/music.wav'), L, R);

// ---------- SFX ----------
function mono(len, fn) { const a = new Float32Array(Math.round(len * SR)); fn((i, v) => { if (i >= 0 && i < a.length) a[i] += v; }); return a; }
const tone = (w, at, f, len, v, dec) => { const s = Math.round(at * SR); for (let i = 0; i < len * SR; i++) { const x = i / SR; w(s + i, v * Math.exp(-x * dec) * Math.min(1, x / 0.003) * (Math.sin(TAU * f * x) + 0.3 * Math.sin(TAU * 2.76 * f * x) * Math.exp(-x * 6))); } };
const sfx = {
  chime: mono(2.4, (w) => { tone(w, 0, 784, 1.6, 0.8, 2); tone(w, 0.55, 622, 1.8, 0.8, 1.8); }),
  ding: mono(1.6, (w) => { tone(w, 0, 1046, 1.5, 0.9, 2.6); }),
  jet: mono(3.0, (w) => { let lp = 0, lp2 = 0; for (let i = 0; i < 3 * SR; i++) { const x = i / SR, c = 0.04 + 0.25 * Math.sin(Math.PI * x / 3) ** 2; lp += c * (rnd() - lp); lp2 += 0.02 * (lp - lp2);
    w(i, (lp * 0.8 + lp2 * 2) * Math.sin(Math.PI * x / 3) ** 1.5); } }),
  shade: mono(0.55, (w) => { let lp = 0; for (let i = 0; i < 0.55 * SR; i++) { const x = i / SR; lp += 0.3 * (rnd() - lp); w(i, lp * 0.6 * Math.sin(Math.PI * x / 0.55) * (0.7 + 0.3 * Math.sign(Math.sin(TAU * 38 * x)))); } tone(w, 0.48, 180, 0.15, 0.5, 30); }),
  flap: mono(0.45, (w) => { for (let k = 0; k < 9; k++) { const at = k * 0.04 + Math.abs(rnd()) * 0.008, s = Math.round(at * SR); for (let i = 0; i < 0.025 * SR; i++) w(s + i, (0.5 - k * 0.03) * rnd() * Math.exp(-i / SR * 220)); tone(w, at, 2400 + 300 * rnd(), 0.03, 0.12, 120); } }),
  creak: mono(1.6, (w) => { let ph = 0; for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR, f = 70 + 30 * Math.sin(x * 4) + 12 * rnd(); ph += f / SR; const e = Math.sin(Math.PI * x / 1.6);
    w(i, e * 0.5 * (Math.sign(Math.sin(TAU * ph)) * 0.4 + Math.sin(TAU * ph * 3.1) * 0.4) * (0.6 + 0.4 * Math.sin(TAU * 7 * x))); } }),
  crack: mono(1.0, (w) => { for (let k = 0; k < 14; k++) { const at = k * 0.03 * (1 + k * 0.08), s = Math.round(at * SR); for (let i = 0; i < 0.04 * SR; i++) w(s + i, (0.9 - k * 0.05) * rnd() * Math.exp(-i / SR * 120)); }
    let ph = 0; for (let i = 0; i < 1.0 * SR; i++) { const x = i / SR; ph += (60 + 40 * Math.exp(-x * 8)) / SR; w(i, 0.5 * Math.exp(-x * 5) * Math.sin(TAU * ph)); } }),
  hiss: mono(1.4, (w) => { let hp = 0, pr = 0; for (let i = 0; i < 1.4 * SR; i++) { const x = i / SR, n = rnd(); hp = 0.95 * (hp + n - pr); pr = n; w(i, 0.4 * hp * Math.min(1, x / 0.15) * Math.min(1, (1.4 - x) / 0.4)); } }),
  water: mono(1.6, (w) => { let lp = 0; for (let i = 0; i < 1.6 * SR; i++) { const x = i / SR; lp += 0.12 * (rnd() - lp); w(i, lp * Math.min(1, x / 0.2) * Math.min(1, (1.6 - x) / 0.5)); }
    for (let k = 0; k < 10; k++) { const at = 0.1 + Math.abs(rnd()) * 1.3, f = 500 + Math.abs(rnd()) * 900, s = Math.round(at * SR); for (let i = 0; i < 0.06 * SR; i++) { const x = i / SR; w(s + i, 0.25 * Math.exp(-x * 60) * Math.sin(TAU * f * (1 + x * 8) * x)); } } }),
  tick: mono(0.12, (w) => { for (let i = 0; i < 0.12 * SR; i++) { const x = i / SR; w(i, Math.exp(-x * 90) * (Math.sin(TAU * 2600 * x) * 0.6 + rnd() * 0.4)); } }),
  pop: mono(0.3, (w) => { let ph = 0; for (let i = 0; i < 0.3 * SR; i++) { const x = i / SR; ph += (300 + 600 * Math.exp(-x * 30)) / SR; w(i, Math.exp(-x * 18) * Math.sin(TAU * ph)); } }),
};
for (const [k, a] of Object.entries(sfx)) writeWav(path.join(P, `assets/sfx/${k}.wav`), a);
console.log('musik + sfx ok', Object.entries(sfx).map(([k, a]) => k + ':' + Math.ceil(a.length / SR * 30)).join(' '));
