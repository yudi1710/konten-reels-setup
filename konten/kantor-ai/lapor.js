// Lapor status ke kantor AI (juga: node lapor.js deadline 23:00 | node lapor.js eta <id> 22:40): node lapor.js <id> <kerja|selesai|idle> "pesan"   |   node lapor.js reset
// id: manajer riset naskah suara footage animator editor qc sosmed
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, 'status.json');
let s = {}; try { s = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
const [id, state, ...msg] = process.argv.slice(2);
if (id === 'reset') s = { agents: {} };
else if (id === 'project') s.project = state;
else if (id === 'deadline') s.deadline = state; // contoh: node lapor.js deadline 23:00
else if (id === 'eta') { s.eta = s.eta || {}; s.eta[state] = msg[0]; } // node lapor.js eta editor 22:40
else { s.agents = s.agents || {}; s.agents[id] = { state, say: msg.join(' '), t: Date.now() }; }
s.updated = Date.now();
fs.writeFileSync(F, JSON.stringify(s, null, 1));
console.log('lapor', id, state || '', msg.join(' '));
