// lebar huruf font caption (em) supaya lonceng sing-along bisa melompat tepat ke tengah kata -> compositions/widths.gen.ts
const fs = require('fs'), path = require('path'), P = path.resolve(__dirname, '..');
const b = fs.readFileSync(path.join(P, 'assets/fonts/GLECB.TTF')), t = {};
for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; t[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
const upm = b.readUInt16BE(t.head + 18), nH = b.readUInt16BE(t.hhea + 34);
let sub = 0;
for (let i = 0; i < b.readUInt16BE(t.cmap + 2); i++) { const s = t.cmap + b.readUInt32BE(t.cmap + 4 + i * 8 + 4); if (b.readUInt16BE(s) === 4) sub = s; }
const sc = b.readUInt16BE(sub + 6) / 2;
function gid(c) {
  for (let i = 0; i < sc; i++) {
    const end = b.readUInt16BE(sub + 14 + i * 2), st = b.readUInt16BE(sub + 16 + sc * 2 + i * 2);
    if (c > end) continue;
    if (c < st) return 0;
    const d = b.readInt16BE(sub + 16 + sc * 4 + i * 2), rp = sub + 16 + sc * 6 + i * 2, r = b.readUInt16BE(rp);
    return r ? (b.readUInt16BE(rp + r + (c - st) * 2) + d) & 65535 : (c + d) & 65535;
  }
  return 0;
}
const W = {};
for (let c = 32; c < 127; c++) W[String.fromCharCode(c)] = +(b.readUInt16BE(t.hmtx + Math.min(gid(c), nH - 1) * 4) / upm).toFixed(4);
fs.writeFileSync(path.join(P, 'compositions/widths.gen.ts'), 'export const CW: Record<string, number> = ' + JSON.stringify(W) + ';\n');
console.log('A', W.A, 'W', W.W, 'I', W.I);
