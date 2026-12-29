// Exercise the four real chooser buttons for every picture, including
// scenery and the original fourteen colouring-only records.
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {game} from './fake.mjs';

const g=game({w:600,h:400}),{G}=g,{SECT,PICS,Chooser:C,Gallery:A,Draw:D}=G;
const ids=SECT.flatMap(s=>s.ids);
assert.deepEqual([...ids].sort(),Object.keys(PICS).sort());
assert.equal(SECT.find(s=>s.name==='люди').ids.length,8);
function choose(id,button) {
  C.open(id); C.t0=G.T-1;g.step(16);
  assert.deepEqual(C.btns.map(b=>b.id),['joy','pen','brush','garden'],id);
  const {x,y}=C.btns.find(b=>b.id===button);
  assert.ok(x>0 && x<G.W && y>0 && y<G.H);
  g.down(x,y);g.up(x,y);
}
let total=0;
for(const [i,section] of SECT.entries()) {
  A.sect=i;
  for(const id of section.ids) {
    choose(id,'pen');
    assert.ok(G.scr===D && D.stage===0 && D.sh.st.length>0,id);
    D.skipStep();assert.ok(D.sh.st.some(s=>s.done),id);
    D.undo();assert.equal(D.sh.ops.length,0);
    choose(id,'brush');
    assert.ok(G.scr===D && D.stage===2 && D.sh.pg && D.sh.ops[0].k===2,id);
    D.sh.catchUp(); D.bucket=true; D.pick(3);
    const [x,y]=D.big(),point=[D.ox+x*D.u,D.oy+y*D.u];
    g.down(...point);g.up(...point);
    assert.ok(D.sh.ops.at(-1).f,id);
    choose(id,'joy');
    assert.ok([G.Catch,G.House,G.Horizon,G.RiverPlay,G.MagicPlay,G.VolleyPlay,G.MuseumPlay,G.SharkPlay].includes(G.scr) && G.scr.id===id,id);
    g.step(16);
    assert.deepEqual(g.err,[]);
    G.go(A,true);
    choose(id,'garden');
    assert.ok(G.scr===G.Garden && G.Garden.id===id,id);
    g.step(32);
    assert.deepEqual(g.err,[]);
    G.go(A,true);total++;
    if(total%3===0){await setImmediate();global.gc?.();}
  }
}
console.log(total,'pictures in',SECT.length,'sections passed pen, brush, fill, play and garden.');
