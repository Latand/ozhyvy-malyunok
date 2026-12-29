// node tools/colour.mjs — exercise real pointer routing, including two fingers.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const g = game({w: 390, h: 780}), { G } = g, D = G.Draw, id = 'm_zay';
const spot = ([x,y]) => [D.ox + D.u*x, D.oy + D.u*y];
const btn = name => {
  const b = G.scr.btns.find(b => b.id === name);
  assert.ok(b && !b.off, 'missing ' + name);
  return b;
};
const tap = name => { const b = btn(name); g.down(b.x,b.y); g.up(b.x,b.y); g.step(32); };
const gesture = () => {
  g.down(190,380,1); g.down(260,380,2); g.move(325,380,2);
  g.up(325,380,2); g.up(190,380,1); g.step(32);
};
const choose = name => {
  G.Chooser.open(id); g.step(560);
  assert.deepEqual(G.scr.btns.map(b=>b.id), ['joy','pen','brush','garden']);
  tap(name);
};

// One skip is a single undo step, including after a reload.
choose('pen');
assert.equal(D.stage,0);
tap('skip');
assert.equal(D.sh.st.filter(s=>s.done).length,1);
const ns = D.sh.ops.length;
tap('undo'); assert.equal(D.sh.ops.length,0);
tap('redo'); assert.equal(D.sh.ops.length,ns);
tap('brush'); assert.equal(D.stage,2);
assert.equal(D.sh.ops.at(-1).k,3);
D.keep(); G.Box.flush();
const loaded = game({w:844,h:390,store:{ ...g.store }}), d = loaded.G.Draw;
d.open(id); d.undo(); assert.equal(d.stage,0); assert.equal(d.sh.ops.length,ns);
d.undo(); assert.equal(d.sh.ops.length,0); d.redo(); d.redo(); assert.equal(d.stage,2);
assert.deepEqual(loaded.err,[]);
tap('undo'); tap('undo'); tap('x');

// A fresh template can be used immediately, with no trace completion credit.
choose('brush'); assert.equal(D.stage,2);
assert.equal(D.sh.ops[0].k,2); assert.equal(D.rec.d,0);
tap('bucket'); assert.ok(D.bucket);
const [x,y] = D.big(), [X,Y] = spot([x,y]), r = D.sh.area(x,y);
const pixel = () => {
  const s = D.sh;
  return [...s.layer().getImageData((x-s.box.x)*s.k,(y-s.box.y)*s.k,1,1).data];
};
g.tap(...spot([12,12])); assert.equal(D.sh.ops.length,1);
g.tap(X,Y); const pink = pixel(); assert.equal(pink[3],255);
const blue = D.slots[4]; g.tap(blue.x, blue.y); assert.ok(D.bucket);
g.tap(X,Y); const changed = pixel(); assert.notDeepEqual(changed,pink);
tap('undo'); assert.deepEqual(pixel(),pink); tap('redo'); assert.deepEqual(pixel(),changed);
assert.equal(D.rec.d,0);
gesture(); assert.equal(D.sh.ops.length,3); assert.ok(D.zoom > 1.8);
tap('hand'); const origin = D.ox;
g.drag([[200,400],[230,400]]); assert.notEqual(D.ox,origin); assert.equal(D.sh.ops.length,3);
tap('size0'); assert.ok(!D.bucket && !D.dragPaper);
D.zoomAt(1,200,400); g.step(16);
tap('zoom'); tap('zoom'); assert.equal(D.zoom,4);
tap('less'); assert.equal(D.zoom,1);
tap('undo'); const ns2 = D.sh.ops.length;
gesture(); assert.equal(D.sh.ops.length,ns2); assert.ok(D.next2.length);
tap('redo'); assert.deepEqual(pixel(),changed);
D.zoomAt(1,200,400); D.zoomAt(4,X,Y);
g.drag([spot([x,y]),spot([x+4,y]),spot([x+8,y+2])]); g.step(160);
const last = D.sh.ops.at(-1);
assert.equal(last.r,r); assert.ok(last.w <= 8); assert.ok(last.p.length >= 4);
assert.equal(D.sh.ops.length,4);
tap('x'); choose('pen'); assert.equal(D.stage,0);
tap('undo'); assert.equal(D.stage,2); assert.equal(D.sh.ops.length,4);
assert.deepEqual(D.sh.ops.at(-1).p,last.p);

// Switching after a few points preserves the original path, including after undo.
D.open('m_kit'); g.step(32);
const points = D.sh.st[0].runs[0].p.slice(0,7).map(spot);
g.drag(points); g.step(160); const line = D.sh.ops[0];
assert.ok(line.guide); const raw = line.p.slice();
tap('brush'); assert.equal(D.stage,2); assert.deepEqual(D.sh.ops[0].p,raw);
tap('undo'); assert.equal(D.stage,0); assert.deepEqual(D.sh.ops[0].p,raw);
tap('redo'); assert.equal(D.stage,2);
G.Chooser.open('r_kyt'); g.step(520);
assert.deepEqual(G.scr.btns.map(b=>b.id),['joy','pen','brush','garden']);
tap('brush'); assert.equal(D.stage,2); tap('bucket');
g.tap(...spot(D.big())); assert.ok(D.sh.ops.at(-1).v2);
tap('joy'); assert.notEqual(G.scr,D);
assert.deepEqual(g.err,[]);
console.log('Chooser, skip, ready and partial outlines, fill and recolour, fine tip, pinch, pan, history, restore and play passed.');

// Touch and lift on a cold picture without waiting for it to render.
const cold = game({w: 768, h: 1024}), C = cold.G.Draw;
const history = Array.from({ length: 130 }, () => ({c:1, r:1, v2:1, w:11, p:[13,13,18,18]}));
cold.G.Box.s.r_kyt = {t:99, d:0, o:history};
C.open('r_kyt'); assert.ok(C.sh.todo);
cold.down(452,540); cold.move(506,561); cold.up(506,561);
assert.equal(C.waiting.length,1);
for (let i=0; i<80 && C.sh.todo; i++) C.paints();
C.resumeInk(); assert.equal(C.waiting.length,0);
assert.ok(C.sh.ops.length > history.length && C.sh.ops[history.length].p.length >= 4);
assert.ok(!C.act); assert.deepEqual(cold.err,[]);
console.log('First stroke during deferred replay retained.');
