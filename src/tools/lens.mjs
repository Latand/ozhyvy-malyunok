// node tools/lens.mjs — phone touch sequence, including hidden and restored overlays.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const g = game({w:390, h:730}), D = g.G.Draw;
const spot = (x,y) => [D.ox + D.u*x, D.oy + D.u*y];
const tool = id => {
  const b = D.btns.find(b => b.id === id);
  assert.ok(b, id); g.tap(b.x,b.y);
};
const pixel = (x,y) => [...g.main.getContext('2d').getImageData(x,y,1,1).data];
const ink = (x,y) => {
  const s = D.sh;
  return [...s.layer().getImageData((x-s.box.x)*s.k,(y-s.box.y)*s.k,1,1).data];
};
function checkLens() {
  const {P, loupe} = D;
  assert.ok(loupe);
  const {x,y,r,rect} = loupe;
  assert.ok(rect[0] >= P.x-.01 && rect[1] >= P.y-.01 && rect[2] <= P.x+P.w+.01 && rect[3] <= P.y+P.h+.01);
  for (const b of D.btns) assert.ok(Math.hypot(b.x-x, b.y-y) > r+b.r);
  assert.deepEqual(pixel(Math.floor(x+r+1), Math.floor(y)).slice(0,3), [113,82,213]);
}

D.open('m_kit', true);
g.step(350);
const paw = [[832,520], [850,494], [878,490], [902,510], [875,547], [820,490]];
assert.equal(new Set(paw.map(p => D.sh.area(...p))).size, paw.length, 'each pad and the paw should be separate');
const [x,y] = spot(...paw[4]);
g.down(x,y); g.step(108);
assert.ok(!D.loupe, 'quick taps do not flash');
const width = D.act.ink.w;
assert.ok(width < D.wid * .6 && width > D.wid * .21);
g.step(140); checkLens(); assert.ok(!D.part && D.loupe.y < y);
g.step(730); g.move(x-4,y+4); g.step(64);
checkLens(); assert.equal(D.loupe.px,x-4); assert.ok(D.part);
const old = D.loupe;
g.up(x-4,y+4); g.step(180);
assert.ok(!D.loupe);
assert.notDeepEqual(pixel(old.x+old.r+1,old.y).slice(0,3),[113,82,213], 'old rim removed');
assert.equal(D.sh.ops.find(o => o.r !== undefined).w, width);

tool('bucket');
const blue = D.slots[4]; g.tap(blue.x,blue.y);
const before = D.sh.ops.length;
const first = spot(...paw[1]); g.down(first[0]-20,first[1]+8); g.step(256);
checkLens(); g.move(...first); g.step(48);
assert.equal(D.loupe.px, first[0], 'hold and adjust the bucket before releasing');
checkLens(); assert.equal(D.sh.ops.length, before);
g.up(...first); g.step(32); assert.ok(!D.loupe);
const bluePixel = ink(...paw[1]);
assert.equal(bluePixel[3],255);
for (const i of [0,2,3,5]) assert.equal(ink(...paw[i])[3],0);
const green = D.slots[3]; g.tap(green.x,green.y); g.tap(...spot(...paw[2]));
assert.notDeepEqual(ink(...paw[2]),bluePixel);
assert.deepEqual(ink(...paw[1]),bluePixel);

tool('zoom'); tool('hand');
g.drag([[340,304],[270,304],[175,304],[138,304]]); g.step(48);
tool('size0');
const fine = spot(...paw[0]); g.down(...fine); g.step(256);
checkLens(); assert.equal(D.act.ink.w, Math.round(D.wid*.21/D.zoom));
g.up(...fine); g.step(160);
tool('size2');
g.down(193,286); g.step(300); assert.ok(!D.loupe);
assert.equal(D.act.ink.w, Math.round(D.wid*1.75/D.zoom));
g.up(193,286); g.step(160);

const rubber = D.slots[8]; g.tap(rubber.x, rubber.y);
g.down(379,70); g.step(256); checkLens(); assert.ok(D.loupe.y > 70);
g.fire('pointercancel',{}); g.step(48); assert.ok(!D.loupe);
g.down(230,220); g.step(256); checkLens();
g.down(180,215,2); g.step(32); assert.ok(!D.loupe);
g.up(180,215,2); g.up(230,220); g.step(160);
assert.deepEqual(g.err,[]);
console.log('Phone loupe, adaptive width, pad separation, colour change, zoom, pan, eraser, cancel and pinch passed.');
