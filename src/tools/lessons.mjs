// Real pointer routing, Skia rendering and cold replay of free drawings.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const g = game({w:390,h:730}), { G } = g, D = G.Draw;
const spot = ([x,y]) => [D.ox+x*D.u, D.oy+y*D.u];
const tap = name => {
  const b = G.scr.btns.find(v => v.id === name);
  assert.ok(b, 'missing '+ name);
  g.down(b.x,b.y); g.up(b.x,b.y); g.step(32);
};
const study = i => { tap('lessons'); tap('study'+i); };
const drag = pts => { g.drag(pts.map(spot),8); g.step(32); };

// A wobbly tap inside the same gallery tile is still a selection.
g.step(650);
g.down(299,123); g.move(316,149); g.up(316,149); g.step(208);
assert.ok(G.scr === G.Chooser);
tap('brush'); assert.equal(D.stage,2); assert.equal(D.id,'m_kit');
study(1); assert.equal(D.stage,0); assert.equal(D.lesson,1);
assert.equal(D.sh.ops.length,0);
study(2); assert.equal(D.lesson,2);
const path = D.sh.st[0].runs[0].p;
drag(path.slice(0,12));
const o = D.sh.ops[0];
assert.equal(o.learn,2); assert.ok(o.guide && o.a);
tap('undo'); assert.equal(D.sh.ops.length,0);
study(0); assert.equal(D.lesson,0);
study(5); assert.equal(D.sh.ops[0].k,2);
study(4); assert.ok(D.peek>G.T+3.8);
tap('peek'); assert.ok(D.peek<G.T);
tap('peek'); assert.ok(D.peek>G.T+3.8);
drag([[430,420],[480,450],[550,490]]);
assert.equal(D.sh.ops[0].learn,4);
assert.ok(!D.sh.ops[0].guide && !D.peek);
tap('undo'); study(3); assert.ok(!D.exampleSide);
tap('sample'); assert.ok(D.exampleSide);
tap('peek');

// A hand-drawn square is playable and fillable without any of the cat's features.
drag([[300,300],[310,300],[690,300],[700,300],[700,310],[700,690],
      [700,700],[690,700],[310,700],[300,700],[300,690],[300,310],[300,300]]);
assert.equal(D.sh.ops[0].learn,3);
assert.ok(D.sh.st.every(s=>D.sh.share(s)===0));
g.step(128); tap('brush'); assert.equal(D.sh.ops.at(-1).k,4);
assert.equal(G.regions(D.sh.pg).n,2);
tap('bucket'); g.tap(...spot([500,500])); assert.ok(D.sh.ops.at(-1).f);
tap('undo'); assert.equal(D.sh.ops.at(-1).k,4);
tap('redo'); assert.ok(D.sh.ops.at(-1).f);
tap('size0'); drag([[420,420],[480,440],[590,460]]);
assert.ok(D.sh.ops.at(-1).r);
D.keep(); G.Box.flush();
const cold = game({w:900,h:620,store:{ ...g.store }}), d = cold.G.Draw;
d.open('m_kit'); cold.step(64);
assert.equal(d.lesson,3); assert.equal(d.stage,2); assert.equal(cold.G.regions(d.sh.pg).n,2);
d.undo(); d.redo(); assert.equal(d.lesson,3);
cold.G.playIt('m_kit'); cold.step(48);
const actor = cold.G.Catch.sp;
assert.equal(actor.eyes.length,0);
assert.ok(actor.w>360 && actor.w<500 && actor.h>360 && actor.h<500);
assert.deepEqual(cold.err,[]);

for (const gap of [5,24,80]) {
  D.open('m_zay'); D.study(3);
  const s = D.sh;
  s.play([{c:0,w:20,learn:3,p:[500,240,300,240,250,240,250,700,250,740,770,740,770,700,770,240,734,240,520+gap,240]}]);
  D.colour(); g.step(32); tap('bucket');
  g.tap(...spot([70,70])); assert.ok(!D.spill);
  g.tap(...spot([500,500]));
  if (gap === 5) {
    assert.ok(D.sh.ops.at(-1).f && !D.spill);
  } else {
    assert.equal(D.sh.ops.length,2); assert.equal(D.spill.large,gap===80);
    assert.equal(!!D.spill.tint,gap===80);
    tap('mend'); assert.equal(D.stage,0); assert.ok(D.spill);
    drag([[495,240],[516,240],[521+gap,240]]);
    g.step(128); tap('brush'); tap('bucket'); g.tap(...spot([500,500])); assert.ok(D.sh.ops.at(-1).f);
  }
  D.fresh();
}
// The two sides of an open line across the whole sheet are both background.
D.study(4);
D.sh.play([{c:0,w:20,learn:4,p:[500,0,500,500,500,1000]},
           {c:1,w:20,learn:4,p:[160,320,160,500,160,510,330,510,330,500,330,320]}]);
D.colour(); g.step(32); tap('bucket');
assert.equal(G.regions(D.sh.pg).n,1);
for (const pt of [[220,670],[700,530]]) {
  g.tap(...spot(pt)); assert.ok(!D.spill && !D.sh.ops.at(-1).f);
}
g.tap(...spot([240,410])); assert.ok(D.spill?.large && !D.sh.ops.at(-1).f);
assert.deepEqual(g.err,[]);
console.log('Gallery, chooser, six lesson options, help, free drawing, brush, cold play, gaps and repairs passed.');
