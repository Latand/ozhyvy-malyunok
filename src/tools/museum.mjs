// Check the two section links, every quiz, the eye overlay and a painted comparison.
import assert from 'node:assert/strict';
import { Image } from '@napi-rs/canvas';
import { game } from './fake.mjs';
import { setImmediate } from 'node:timers/promises';
const {SHOTS} = process.env;
for (const [w,h] of [[390,844],[844,390],[1024,710],[320,570]]) {
  const g=game({w,h,Image,hash:'#museum'}), {G}=g, A=G.Gallery, D=G.Draw, M=G.MuseumPlay;
  const shot = name => { if(SHOTS)g.shot(SHOTS+'/art'+w+'-'+name+'.png'); };
  function tap(id) {
    const b=G.scr.btns.find(b=>b.id===id);
    assert.ok(b,id);g.tap(b.x,b.y);
  }
  assert.equal(A.lay().S.slug,'museum');
  g.step(700); shot('gallery');
  const id='a_starry';
  D.open(id,true);g.step(520);D.sh.catchUp();g.step(80);shot('draw');
  D.bucket=true;D.pick(3);
  const [x,y]=D.big(); g.tap(D.ox+x*D.u,D.oy+y*D.u);g.step(300);
  const before=JSON.stringify(D.sh.ops,(k,v)=>k.startsWith('_')?undefined:v);
  assert.ok(D.sh.ops.at(-1).f);
  tap('peek'); g.step(180);
  await setImmediate(); g.step(100);shot('peek');
  assert.equal(D.menu,'museum');
  const ref=D.reference;
  g.tap(ref.x+ref.w*.45,ref.y+ref.h*.36);g.step(100);
  assert.equal(D.sel,9); assert.match(D.cust,/^#[a-f0-9]{6}$/);
  tap('peek');g.step(120); tap('pigment0');g.step(80);
  assert.equal(D.cust,M.works[id].samples[0]);
  assert.equal(D.menu,false);
  assert.equal(JSON.stringify(D.sh.ops,(k,v)=>k.startsWith('_')?undefined:v),before);
  G.go(A);G.playIt(id);g.step(320);
  const seen=new Set();
  for (let j=0;j<M.order.length;j++) {
    assert.equal(G.scr,M);assert.equal(M.answered,false);
    assert.equal(new Set(M.options).size,4);
    seen.add(M.target);
    await setImmediate();g.step(130);
    if(!j)shot('quiz');
    for(const b of M.btns) assert.ok(b.x>0 && b.x<w && b.y>0 && b.y<h);
    tap(M.options.find(v=>v!==M.target));g.step(16);
    assert.equal(M.misses.size,1);assert.equal(M.answered,false);
    tap(M.target);g.step(450);
    assert.ok(M.answered && M.mine.width>100);
    if(!j){assert.ok(M.own); shot('won');}
    if(M.target==='a_pearl')shot('pearl');
    tap('next');g.step(16);
  }
  assert.equal(seen.size,M.order.length);
  for(const a of Object.values(M.works))assert.ok(a.im.complete && a.im.width,'embedded reference');
  g.btn(0);g.step(320);assert.equal(G.scr,A);
  assert.deepEqual(g.err,[]);
  const q=game({w,h,hash:'#kartyny'});q.step(740);const B=q.G.Gallery;
  assert.equal(B.lay().S.slug,'kartyny');if(SHOTS)q.shot(SHOTS+'/art'+w+'-paintings.png');
  for(const [id,scene] of [['p_river','RiverPlay'],['p_magic','MagicPlay'],['p_volley','VolleyPlay']]){
    q.G.playIt(id);q.step(400);assert.equal(q.G.scr,q.G[scene]);q.tap(w*.4,h*.6);q.step(250);
    q.btn(0); q.step(96);assert.equal(q.G.scr,B);
  }
  assert.deepEqual(q.err,[]);
  console.log(w,h,'all seven paintings OK');
}
