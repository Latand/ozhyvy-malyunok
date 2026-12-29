// node tools/tapfill.mjs — short taps with the widest brush on a phone.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const g = game({w:390,h:730}), {Draw:D,Box,Sheet,regions} = g.G;
D.open('m_kit',true); g.step(352);
const s = D.sh, pad = [875,547], edge = [873,529], toe = [832,520];
const spot = ([x,y]) => [D.ox+x*D.u,D.oy+y*D.u];
const ink = ([x,y], sh=s) => [...sh.layer().getImageData((x-sh.box.x)*sh.k,(y-sh.box.y)*sh.k,1,1).data];
const press = id => {
  const b = typeof id === 'number' ? D.slots[id] : D.btns.find(b => b.id === id);
  assert.ok(b && !b.off, String(id));
  g.tap(b.x,b.y);
};

// A swipe that returns to its starting point is still a stroke.
function manual(q, drag=false) {
  const n = s.ops.length, r = s.area(...q), [x,y] = spot(q);
  if (drag) g.drag([[x,y],[x-8,y],[x,y]],32);
  else g.tap(x,y);
  g.step(32);
  assert.equal(s.ops.length,n+1);
  const o = s.ops.at(-1);
  assert.equal(o.f,undefined);
  assert.equal(o.r,r);
  assert.ok(o.p.length >= (drag ? 6 : 2));
  assert.ok(s.got[r] > 0 && s.got[r] < s.all[r]);
  press('undo'); g.step(64);
  assert.equal(s.ops.length,n);
}
for (const size of [0,1,2]) {
  press('size'+size); assert.equal(D.size,size);
  manual(pad,size===2);
}
const paper = [50,520], face = [512,282];
assert.equal(s.area(...paper),regions(s.pg).bg);
assert.notEqual(s.area(...face),regions(s.pg).bg);
manual(paper); manual(face);
// A tiny curved segment belongs to the stroke. A hold is not a tap.
const at = spot(pad);
g.down(...at); g.step(560); g.up(...at); g.step(32);
assert.ok(s.ops.at(-1).p && !s.ops.at(-1).bkg);
press('undo'); g.step(96);

function fill(q) {
  const r = s.area(...q), xy = spot(q), n = s.ops.length, history = D.past.length;
  assert.ok(D.size===2 && !D.rub && !D.bucket);
  g.down(...xy); g.step(16);
  assert.ok(D.loupe?.zoom > 1, 'loupe visible on first frame');
  const {x,y} = D.loupe;
  const preview = [...g.main.getContext('2d').getImageData(x,y,1,1).data];
  g.step(64);
  assert.ok(!s.ops.slice(n).some(o => o.f !== undefined), 'no fill before release');
  g.up(...xy);
  assert.equal(s.ops.length,n+1);
  assert.equal(D.past.length,history+1,'one undo step per tap');
  const op = s.ops.at(-1);
  assert.equal(op.f,r,'a short tap fills this pad');
  assert.equal(op.bkg,1);
  assert.equal(op.p,undefined);
  assert.equal(op.c,D.hue());
  assert.equal(s.got[r],s.all[r]);
  g.step(32);
  assert.equal(ink(q)[3],255);
  if (!D.pat && !D.br) assert.deepEqual(preview,ink(q),'first loupe frame shows the chosen colour');
  for (const p of [[850,494],[878,490],[902,510],[820,490]]) {
    assert.equal(s.got[s.area(...p)],0);
    assert.equal(ink(p)[3],0);
  }
  return ink(q);
}

const screen = p => [...g.main.getContext('2d').getImageData(...spot(p),1,1).data];
const neighbour = [850,494], blank = screen(neighbour);
const first = fill(pad);
g.step(96);
assert.ok(D.loupe?.confirm && D.loupe.zoom>4);
assert.notDeepEqual(screen(pad),first,'the filled pad lights up');
assert.deepEqual(screen(neighbour),blank,'no flash outside the pad');
assert.deepEqual(ink(pad),first,'the effect is never written to the paint');
g.step(540);
assert.ok(!D.loupe && !D.glint);
assert.deepEqual(screen(pad),first,'the original colour returns');
assert.deepEqual(ink(edge),first); // beyond the ordinary brush dab
assert.equal(ink(toe)[3],0);
press(4);
const blue = fill(pad), count = s.ops.length;
assert.notDeepEqual(blue,first); assert.deepEqual(ink(edge),blue);
press('undo'); assert.equal(s.ops.length,count-1); assert.deepEqual(ink(edge),first);
press('redo'); assert.equal(s.ops.length,count); assert.deepEqual(ink(edge),blue);
assert.deepEqual(fill(toe),blue);
press('undo'); assert.equal(ink(toe)[3],0); assert.deepEqual(ink(pad),blue);
press('patterns'); press('pattern3');
const patterned = fill(toe);
assert.equal(s.ops.at(-1).pat,3); assert.deepEqual(ink(pad),blue);
g.step(800); assert.ok(!D.loupe);

D.keep(); Box.flush();
const saved = Box.unpack(g.store['ozhyvy-2:m_kit']).o;
assert.equal(saved.length,count+1);
assert.equal(saved.at(-1).pat,3);
const fresh = new Sheet(D.id,s.k,s.box,s.pt);
fresh.load(saved).catchUp();
assert.deepEqual(ink(edge,fresh),blue); assert.deepEqual(ink(toe,fresh),patterned);
fresh.free();

press('patterns'); press('pattern0');
// The selected brush is retained, including the rainbow on a tiny pad.
for(let i=1;i<14;i++){
  const slot = D.bs[i]; g.tap(slot.x,slot.y);
  assert.equal(D.br,i);
  fill(pad);
  assert.ok(s.ops.at(-1).stamp && s.ops.at(-1).t===i);
  if (i===5) assert.notDeepEqual(ink([868,542]),ink([885,549]));
  assert.deepEqual(ink(toe),patterned);
}
const stamped = new Sheet(D.id,s.k,s.box,s.pt);
stamped.load(Box.unpack(Box.pack({o:s.ops})).o).catchUp();
assert.deepEqual(ink(pad,stamped),ink(pad));
stamped.free();
press(8);
assert.ok(D.rub); g.tap(...spot(pad));
assert.equal(s.ops.at(-1).e,1); assert.equal(ink(pad)[3],0); assert.deepEqual(ink(toe),patterned);
press(2); assert.ok(!D.rub && D.size===2);
const [x,y] = spot(pad), n = s.ops.length;
g.down(x,y); g.step(80); g.fire('pointercancel',{}); g.step(32);
assert.ok(!s.ops.slice(n).some(o => o.f !== undefined));
assert.equal(ink(edge)[3],0);
const before = s.ops.length;
g.down(x,y); g.step(16); g.down(x-70,y,2); g.move(x-140,y,2); g.step(16);
g.up(x-140,y,2); g.up(x,y); g.step(32);
assert.ok(D.zoom > 1 && !D.loupe);
assert.equal(s.ops.length,before); assert.equal(ink(edge)[3],0);
assert.deepEqual(g.err,[]);
console.log('Tiny brush fills, recolouring, history, pattern replay, manual strokes, eraser, cancel and pinch passed.');
