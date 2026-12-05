// Musik pluck ringan (marimba sintetis) + SFX kertas, dibuat lokal. Tulis WAV 48k.
const fs = require('fs'), path = require('path');
const P = path.resolve(__dirname, '..'), SR = 48000;
const TOTAL = +(process.argv[2] || 82);
function wav(file, ch) { // ch: Float32Array mono
  const n = ch.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let pk = 0; for (const v of ch) pk = Math.max(pk, Math.abs(v)); const g = pk > 0 ? 0.89 / pk : 1;
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[i] * g)) * 32767), 44 + i * 2);
  fs.writeFileSync(file, b);
}
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
// marimba: sinus + harmonik 4x yang cepat hilang
function marimba(buf, t0, midi, vel, dec = 0.9) {
  const f = hz(midi), s0 = Math.round(t0 * SR), len = Math.round(dec * 2.2 * SR);
  for (let i = 0; i < len && s0 + i < buf.length; i++) { const t = i / SR;
    const a = Math.min(1, t / 0.003);
    buf[s0 + i] += vel * a * (Math.sin(6.2832 * f * t) * Math.exp(-t / dec * 2.3) + 0.35 * Math.sin(6.2832 * f * 3.98 * t) * Math.exp(-t * 18)); }
}
function bass(buf, t0, midi, vel, len) {
  const f = hz(midi), s0 = Math.round(t0 * SR), n = Math.round(len * SR);
  for (let i = 0; i < n && s0 + i < buf.length; i++) { const t = i / SR; const env = Math.min(1, t / 0.01) * Math.exp(-t * 1.6);
    buf[s0 + i] += vel * env * (Math.sin(6.2832 * f * t) + 0.25 * Math.sin(6.2832 * f * 2 * t)); }
}
function shaker(buf, t0, vel) { const s0 = Math.round(t0 * SR); let lp = 0, hp = 0;
  for (let i = 0; i < 0.06 * SR && s0 + i < buf.length; i++) { const x = rnd(); hp = x - lp; lp += 0.5 * (x - lp); buf[s0 + i] += vel * hp * Math.exp(-i / SR * 60); } }
function music() {
  const buf = new Float32Array(Math.round(TOTAL * SR)), BPM = 104, beat = 60 / BPM;
  // progresi: C - Am - F - G (pentatonik di atas), terang dan ringan
  const prog = [[48, [60, 64, 67, 72, 69, 67]], [45, [57, 60, 64, 69, 67, 64]], [41, [57, 60, 65, 69, 72, 69]], [43, [59, 62, 67, 71, 74, 71]]];
  const pat = [0, 2, 1, 3, 4, 2, 5, 3];
  let bar = 0;
  for (let t = 0; t < TOTAL - 0.5; t += beat * 4, bar++) {
    const [b, notes] = prog[bar % 4];
    const intro = bar < 1 ? 0.6 : 1;
    bass(buf, t, b, 0.22 * intro, beat * 4);
    for (let k = 0; k < 8; k++) { if (bar % 8 === 7 && k > 5) continue; marimba(buf, t + k * beat / 2, notes[pat[k]], (k % 2 ? 0.16 : 0.22) * intro, 0.55); }
    if (bar >= 2) for (let k = 0; k < 8; k++) shaker(buf, t + k * beat / 2 + 0.01, k % 2 ? 0.05 : 0.025);
  }
  // fade in/out
  for (let i = 0; i < buf.length; i++) { const t = i / SR; buf[i] *= Math.min(1, t / 0.6) * Math.min(1, (TOTAL - t) / 1.2); }
  wav(path.join(P, 'assets/music.wav'), buf);
}
function sfx() {
  const d = path.join(P, 'assets/sfx'); fs.mkdirSync(d, { recursive: true });
  const mk = (name, sec, fn) => { const b = new Float32Array(Math.round(sec * SR)); fn(b); wav(path.join(d, name + '.wav'), b); };
  // kertas digeser: noise bandpass, amplop naik turun
  mk('paper', 0.35, (b) => { let l1 = 0, l2 = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, x = rnd(); l1 += 0.35 * (x - l1); l2 += 0.08 * (l1 - l2);
    const env = Math.sin(Math.PI * Math.min(1, t / 0.33)) ** 2 * (0.7 + 0.3 * Math.sin(t * 90)); b[i] = (l1 - l2) * env; } });
  // stempel: dentum rendah + klik
  mk('stamp', 0.4, (b) => { for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 120 * Math.exp(-t * 18) + 55;
    b[i] = Math.sin(6.2832 * f * t) * Math.exp(-t * 14) + (t < 0.01 ? rnd() * (1 - t / 0.01) * 0.8 : 0); } });
  // lipat karton: dua klik kering
  mk('fold', 0.3, (b) => { [0, 0.11].forEach((t0) => { const s0 = Math.round(t0 * SR); for (let i = 0; i < 0.03 * SR; i++) { const t = i / SR;
    b[s0 + i] += (rnd() * 0.6 + Math.sin(6.2832 * 1800 * t) * 0.4) * Math.exp(-t * 160); } }); });
  // pop lembut
  mk('pop', 0.2, (b) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = Math.sin(6.2832 * (700 - 2400 * t) * t) * Math.exp(-t * 30); } });
  // tap UI lembut
  mk('tap', 0.12, (b) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (Math.sin(6.2832 * 1180 * t) * 0.6 + Math.sin(6.2832 * 2360 * t) * 0.2) * Math.exp(-t * 55) * Math.min(1, t / 0.002); } });
  // swoosh halus: noise low-pass yang menyapu
  mk('swoosh', 0.5, (b) => { let lp = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, k = 0.02 + 0.18 * Math.sin(Math.PI * t / 0.5); lp += k * (rnd() - lp);
    b[i] = lp * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.5)), 2); } });
  // chime lembut
  mk('chime', 1.4, (b) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (Math.sin(6.2832 * 1046.5 * t) * 0.6 + Math.sin(6.2832 * 1568 * t) * 0.3 * Math.exp(-t * 2) + Math.sin(6.2832 * 2093 * t) * 0.12) * Math.exp(-t * 3.2) * Math.min(1, t / 0.004); } });
  // tik angka
  mk('tick', 0.06, (b) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = Math.sin(6.2832 * 2600 * t) * Math.exp(-t * 120); } });
}
music(); sfx(); console.log('ok');
