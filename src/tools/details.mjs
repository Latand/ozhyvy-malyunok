// Regression for fast pen strokes over the leaves in the dinosaur's mouth.
import assert from 'node:assert/strict';
import {game} from './fake.mjs';
const g=game({w:1180,h:820,dpr:2}), {Draw:d,Box,Sheet}=g.G;
d.open('z_dyno');d.pick(6);
for(const s of d.sh.st)d.completeStep(s,true);
d.end(true);d.t0=-10;g.step(48);
assert.equal(d.stage,1);
const sh=d.sh, spot=i=>[d.ox+(910+46*Math.sin(i*.21))*d.u,d.oy+(315+115*Math.cos(i*.103))*d.u];
const raw=sh.printDetails.bind(sh);
let groups=0;
sh.printDetails=q=>{groups++;raw(q);};
const pixels=s=>s.c.getImageData(0,0,s.ink.width,s.ink.height).data;
const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4) if (Math.abs(a[i+3]-b[i+3])>24)n++;return n;};
const before=pixels(sh);
const event=(name,i)=>{const [clientX,clientY]=spot(i);g.fire(name,{clientX,clientY,pointerType:'pen'});};
const N=3000,t=performance.now();
for(let i=0;i<N;i++){
  if(i%250===0){event('pointerdown',i);assert.equal(d.act.ink.m,1);}
  else event('pointermove',i);
  if(i%250===249)event('pointerup',i);
  if(i%8===7)sh.flush();
}
const time=performance.now()-t, ops=sh.ops.slice();
const n=ops.reduce((s,o)=>s+(o.m?o.p.length/2:0),0);
assert.ok(n>2500 && groups<n/6);
assert.ok(sh.dg>0 && !sh.tmp && !sh.big);
const after=pixels(sh), dots=changed(before,after);
assert.ok(dots>1000,'leaf detail did not appear');
const replay=new Sheet(d.id,sh.k,sh.box,sh.pt);
const t0=performance.now();
replay.load(ops);let chunks=0;
while(replay.todo){replay.work(4,1);chunks++;}
const cold=performance.now()-t0;
assert.equal(replay.dg,sh.dg);assert.ok(chunks>ops.length);
const diff=changed(after,pixels(replay));
assert.ok(diff<dots*.025,'partial replay drift: '+diff+'/'+dots);
replay.free();
assert.ok(!d.way && !d.pale);
d.undo();assert.equal(d.sh.ops.length,ops.length-1);
d.redo();assert.equal(d.sh.ops.length,ops.length);
d.keep();Box.flush();
const record=Box.unpack(g.store['ozhyvy-2:z_dyno']);
assert.ok(record.d);assert.equal(record.o.length,ops.length);
assert.deepEqual(g.err,[]);
console.log({n,groups,dots,diff,chunks,liveMs:Math.round(time),coldMs:Math.round(cold)});
// Many samples in a single uninterrupted stroke must yield to input too.
const one=new Sheet(d.id,.55), pen=ops.filter(o=>o.m);
one.load([{m:1,w:pen[0].w,c:6,p:pen.flatMap(o=>o.p)}]);
assert.equal(one.work(3,1),false);assert.ok(one.partAt>0 && one.ti===0);
one.catchUp();assert.equal(one.dg,sh.dg);one.free();
