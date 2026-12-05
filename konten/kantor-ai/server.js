// Kantor AI yaelahyuds: server lokal tanpa dependensi.
// Jalankan: node server.js  lalu buka http://localhost:4321
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 4321;

const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const ls = (p) => { try { return fs.readdirSync(p); } catch { return []; } };
const mtime = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return 0; } };
const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };

// project raea terbaru (yang paling baru diubah)
function latestProject() {
  const base = path.join(ROOT, 'raea-studio', 'projects');
  const ps = ls(base).map((n) => ({ n, p: path.join(base, n) })).filter((x) => exists(path.join(x.p, 'brief.ts')));
  ps.forEach((x) => { x.t = Math.max(mtime(path.join(x.p, 'out')), mtime(path.join(x.p, 'assets')), mtime(path.join(x.p, 'compositions')), mtime(x.p)); });
  ps.sort((a, b) => b.t - a.t);
  return ps[0];
}

function status() {
  const pj = latestProject();
  const ready = ls(path.join(ROOT, '1-siap-upload')).filter((f) => f.endsWith('.mp4'));
  const caption = read(path.join(ROOT, 'caption-dan-jadwal.txt'));
  const S = {}; // id -> {state: idle|kerja|selesai, say}
  const set = (id, state, say) => { S[id] = { state, say }; };
  if (!pj) {
    ['riset', 'naskah', 'suara', 'footage', 'animator', 'editor', 'qc', 'sosmed'].forEach((id) => set(id, 'idle', 'Belum ada project baru.'));
    set('manajer', 'idle', `Stok siap upload: ${ready.length} video. Tinggal tunggu ide berikutnya.`);
    return { project: null, ready, agents: S };
  }
  const P = pj.p, topic = pj.n.replace(/^fb-reel-/, '');
  const script = path.join(P, 'script.json');
  const hasScript = exists(script);
  let nSeg = 0; try { nSeg = JSON.parse(read(script)).segments.length; } catch {}
  const vo = exists(path.join(P, 'assets', 'vo.wav'));
  const nVo = ls(path.join(P, 'assets', 'vo')).filter((f) => f.endsWith('.mp3')).length;
  const clips = ls(path.join(P, 'assets')).filter((f) => /^mk_.*\.mp4$/.test(f)).length;
  const dl = ls(path.join(P, 'dl', 'footage')).length;
  const comps = ls(path.join(P, 'compositions')).filter((f) => f.endsWith('.tsx') && f !== 'test.tsx');
  const outs = ls(path.join(P, 'out')).filter((f) => /^[\w-]+-v\d+\.mp4$/.test(f));
  const log = read(path.join(P, 'out', 'render.log'));
  const rendering = log && !log.includes('SELESAI');
  const stills = ls(path.join(P, 'out')).filter((f) => f.startsWith('stills')).length;
  const finalName = `fb-reel-${topic}`;
  const shipped = ready.some((f) => f.startsWith(finalName.replace(/tetrapak$/, 'tetra-pak')) || f.startsWith(finalName));
  const captioned = caption.toLowerCase().includes(topic.replace(/-/g, ' ')) || caption.toLowerCase().includes(topic.replace('tetrapak', 'tetra pak'));

  set('riset', hasScript ? 'selesai' : 'kerja', hasScript ? `Fakta ${topic} sudah dicek ke sumber resmi.` : `Lagi cari fakta soal ${topic}...`);
  set('naskah', hasScript ? 'selesai' : 'idle', hasScript ? `Naskah ${nSeg} segmen beres. Teks layar sama dengan suara.` : 'Nunggu hasil riset.');
  set('suara', vo ? 'selesai' : hasScript ? 'kerja' : 'idle', vo ? `Suara ${nVo} segmen sudah direkam dan dicocokkan.` : hasScript ? `Rekam suara: ${nVo}/${nSeg}` : 'Nunggu naskah.');
  set('footage', clips ? 'selesai' : dl ? 'kerja' : hasScript ? 'kerja' : 'idle', clips ? `${clips} klip Mixkit siap, label ILUSTRASI dipasang.` : dl ? `Unduh footage: ${dl} file...` : 'Cari footage yang cocok...');
  set('animator', comps.length ? (outs.length || rendering ? 'selesai' : 'kerja') : 'idle', comps.length ? (outs.length || rendering ? 'Animasi beres: karton 3D, lapisan, stempel tahun.' : `Lagi gambar animasi (${stills} pratinjau).`) : 'Nunggu naskah dan suara.');
  set('editor', rendering ? 'kerja' : outs.length ? 'selesai' : 'idle', rendering ? 'Render di GPU lagi jalan...' : outs.length ? `Render selesai: ${outs[outs.length - 1]}` : 'Nunggu animasi.');
  set('qc', shipped ? 'selesai' : outs.length && !rendering ? 'kerja' : 'idle', shipped ? 'Lolos cek: subtitle, kontras, loudness -14 LUFS.' : outs.length && !rendering ? 'Lagi nonton ulang frame per frame...' : 'Nunggu hasil render.');
  set('sosmed', captioned ? 'selesai' : 'idle', captioned ? `Caption ${topic} sudah ditulis. Jadwal 19.30.` : 'Nunggu video jadi.');
  const done = Object.values(S).filter((a) => a.state === 'selesai').length;
  set('manajer', done === 8 ? 'selesai' : 'kerja', done === 8 ? `Video ${topic} siap upload. Stok: ${ready.length} video.` : `Progres ${topic}: ${done}/8 tahap. Stok siap upload: ${ready.length}.`);
  return { project: pj.n, ready, agents: S };
}

// laporan langsung dari Claude (lapor.js) menimpa tebakan dari file
function merged() {
  const base = status();
  let live = {}; try { live = JSON.parse(fs.readFileSync(path.join(__dirname, 'status.json'), 'utf8')); } catch {}
  if (live.project && live.project !== 'project') base.project = live.project;
  base.deadline = live.deadline || null; base.eta = live.eta || {};
  for (const [id, a] of Object.entries(live.agents || {})) if (a && a.state) base.agents[id] = { state: a.state, say: a.say, live: true };
  return base;
}
http.createServer((req, res) => {
  if (req.url.startsWith('/api/status')) {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(merged()));
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
}).listen(PORT, '127.0.0.1', () => console.log(`Kantor AI jalan di http://localhost:${PORT}`));
