// node tools/boundary.mjs — one touch stays in its first enclosed region.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const g = game({w:390, h:730}), D = g.G.Draw;
const spot = ([x,y]) => [D.ox+x*D.u, D.oy+y*D.u];
const pixel = ([x,y]) => {
  const s = D.sh;
  return [...s.layer().getImageData((x-s.box.x)*s.k, (y-s.box.y)*s.k, 1,1).data];
};
const outside = [71,62];

function cross(start, other) {
  const [x,y] = other;
  g.down(...spot(start));
  assert.equal(D.act.ink.r, D.sh.area(...start), 'the finger chooses the initial region');
  if (D.pat) assert.equal(D.act.ink.pat, D.pat);
  g.move(...spot(other));
  // Spend over 90 screen pixels inside the neighbour, then leave the picture.
  for (const dx of [-50,50,-50,50,-50,0]) g.move(...spot([x+dx,y]));
  g.step(16);
  g.move(...spot(outside)); g.move(...spot([80,72])); g.step(16);
  g.move(...spot(start)); g.up(...spot(start)); g.step(32);
}

function check(start, other) {
  const s = D.sh, r = s.area(...start);
  assert.ok(pixel(start)[3] > 0, 'no ink at start');
  assert.equal(pixel(other)[3],0,'paint leaked inside neighbour');
  assert.equal(pixel(outside)[3],0,'paint leaked onto paper');
  assert.ok(s.got[r] > 0);
  assert.ok(s.got.every((v,i) => !v || i===r), 'area coverage leaked');
  assert.ok(s.grid.every((v,i) => !(v || s.fx[i]) || s.lab[i]===r), 'grid or effects leaked');
  assert.ok(s.ops.every(o => o.k || (o.r ?? o.f)===r), 'stroke changed area');
}

for (const [id, start, size, pattern] of [
  ['m_kit',[850,494],1,0], // tiny toe pad
  ['m_kit',[540,460],2,0], // just inside a border
  ['m_kit',[875,547],0,0],
  ['r_kyt',[245,243],2,0], // ready-made colouring page
  ['r_kyt',[684,410],1,0], // narrow shape beside a larger neighbour
  ['r_kyt',[245,243],1,3]
]) {
  D.open(id,true); g.step(32); D.size=size; D.pat=pattern; D.pick(6);
  const other = D.big().slice(0,2), s = D.sh, bg = g.G.regions(s.pg).bg;
  assert.equal(s.area(...outside),bg);
  assert.equal(new Set([bg,s.area(...start),s.area(...other)]).size,3);
  cross(start, other); check(start, other);
  D.undo(); assert.equal(pixel(start)[3],0); assert.ok(!D.sh.grid.some(Boolean));
  D.redo(); check(start, other);
  D.undo();
}

// Lifting releases the lock. The eraser must respect the new stroke's area too.
D.open('m_kit',true); g.step(32); D.size=1; D.pat=0; D.pick(6);
const toe = [850,494], head = [512,282];
cross(toe,head);
D.pick(4); g.tap(...spot(head));
const blue = pixel(head), r = D.sh.area(...head), count = D.sh.got[r];
assert.ok(blue[3] && count);
D.pick(8); cross(toe,head);
const erased = () => {
  assert.equal(pixel(toe)[3],0);
  assert.deepEqual(pixel(head),blue);
  assert.equal(D.sh.got[r],count);
};
erased(); D.undo(); assert.ok(pixel(toe)[3]); D.redo(); erased();
assert.deepEqual(g.err,[]);
console.log('Region lock, border starts, release, sizes, pattern, eraser and undo/redo passed.');
