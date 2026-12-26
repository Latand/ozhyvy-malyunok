// node tools/preview.mjs art/animals.js out.png [id,id] : per picture: ready | what is traced, by step | colouring areas | dark
import { createCanvas, Path2D } from '@napi-rs/canvas';
import fs from 'fs'; import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname) + '/..';
const code = fs.readFileSync(here + '/a/01-art.js', 'utf8') + '\n' + process.argv[2].split(',').map(f => fs.readFileSync(f, 'utf8')).join('\n');
const K = new Function('newCanvas', 'Path2D', code + '\nreturn {PICS,drawPic,drawEyes,steps,regions,RN,trail,mix};')((w, h) => createCanvas(w, h), Path2D);
const only = process.argv[4] && process.argv[4].split(','), list = Object.values(K.PICS).filter(p => !only || only.includes(p.id));
const Z = 380, W = 4 * Z, H = list.length * (Z + 30), cv = createCanvas(W, H), x = cv.getContext('2d');
x.fillStyle = '#ddd'; x.fillRect(0, 0, W, H);
const COL = ['#ff3b30', '#ff9500', '#d6b800', '#28a745', '#00a5c8', '#2f6bff', '#8e44ec', '#ff4fa3', '#8b5a2b', '#000'];
list.forEach((p, r) => {
  const st = K.steps(p), rg = K.regions(p), y0 = r * (Z + 30) + 30, warn = [];
  let x0 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; p.parts.forEach(q => q.d && q.d.forEach(c => c.p.forEach(a => { x0 = Math.min(x0, a[0]); x2 = Math.max(x2, a[0]); y1 = Math.min(y1, a[1]); y2 = Math.max(y2, a[1]); })));
  if (x0 < 30 || y1 < 30 || x2 > 970 || y2 > 970) warn.push(`bounds ${[x0, y1, x2, y2].map(Math.round)}`);
  const small = rg.size.slice(1).map((s, i) => [i + 1, Math.round(Math.sqrt(s) * 2)]).filter(s => s[1] < 60);
  if (small.length) warn.push('small areas(side) ' + small.map(s => s[1]).join(','));
  st.forEach(s => { const l = s.runs.reduce((a, b) => a + b.length * 10, 0); if (l < 150) warn.push(`step ${s.s} short ${l}`); });
  console.log(p.id, p.name, '| steps', st.map(s => s.s + ':' + s.runs.length + 'x' + s.runs.reduce((a, b) => a + b.length * 10, 0)).join(' '), '| areas', rg.n, warn.length ? '| WARN ' + warn.join('; ') : '');
  x.fillStyle = '#000'; x.font = '20px sans-serif'; x.fillText(`${p.id}  ${p.name}  play:${p.play || ''}  steps:${st.length} areas:${rg.n}  ${warn.join('; ')}`, 8, y0 - 8);
  for (let k = 0; k < 4; k++) {
    x.save(); x.translate(k * Z, y0); x.beginPath(); x.rect(2, 0, Z - 4, Z); x.clip(); x.fillStyle = k === 3 ? '#120c26' : '#fff'; x.fillRect(0, 0, Z, Z); x.scale(Z / 1000, Z / 1000); x.lineCap = x.lineJoin = 'round';
    if (k === 0) { K.drawPic(x, p, 'ready'); K.drawEyes(x, p); }
    if (k === 1) { st.forEach((s, i) => { x.strokeStyle = COL[i % 10]; x.fillStyle = COL[i % 10]; x.lineWidth = 16; s.runs.forEach(q => { x.beginPath(); q.forEach((a, j) => j ? x.lineTo(...a) : x.moveTo(...a)); x.stroke(); }); x.font = 'bold 50px sans-serif'; x.fillText(s.s, s.runs[0][0][0] + 14, s.runs[0][0][1] - 14); }); K.drawEyes(x, p); }
    if (k === 2) { const t = createCanvas(K.RN, K.RN), c = t.getContext('2d'), d = c.createImageData(K.RN, K.RN); for (let i = 0; i < rg.lab.length; i++) { const h = rg.lab[i] === rg.bg ? '#ffffff' : K.mix(COL[rg.lab[i] % 9], '#ffffff', .55); d.data.set([1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)).concat(255), i * 4); } c.putImageData(d, 0, 0); x.drawImage(t, 0, 0, 1000, 1000); const u = createCanvas(Z * 2, Z * 2), v = u.getContext('2d'); v.fillStyle = '#fff'; v.fillRect(0, 0, 999, 999); v.scale(Z / 500, Z / 500); K.drawPic(v, p, 'lines'); x.globalCompositeOperation = 'multiply'; x.drawImage(u, 0, 0, 1000, 1000); x.globalCompositeOperation = 'source-over'; K.drawEyes(x, p); }
    if (k === 3) { st.forEach((s, i) => { x.strokeStyle = '#ffe14d'; x.lineWidth = 11; x.lineCap='round'; s.runs.forEach(q => { x.beginPath(); q.forEach((a, j) => j ? x.lineTo(...a) : x.moveTo(...a)); x.stroke(); }); }); K.drawEyes(x, p, { glow: 1 }); }
    x.restore();
  }
});
fs.writeFileSync(process.argv[3], cv.toBuffer('image/png'));
