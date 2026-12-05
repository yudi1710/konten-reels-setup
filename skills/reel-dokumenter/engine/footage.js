#!/usr/bin/env node
// Cari, unduh, dan periksa footage.
//   node footage.js search mixkit <kata>          -> daftar id | deskripsi (Mixkit, lisensi gratis komersial)
//   node footage.js search commons <kata> [photo] -> foto/video domain publik/CC dari Wikimedia Commons
//   node footage.js get mixkit <id> <folder-project>
//   node footage.js get commons "<File:Nama.jpg>" <folder-project>
//   node footage.js probe <folder-project>         -> durasi & resolusi semua footage
//   node footage.js sheet <folder-project>         -> lembar kontak build/footage_sheet.png
//   node footage.js crops <file> <t> <cx,cx,...> <folder-project> -> pratinjau crop 9:16
const fs = require('fs');
const path = require('path');
const https = require('https');
const { execFileSync } = require('child_process');
const FF = require('@ffmpeg-installer/ffmpeg').path;
const FP = require('@ffprobe-installer/ffprobe').path;
const { createCanvas, loadImage } = require('@napi-rs/canvas');

const UA_BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const UA_WIKI = 'reel-dokumenter/1.0 (personal educational video tool)';

function get(url, ua, dest) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': ua } }, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return res(get(new URL(r.headers.location, url).href, ua, dest));
      if (r.statusCode !== 200) { r.resume(); return rej(new Error(`HTTP ${r.statusCode} ${url}`)); }
      if (dest) { const f = fs.createWriteStream(dest); r.pipe(f); f.on('finish', () => f.close(() => res(dest))); }
      else { let d = ''; r.setEncoding('utf8'); r.on('data', (c) => (d += c)); r.on('end', () => res(d)); }
    }).on('error', rej).setTimeout(45000, function () { this.destroy(new Error('timeout ' + url)); });
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchMixkit(q) {
  const html = await get(`https://mixkit.co/free-stock-video/${encodeURIComponent(q.trim().toLowerCase().replace(/\s+/g, '-'))}/`, UA_BROWSER);
  const re = /<img src="https:\/\/assets\.mixkit\.co\/videos\/(\d+)\/[^"]*"[^>]*alt="([^"]*)"/g;
  const seen = new Set(); let m;
  while ((m = re.exec(html))) if (!seen.has(m[1])) { seen.add(m[1]); console.log(`${m[1]} | ${m[2].replace(/&#39;/g, "'")}`); }
  if (!seen.size) console.log('(tidak ada hasil, coba kata lain dalam bahasa Inggris)');
}
async function searchCommons(q, kind) {
  const ft = kind === 'photo' ? 'bitmap' : 'video';
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({ action: 'query', generator: 'search', gsrnamespace: '6', gsrlimit: '15', prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiextmetadatafilter: 'LicenseShortName', format: 'json', gsrsearch: `${q} filetype:${ft}` }).forEach(([k, v]) => u.searchParams.set(k, v));
  const j = JSON.parse(await get(u.href, UA_WIKI));
  Object.values(j.query?.pages || {}).forEach((p) => { const i = p.imageinfo[0]; console.log(`${i.width}x${i.height} | ${(i.extmetadata.LicenseShortName || {}).value} | ${p.title}`); });
}
async function getMixkit(id, proj) {
  const dir = path.join(proj, 'footage'); fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, `mk_${id}.mp4`);
  for (const r of ['1080', '720']) {
    try { await get(`https://assets.mixkit.co/videos/${id}/${id}-${r}.mp4`, UA_BROWSER, dest); if (fs.statSync(dest).size > 50000) return console.log(`OK ${dest} (${r}p)`); } catch (e) { /* coba resolusi berikutnya */ }
  }
  throw new Error('Gagal unduh mixkit ' + id);
}
async function getCommons(title, proj) {
  const dir = path.join(proj, 'footage'); fs.mkdirSync(dir, { recursive: true });
  const name = title.replace(/^File:/, '');
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({ action: 'query', titles: 'File:' + name, prop: 'imageinfo', iiprop: 'url', iiurlwidth: '2000', format: 'json' }).forEach(([k, v]) => u.searchParams.set(k, v));
  const j = JSON.parse(await get(u.href, UA_WIKI));
  const info = Object.values(j.query.pages)[0].imageinfo[0];
  const url = info.thumburl || info.url;
  const ext = path.extname(new URL(url).pathname) || '.jpg';
  const dest = path.join(dir, 'arc_' + name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 40).toLowerCase() + ext);
  for (let i = 0; i < 4; i++) {
    try { await get(url, UA_WIKI, dest); return console.log('OK', dest); } catch (e) { if (!/429/.test(e.message)) throw e; console.log('dibatasi (429), tunggu...'); await sleep(8000 * (i + 1)); }
  }
  throw new Error('Wikimedia terus membatasi; coba lagi nanti');
}
function probe(proj) {
  const dir = path.join(proj, 'footage');
  for (const f of fs.readdirSync(dir)) {
    try { console.log(f, execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration:stream=width,height', '-of', 'csv=p=0', path.join(dir, f)]).toString().replace(/\s+/g, ' ')); } catch { console.log(f, 'RUSAK'); }
  }
}
async function sheet(proj) {
  const dir = path.join(proj, 'footage'), tmp = path.join(proj, 'build', 'thumbs'); fs.mkdirSync(tmp, { recursive: true });
  const cells = [];
  for (const f of fs.readdirSync(dir)) {
    const photo = /\.(jpe?g|png|webp)$/i.test(f);
    for (const t of photo ? [0] : [1, 4]) {
      const o = path.join(tmp, `${f}_${t}.png`);
      try { execFileSync(FF, ['-v', 'error', '-y', ...(photo ? [] : ['-ss', String(t)]), '-i', path.join(dir, f), '-frames:v', '1', '-vf', 'scale=480:-2', o]); cells.push([o, `${f} t${t}`]); } catch { /* lewati file rusak */ }
    }
  }
  const cols = 4, cw = 480, chh = 270, c = createCanvas(cols * cw, Math.ceil(cells.length / cols) * chh), x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < cells.length; i++) {
    const im = await loadImage(cells[i][0]); const s = Math.min(cw / im.width, chh / im.height);
    x.drawImage(im, (i % cols) * cw, Math.floor(i / cols) * chh, im.width * s, im.height * s);
    x.fillStyle = 'yellow'; x.font = 'bold 22px Arial'; x.fillText(cells[i][1], (i % cols) * cw + 6, Math.floor(i / cols) * chh + 24);
  }
  const out = path.join(proj, 'build', 'footage_sheet.png'); fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
}
async function crops(file, t, cxs, proj) {
  const src = path.join(proj, 'footage', file), list = cxs.split(',');
  const c = createCanvas(list.length * 270, 480), x = c.getContext('2d');
  for (let i = 0; i < list.length; i++) {
    const o = path.join(proj, 'build', `crop_${i}.png`);
    execFileSync(FF, ['-v', 'error', '-y', '-ss', t, '-i', src, '-frames:v', '1', '-vf', `crop='min(iw,ih*9/16)':ih:'(iw-min(iw,ih*9/16))*${list[i]}':0,scale=270:480`, o]);
    x.drawImage(await loadImage(o), i * 270, 0); x.fillStyle = 'yellow'; x.font = 'bold 22px Arial'; x.fillText('cx ' + list[i], i * 270 + 6, 26);
  }
  const out = path.join(proj, 'build', 'crops.png'); fs.writeFileSync(out, c.toBuffer('image/png')); console.log(out);
}

(async () => {
  const [cmd, a, b, c2, d] = process.argv.slice(2);
  if (cmd === 'search' && a === 'mixkit') return searchMixkit(b);
  if (cmd === 'search' && a === 'commons') return searchCommons(b, c2);
  if (cmd === 'get' && a === 'mixkit') return getMixkit(b, path.resolve(c2));
  if (cmd === 'get' && a === 'commons') return getCommons(b, path.resolve(c2));
  if (cmd === 'probe') return probe(path.resolve(a));
  if (cmd === 'sheet') return sheet(path.resolve(a));
  if (cmd === 'crops') return crops(a, b, c2, path.resolve(d));
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 10).join('\n'));
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
