// node tools/lens.mjs — actual phone drawing events and the resulting pixels.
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
  const {x,y,r,rect,px,py,zoom} = loupe;
  assert.ok(zoom > 1 && Math.hypot(x-px,y-py)>r+20, 'finger stays clear');
  assert.ok(rect[0] >= P.x-.01 && rect[1] >= P.y-.01 && rect[2] <= P.x+P.w+.01 && rect[3] <= P.y+P.h+.01);
  for (const b of D.btns) assert.ok(Math.hypot(b.x-x, b.y-y) > r+b.r);
  assert.deepEqual(pixel(Math.floor(x+r+1), Math.floor(y)).slice(0,3), [113,82,213]);
}

D.open('m_kit', true);
g.step(350);
const paw = [[832,520], [850,494], [878,490], [902,510], [875,547], [820,490]];
assert.equal(new Set(paw.map(p => D.sh.area(...p))).size, paw.length, 'each pad and the paw should be separate');
for (const i of [0,4]) {
  const p = spot(...paw[i]);
  g.down(...p); g.step(16); checkLens();
  const {r,w} = D.act.ink, side = 4*Math.sqrt(D.sh.all[r]);
  assert.ok(w < .46*side && w > .34*side, 'medium leaves room for hand colouring');
  assert.ok(w*D.u > 1.5 && w < D.wid*.21);
  assert.ok(D.loupe.zoom > 4 && D.loupe.zoom <= 6, 'magnify the smallest pads further');
  assert.ok(D.loupe.rect[3] <= D.oy+g.G.PICS.m_kit._top*D.u+.01, 'dock above the whole picture on tall phones');
  assert.deepEqual(pixel(D.loupe.x,D.loupe.y), ink(...paw[i]), 'the loupe shows the new dab');
  g.up(...p); g.step(16);
  assert.ok(!D.loupe);
  assert.equal(D.sh.ops.at(-1).w,w);
  assert.ok(D.sh.got[r] > 0 && D.sh.got[r] < D.sh.all[r]*.3, 'a tap cannot finish a paw pad');
  D.size = 2;
  assert.ok(D.paintWidth(r) > w && D.paintWidth(r) < side*.7, 'wide also leaves room on tiny pads');
  D.size = 1;
}
const [x,y] = spot(...paw[4]);
g.down(x,y); g.step(16); checkLens(); assert.ok(!D.part && D.loupe.y < y);
g.step(900); g.move(x-4,y+4); g.step(16);
checkLens(); assert.equal(D.loupe.px,x-4); assert.ok(D.part);
const old = D.loupe;
g.up(x-4,y+4); g.step(16);
assert.ok(!D.loupe);
assert.notDeepEqual(pixel(old.x+old.r+1,old.y).slice(0,3),[113,82,213], 'old rim removed');

tool('bucket');
const blue = D.slots[4]; g.tap(blue.x,blue.y);
const before = D.sh.ops.length;
const first = spot(...paw[1]); g.down(first[0]-20,first[1]+8); g.step(16);
checkLens(); g.move(...first); g.step(16);
assert.equal(D.loupe.px, first[0], 'the bucket can aim immediately');
checkLens(); assert.equal(D.sh.ops.length, before);
g.up(...first); g.step(32); assert.ok(!D.loupe);
const bluePixel = ink(...paw[1]);
assert.equal(bluePixel[3],255);
for (const i of [2,3,5]) assert.equal(ink(...paw[i])[3],0);
const green = D.slots[3]; g.tap(green.x,green.y); g.tap(...spot(...paw[2]));
assert.notDeepEqual(ink(...paw[2]),bluePixel);
assert.deepEqual(ink(...paw[1]),bluePixel);

tool('zoom'); tool('hand');
g.down(340,304); g.move(138,304); g.step(16);
assert.ok(!D.loupe, 'no loupe when panning'); g.up(138,304); g.step(16);
tool('size0');
const fine = spot(...paw[0]); g.down(...fine); g.step(16);
checkLens(); assert.ok(D.act.ink.w <= Math.round(D.wid*.21/D.zoom));
assert.ok(D.act.ink.w < D.sh.ops.find(o => o.r === D.act.ink.r).w);
g.up(...fine); g.step(144); // on-paper tools ignore accidental taps for 120 ms
tool('size2');
g.down(193,286); g.step(16); checkLens();
assert.equal(D.act.ink.w, Math.round(D.wid*1.75/D.zoom));
g.up(193,286); g.step(16);

const rubber = D.slots[8]; g.tap(rubber.x, rubber.y);
g.down(379,70); g.step(16); checkLens(); assert.ok(D.loupe.y > 70);
g.fire('pointercancel',{}); g.step(48); assert.ok(!D.loupe);
g.down(230,220); g.step(16); checkLens();
g.down(180,215,2); g.step(32); assert.ok(!D.loupe);
g.up(180,215,2); g.up(230,220); g.step(16);

function draw(points, pointerType, test) {
  const event = (name,[clientX,clientY]) => {
    g.fire('pointer'+name,{clientX,clientY,pointerType}); g.step(16);
  };
  event('down',points[0]); checkLens(); test(D.act.ink);
  for (const p of points.slice(1)) {
    event('move',p); checkLens(); assert.equal(D.loupe.px,p[0]);
  }
  event('up',points.at(-1)); assert.ok(!D.loupe);
}
D.open('m_zay'); D.pick(4); g.step(350);
draw(D.sh.st[0].runs[0].p.slice(0,5).map(p=>spot(...p)), 'mouse', o => assert.ok(o.guide));
D.open('m_pes'); D.study(3); D.pick(1); g.step(350);
draw([spot(290,90),spot(320,80),spot(370,70)], 'pen', o => assert.equal(o.learn,3));
D.open('z_dyno'); D.pick(3);
for (const s of D.sh.st) D.completeStep(s,true);
D.end(true); g.step(350);
draw([spot(880,297),spot(893,299),spot(902,312),spot(910,325)], 'pen', o => {
  assert.equal(o.fine,1); assert.ok(D.loupe.zoom>4);
});
D.open('n_1'); D.pick(0); g.step(350);
draw([spot(530,200),spot(552,212)], 'touch', o => assert.equal(o.b,0));
assert.deepEqual(g.err,[]);
console.log('Immediate loupe passed for pen, mouse and touch, outlines, details, freehand, night, colouring, bucket, eraser, zoom, pan, cancel and pinch.');
