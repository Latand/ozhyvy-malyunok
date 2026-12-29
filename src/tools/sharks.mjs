// Regression test for the six coral-reef pictures, run inside src.
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { Image } from '@napi-rs/canvas';
import { game } from './fake.mjs';
const hash='#sharks', g=game({w:390,h:844,hash,Image});
const {G}=g, {Gallery:A,Draw:D,SharkPlay:S}=G;
const shot=(game,name)=>{if(process.env.SHOTS)game.shot(process.env.SHOTS+'/reef-'+name+'.png');};
g.step(480);
const {ids,slug}=A.lay().S;
assert.equal(slug,'sharks');assert.equal(ids.length,6);
assert.deepEqual(ids.slice().sort(),Object.keys(G.PICS).filter(id=>G.PICS[id].play==='shark').sort());
shot(g,'gallery');
for (const [i,id] of ids.entries()) {
  const {x,y,w,h}=A.rect(i);
  assert.ok(x>0 && y>0 && x+w<=G.W && y+h<=G.H);
  g.tap(x+w/2,y+h/2);g.step(320);
  assert.equal(G.scr,G.Chooser);assert.equal(G.Chooser.id,id);
  const joy=G.Chooser.btns.find(b=>b.id==='joy');
  g.tap(joy.x,joy.y); await S.reef.decode(); assert.ok(S.reef.width>0);g.step(360);
  assert.equal(G.scr,S);assert.equal(S.id,id);
  assert.equal(S.n,0);assert.equal(S.bubbles.length,6);
  shot(g,id);
  const collect=(a,b)=>g.drag(S.bubbles.slice(a,b).map(q=>[q.x,q.y]));
  collect(0,3);assert.equal(S.n,3);
  g.resize(844,390);g.step(90);
  assert.equal(S.n,3);collect(3,6); assert.equal(S.n,6);
  assert.ok(S.won);
  if (!i) {
    g.step(910);shot(g,'lights');
    S.won=G.T-4.1;g.step(90);
    assert.equal(S.n,0);
  }
  g.btn(0);g.resize(390,844);g.step(120);
  assert.equal(G.scr,A);assert.equal(A.lay().S.slug,slug);
  await setImmediate();global.gc?.();
}
assert.deepEqual(g.err,[]);
g.resize(1024,768);g.step(420);shot(g,'tablet');
const saved=[];
for (const id of ids) {
  D.open(id,true);D.sh.catchUp();D.pick(4);D.bucket=true;
  const [x,y]=D.big();g.tap(D.ox+x*D.u,D.oy+y*D.u);
  assert.ok(D.sh.ops.at(-1).f,id);
  D.keep();G.Box.flush();saved.push({id,x,y});
}
const other=game({w:430,h:850,hash,store:{...g.store},Image});
for (const {id,x,y} of saved) {
  other.G.playIt(id);other.step(64);
  const sp=other.G.SharkPlay.sp;
  // A fine detail (for example the starfish's smile) can cross the exact
  // centre of an otherwise solid fill. Verify a patch of the rendered sprite.
  const pixels=sp.cv.getContext('2d').getImageData(Math.round((x+60)*sp.k)-10,Math.round((y+60)*sp.k)-10,21,21).data;
  const rgb=Buffer.from(G.COLORS[4].slice(1),'hex');
  let matched=0;
  for(let j=0;j<pixels.length;j+=4) if (pixels[j+3]===255 && rgb.every((v,i)=>v===pixels[j+i])) matched++;
  assert.ok(matched>=110,id+' lost painted region');
  other.G.go(other.G.Gallery,true); await setImmediate();
}
assert.deepEqual(other.err,[]);
console.log('All six sharks passed gallery, bubble game, rotation and saved colour checks.');
