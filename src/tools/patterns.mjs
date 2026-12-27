// node tools/patterns.mjs [--all] — UI, stable repeat, replay and optionally every sheet.
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { game } from './fake.mjs';

const g=game({w:390,h:730}), {G}=g, D=G.Draw;
const press=b=>{
  if(typeof b==='string') b=D.btns.find(v=>v.id===b);
  assert.ok(b); g.down(b.x,b.y); g.up(b.x,b.y); g.step(32);
};
const select=i=>{press('patterns');press('pattern'+i);assert.equal(D.pat,i);};
const spot=([x,y])=>[D.ox+x*D.u,D.oy+y*D.u];
const crop=(s,x,y,w=40)=>s.layer().getImageData(Math.floor((x-s.box.x)*s.k-w/2),Math.floor((y-s.box.y)*s.k-w/2),w,w).data;
const varied=data=>{
  let min=255,max=0;
  for(let i=0;i<data.length;i+=4) if(data[i+3]===255) {
    min=Math.min(min,data[i+1]); max=Math.max(max,data[i+1]);
  }
  assert.ok(max-min>32,'missing pattern');
};
D.open('m_kit',true);g.step(64);
const point=[512,282], neighbour=[540,460];
press('patterns'); press('x'); assert.equal(D.pat,0); assert.equal(D.sh.ops.length,1);
press('bucket'); const crops=new Set();
for(let i=1;i<=8;i++) {
  select(i); assert.ok(D.bucket); g.tap(...spot(point));
  assert.equal(D.sh.ops.at(-1).pat,i);
  const tile=crop(D.sh,...point,68);
  varied(tile);crops.add(Buffer.from(tile).toString('base64'));
  assert.equal(crop(D.sh,...neighbour,1)[3],0);
}
assert.equal(crops.size,8);
const diamonds=crop(D.sh,...point);
press('undo');assert.notDeepEqual(crop(D.sh,...point),diamonds);
press('redo');assert.deepEqual(crop(D.sh,...point),diamonds);
select(0);g.tap(...spot(point));assert.equal(D.sh.ops.at(-1).pat,undefined);
assert.equal(new Set(crop(D.sh,...point).filter((_,i)=>i%4===1)).size,1);
press('size2'); press(D.bs[6]); select(3);
press(D.slots[5]);assert.ok(!D.bucket && D.pat===3 && !D.br);
const path=[[440,290],[475,287],point,[542,285],[590,282]];
g.drag(path.map(spot));g.step(160);
const op=D.sh.ops.find(o=>o.r!==undefined);
assert.ok(op.pat===3 && !op.t && op.c===5);
const hearts=crop(D.sh,...point,52);
varied(hearts);
// Repainting the same place with the bucket must keep the phase, including
// when brush pieces came from different frame-sized scratch rectangles.
press('bucket');g.tap(...spot(point));
const filled=crop(D.sh,...point,52);
const drift=hearts.reduce((s,v,i)=>s+Math.abs(v-filled[i]),0)/filled.length;
assert.ok(drift<2,'pattern moved between stroke and fill: '+drift);
press('undo');
D.keep();G.Box.flush();
const cold=game({w:900,h:660,store:{...g.store}}), other=cold.G.Draw;
other.open('m_kit');cold.step(48);
assert.equal(other.pat,3);
assert.equal(other.sh.ops.find(o=>o.r!==undefined).pat,3);
varied(crop(other.sh,...point));
assert.deepEqual(cold.err,[]);
press(D.bs[10]);assert.equal(D.pat,0);assert.equal(D.br,10);
assert.deepEqual(g.err,[]);
console.log('Pattern picker, eight unique fills, solid reset, locked stroke, alignment, undo/redo and cold replay passed.');

if(process.argv.includes('--all')) {
  let i=0;
  for(const id of Object.keys(G.PICS)) {
    const s=new G.Sheet(id,.5,{x:0,y:0,w:1000,h:1000});
    if(G.modeOf(id)!=='paint')s.prepare({k:2,v3:1});
    const {lab,bg,size}=G.regions(s.pg);
    let f=0;
    for(let r=1;r<size.length;r++)if(r!==bg && size[r]>size[f])f=r;
    assert.ok(f,id);
    s.play([{f,c:'#783a95',pat:1+i%8,bkg:1,v2:1,v3:1}]);
    const data=s.layer().getImageData(0,0,500,500).data;
    varied(data);
    for(let j=0;j<lab.length;j++)if(data[4*j+3] !== (lab[j]===f?255:0)) assert.fail(id+' leak '+j);
    s.free(); i++;
    if(i%4===0){await setImmediate();global.gc?.();}
  }
  console.log(i,'pattern masks passed.');
}
