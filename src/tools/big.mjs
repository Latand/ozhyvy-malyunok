// node big.mjs art/file.js id out.png : one picture large
import { createCanvas, Path2D } from '@napi-rs/canvas'; import fs from 'fs';
const h=new URL('..',import.meta.url).pathname; const K=new Function('newCanvas','Path2D',fs.readFileSync(h+'a/01-art.js','utf8')+'\n'+fs.readFileSync(h+process.argv[2],'utf8')+'\nreturn {PICS,drawPic,drawEyes};')((w,h)=>createCanvas(w,h),Path2D);
const ids=process.argv[3].split(','), Z=760, c=createCanvas(Z*ids.length,Z), x=c.getContext('2d'); x.fillStyle='#fffdf8'; x.fillRect(0,0,c.width,Z); ids.forEach((id,i)=>{ x.save(); x.translate(i*Z,0); x.scale(Z/1000,Z/1000); K.drawPic(x,K.PICS[id],'ready'); K.drawEyes(x,K.PICS[id]); x.restore(); }); fs.writeFileSync(process.argv[4],c.toBuffer('image/png'));
