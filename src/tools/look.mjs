// node tools/look.mjs art/a.js,art/b.js out.png [ids] [cols] [size] : finished pictures side by side, as in the gallery
import { createCanvas, Path2D } from '@napi-rs/canvas'; import fs from 'fs'; import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname) + '/../', [, , fl, out, ids, cl = 6, sz = 260] = process.argv;
const K = new Function('newCanvas', 'Path2D', fs.readFileSync(here + 'a/01-art.js', 'utf8') + '\n' + fl.split(',').map(f => fs.readFileSync(here + f, 'utf8')).join('\n') + '\nreturn {PICS,drawPic,drawEyes};')((w, h) => createCanvas(w, h), Path2D);
const L = Object.values(K.PICS).filter(p => !ids || ids === '-' || ids.split(',').includes(p.id)), C = +cl, Z = +sz, c = createCanvas(C * Z, Math.ceil(L.length / C) * (Z + 22)), x = c.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, c.width, c.height);
L.forEach((p, i) => { x.save(); x.translate(i % C * Z, Math.floor(i / C) * (Z + 22)); x.fillStyle = (p.id.startsWith('n_') || p.mode === 'dark') ? '#120c26' : '#fffdf8'; x.fillRect(2, 2, Z - 4, Z - 2); x.fillStyle = '#000'; x.font = '15px sans-serif'; x.fillText(p.id + ' ' + p.name, 6, Z + 15); x.beginPath(); x.rect(2, 2, Z - 4, Z - 2); x.clip(); x.scale(Z / 1000, Z / 1000); K.drawPic(x, p, 'ready'); K.drawEyes(x, p, { glow: (p.id.startsWith('n_') || p.mode === 'dark') }); x.restore(); });
fs.writeFileSync(out, c.toBuffer('image/png'));
