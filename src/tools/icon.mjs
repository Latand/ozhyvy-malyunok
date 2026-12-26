// node tools/icon.mjs DIR : icons with the eared creature
import { createCanvas, Path2D } from '@napi-rs/canvas'; import fs from 'fs'; import { code } from '../build.mjs';
const K = new Function('self', 'document', 'localStorage', 'Path2D', code() + '\nreturn {PICS,drawPic,drawEyes};')({}, { createElement: () => createCanvas(9, 9) }, {}, Path2D);
for (const s of [180, 512]) { const c = createCanvas(s, s), x = c.getContext('2d'); x.fillStyle = '#ffcb45'; x.fillRect(0, 0, s, s); x.scale(s / 1000, s / 1000); x.translate(500, 520); x.scale(1.5, 1.5); x.translate(-500, -330); K.drawPic(x, K.PICS.vuhastyk, 'ready'); K.drawEyes(x, K.PICS.vuhastyk); fs.writeFileSync(`${process.argv[2]}/icon-${s}.png`, c.toBuffer('image/png')); }
