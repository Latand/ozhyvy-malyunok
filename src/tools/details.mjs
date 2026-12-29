// Regression for fast pen strokes over the leaves in the dinosaur's mouth.
import assert from 'node:assert/strict';
import {game} from './fake.mjs';
const g=game({w:1180,h:820,dpr:2}), {Draw:d,Box,Sheet}=g.G;
d.open('z_dyno');d.pick(6);
for(const s of d.sh.st)d.completeStep(s,true);
d.end(true);d.t0=-10;g.step(48);
assert.equal(d.stage,1);
d.touched=g.G.T-5;g.step(32);
assert.ok(d.spot?.length>4);
for(let i=1;i<d.spot.length;i++) assert.ok(Math.hypot(d.spot[i][0]-d.spot[i-1][0],d.spot[i][1]-d.spot[i-1][1])<=2.01);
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
  if(i%250===0){event('pointerdown',i);assert.equal(d.act.ink.fine,1);assert.ok(!d.act.ink.m && !d.act.ink.guide && d.act.ink.w<16);}
  else event('pointermove',i);
  if(i%250===249)event('pointerup',i);
  if(i%8===7)sh.flush();
}
const time=performance.now()-t, ops=sh.ops.slice();
const n=ops.reduce((s,o)=>s+(o.fine?o.p.length/2:0),0);
assert.ok(n>2500 && groups===0 && !sh.stencil);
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
assert.equal(record.o.at(-1).fine,1); assert.ok(record.d);assert.equal(record.o.length,ops.length);
assert.deepEqual(g.err,[]);
console.log({n,groups,dots,diff,chunks,liveMs:Math.round(time),coldMs:Math.round(cold)});
// Many samples in a single uninterrupted stroke must yield to input too.
const pen=ops.filter(o=>o.fine), path=pen.flatMap(o=>o.p);
const one=new Sheet(d.id,.55);
one.load([{fine:1,w:pen[0].w,c:6,p:path}]);
assert.equal(one.work(3,1),false);assert.ok(one.partAt>0 && one.ti===0);
one.catchUp();assert.ok(one.dg>=sh.dg && !one.stencil);one.free();

// Versioned replay: old saved reveals still use the original stencil.
const old=new Sheet(d.id,.55);
old.load([{m:1,w:50,c:6,p:path}]);
assert.equal(old.work(3,1),false);assert.ok(old.partAt>0);
old.catchUp();assert.ok(old.dg>=sh.dg && old.stencil);
old.play([pen[0],{k:3,v3:1,hand:1}]);assert.ok(old.pg);old.free();

// A phone stroke away from the guide must leave ink exactly there.
// The tiny freehand loop is also a real, independently fillable area.
const phone=game({w:390,h:760,dpr:2,hash:'#m_kit'}), D=phone.G.Draw;
phone.step(320);D.pick(4);
for(const s of D.sh.st) D.completeStep(s,true);
D.end(true);phone.step(240);
const xy=(a,b)=>[D.ox+D.u*a,D.oy+D.u*b];
const tool=id=>{phone.step(160);const b=D.btns.find(v=>v.id===id);assert.ok(b,id);phone.tap(b.x,b.y);};
const alpha=(s,x,y)=>s.c.getImageData((x-s.box.x)*s.k,(y-s.box.y)*s.k,1,1).data[3];
tool('detail0');assert.equal(D.detailSize,0);assert.equal(D.size,1);
phone.down(...xy(440,270));phone.up(...xy(447,270));
const dash=D.sh.ops.at(-1);assert.deepEqual([...dash.p],[440,270,447,270]);
assert.ok(alpha(D.sh,447,270)>200 && alpha(D.sh,460,270)===0);
tool('detail1');
const loop=Array.from({length:41},(_,i)=>xy(480+32*Math.sin(i*Math.PI/20),345+29*Math.cos(i*Math.PI/20)));
phone.drag(loop);
const ring=D.sh.ops.at(-1);
assert.ok(ring.fine && ring.w>dash.w && !ring.guide && !ring.m);
assert.ok(alpha(D.sh,480,374)>200 && alpha(D.sh,480,345)===0);
phone.step(180); D.undo(); assert.equal(alpha(D.sh,480,374),0);
D.redo(); assert.ok(alpha(D.sh,480,374)>200);
const lines=D.sh.ops.slice();
tool('brush');phone.step(320); D.sh.catchUp();
assert.equal(D.stage,2);assert.equal(D.sh.ops.at(-1).hand,1);
const inner=D.sh.area(480,345),outer=D.sh.area(480,295);
assert.ok(inner && inner!==outer,'loop must keep the paint inside');
const rawLines=new Sheet(D.id,D.sh.k,D.sh.box,D.sh.pt);
rawLines.play(lines);
assert.equal(changed(pixels(rawLines),pixels(D.sh)),0,'paint added a ghost outline');
rawLines.free();
const saved=phone.G.Box.unpack(phone.G.Box.pack({o:D.sh.ops}));
assert.equal(saved.o.at(-1).hand,1);
const fresh=new Sheet(D.id,D.sh.k,D.sh.box,D.sh.pt);
fresh.load(saved.o).catchUp();assert.equal(fresh.area(480,345),inner);
assert.equal(changed(pixels(fresh),pixels(D.sh)),0);
fresh.free();
// A small sun takes a stroke rather than one hit with a phone-sized radius.
D.open('p_volley');phone.step(300);D.pick(4);
const sun=D.sh.st[0], ps=sun.runs[0].p;
phone.tap(...xy(...ps[0]));phone.step(500);
assert.ok(!sun.done && D.sh.share(sun)<.8 && D.sh.ops[0].nib);
phone.drag(ps.map(p=>xy(...p)));phone.step(530);assert.ok(sun.done);
for(const s of D.sh.st) D.completeStep(s,true);
D.end(true);phone.step(48);
phone.drag([xy(410,428),xy(428,426),xy(445,432)]);
D.colour();D.sh.catchUp();
assert.ok(D.sh.ops.at(-1).hand && D.big(),'a landscape keeps its frame');
assert.deepEqual(phone.err,[]);
console.log('Hand strokes, short swipes, width, closed regions, no ghost lines, save/load and legacy details passed.');

