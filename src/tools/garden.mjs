// Real page lifecycle, pointer events, colour sampling and storage in the Skia harness.
import assert from 'node:assert/strict';
import {Image} from '@napi-rs/canvas';
import {game} from './fake.mjs';
let g,G,A;
const shot = label => { if(process.env.SHOTS) g.shot(process.env.SHOTS+'/garden-'+label+'.png'); };
const press = id => {
  const b=G.scr.btns.find(b=>b.id===id);
  assert.ok(b && b.x>0 && b.x<G.W && b.y>0 && b.y<G.H && !b.off,id);
  g.tap(b.x,b.y);
};
async function start(store={}) {
  g=game({w:390,h:844,hash:'#garden',Image,store});
  G=g.G; A=G.Garden;
  assert.equal(G.scr,A);
  await A.image.decode();
  assert.ok(A.image.width>1000);
  g.step(410);
}
await start({'oz-garden-v1':'{oops'});
assert.equal(A.id,'sh_bunny');
assert.equal(A.flowers.size,0);
shot('fresh');
g.drag([[A.hero.x,A.hero.y],[A.hero.x+22,A.hero.y-11]]);
assert.ok(A.hearts.length);
g.down(A.tray.x,A.tray.y);g.fire('pointercancel',{pointerId:1});
assert.equal(A.seeds.size,0);
g.drag([[A.tray.x,A.tray.y],[203,606],[A.hero.x,A.hero.y]]);
g.step(420);assert.ok(A.seeds.has(A.id));
await start({...g.store}); // the gift survives closing the tab before planting
assert.ok(A.seeds.has(A.id)); shot('seed');
g.drag([[A.tray.x,A.tray.y],[293,708],[296,673]]);
g.step(1120);
assert.equal(A.flowers.size,1);
assert.ok(A.flowers.get(A.id).x>.65);
assert.equal(A.seeds.size,0);
shot('planted');
press('sky');g.step(660);
assert.equal(A.night,1);
shot('night');press('book');g.step(490);
assert.ok(A.book);shot('book');
g.resize(844,390);g.step(410);
assert.ok(A.book);press('book:m_kit');g.step(280);
assert.equal(A.id,'m_kit');assert.equal(A.book,false);
press('paint');g.step(360);
const D=G.Draw;
assert.equal(G.scr,D);assert.equal(D.id,'m_kit');assert.equal(D.stage,2);
D.sh.catchUp();D.pick(4);D.bucket=true;
const [x,y]=D.big();g.tap(D.ox+x*D.u,D.oy+y*D.u);g.step(240);
assert.ok(D.sh.ops.at(-1).f);
D.keep();G.Box.flush();
const saved=G.Box.pack(G.Box.get(D.id));
press('x');g.step(400);assert.equal(G.scr,G.Gallery);
press('garden');g.step(410);
assert.equal(A.id,'m_kit');assert.equal(A.color,G.COLORS[4]);
const sp=A.sp;
const d=sp.cv.getContext('2d').getImageData(0,0,sp.cv.width,sp.cv.height).data;
const rgb=Buffer.from(A.color.slice(1),'hex');
let painted=0;
for(let j=0;j<d.length;j+=4) if(d[j+3]===255 && rgb.every((v,i)=>v===d[j+i])) painted++;
assert.ok(painted>100,'cat wears the saved colour');
const care=()=>g.tap(A.tray.x,A.tray.y);
care();g.step(490);assert.ok(A.seeds.has('m_kit'));
care();g.step(950);assert.equal(A.flowers.size,2);
assert.equal(A.flowers.get('m_kit').color,G.COLORS[4]);
shot('wide');
const f=A.beds().find(f=>f.id==='sh_bunny');
g.tap(f.x,f.y-f.h*.72);g.step(380);assert.equal(A.id,'sh_bunny');
assert.equal(G.Box.pack(G.Box.get('m_kit')),saved,'garden never writes a stroke');
assert.deepEqual(g.err,[]);
await start({...g.store});
assert.equal(A.id,'sh_bunny');
assert.equal(A.night,1);assert.equal(A.flowers.size,2);
assert.equal(A.flowers.get('m_kit').color,G.COLORS[4]);
assert.equal(G.Box.pack(G.Box.get('m_kit')),saved);
press('sky');g.step(650);press('book');g.step(340);press('book:close');g.step(330);
assert.ok(!A.book);g.btn(0);g.step(310);
assert.equal(G.scr,G.Gallery);
G.Chooser.open('p_river');g.step(410);shot('invite');press('garden');g.step(400);
assert.equal(A.id,'p_river');assert.ok(A.ids().includes('m_kit'));shot('portrait');
for (const [w,h] of [[280,480],[844,390],[1024,768],[320,568]]) {
  g.resize(w,h);g.step(370);
  const targets=[A.tray,...A.btns];
  for (const t of targets) {
    assert.ok(t.x>0 && t.x<w && t.y>0 && t.y<h);
    for(const u of targets) if (u!==t) assert.ok(Math.hypot(t.x-u.x,t.y-u.y)>t.r+u.r-2);
  }
  for(const f of A.beds()) assert.ok(f.x>0 && f.x<w && f.y>0 && f.y<h);
}
assert.deepEqual(g.err,[]);
const full=Object.keys(G.PICS);
await start({'oz-garden-v1':JSON.stringify({guests:full,last:full[0]})});
press('book');g.step(520);
const seen=new Set();
while(true) {
  A.btns.forEach(b=>{const id=b.id.slice(5);if(G.PICS[id])seen.add(id);});
  if(!A.btns.some(b=>b.id==='book:next'))break;
  press('book:next');g.step(220);
}
assert.deepEqual(seen,new Set(full));
press('book:prev');g.step(420);press('book:close');
assert.deepEqual(g.err,[]);
console.log('Garden: feed, plant, switch, night, colour, reload, rotation and',seen.size,'album portraits OK.');
