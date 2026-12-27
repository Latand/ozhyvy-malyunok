// node tools/album.mjs — storage migration, cold/warm previews, editing and eviction.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const A = 'r_kyt', B = 'm_kit', C = 'r_dim', key = id => 'ozhyvy-2:' + id;
const { Box: codec } = game().G;
const old = { t: 1, d: 0, o: [{w: 26, r: 1, c: 5, p: '400 500 414 511'}] };
const draft = codec.pack({ t: 4, d: 0, o: [], q: [{ c: 3, w: 21, p: [400,400,412,410] }], q1: 1 });
const store = { ['ozhyvy-1:' + A]: JSON.stringify(old), [key(B)]: draft };
const g = game({ w: 780, h: 540, store });
const { Box, Draw, Gallery, go, sheetPic, SECT } = g.G;
assert.ok(Box.s[B]._raw && Box.has(B) && Box.finished(B));
assert.deepEqual(Box.get(A).o[0].p, [400, 500, 414, 511]);
const newer = codec.pack({t: 9, d: 0, o: [{w: 21, r: 1, c: 3, p: [400, 400, 412, 410], v2: 1}]});
const read = {result: [{id: B, t: 2, v: newer}, {id: C, t: 9, v: newer}]};
const writes = [];
const open = {result: {transaction: () => ({objectStore: () => ({getAll: () => read, put: v => writes.push(v)})})}};
g.self.indexedDB = {open: () => open};
Box.open(); open.onsuccess(); read.onsuccess(); Box.flush();
assert.equal(Box.pack(Box.s[B]), draft);
assert.ok(Box.s[C]._raw && Box.has(C) && !Box.finished(C));
assert.deepEqual(writes.map(v => v.id).sort(), [B, A].sort());
assert.deepEqual(codec.unpack(writes.find(v => v.id === A).v).o[0].p, [400,500,414,511]);
Box.idb = null;

for (const id of [A, B, C]) {
  Draw.open(id, true);
  assert.equal(Draw.stage, 2);
  const n = Draw.sh.ops.length;
  const pt = k => [Draw.ox + (420 + k * 12) * Draw.u, Draw.oy + 510 * Draw.u];
  Draw.pick(0); g.down(...pt(0)); g.move(...pt(1)); g.up(...pt(2));
  const after = Draw.sh.ops.length;
  assert.ok(after > n);
  Draw.undo(); assert.equal(Draw.sh.ops.length, n);
  Draw.redo(); assert.equal(Draw.sh.ops.length, after);
  Box.flush(); Box.release(id);
  assert.equal(Box.s[id], Draw.rec);
  go(Gallery);
  const saved = store[key(id)];
  assert.equal(Box.unpack(saved).o.length, after);
  assert.ok(sheetPic(id, 180, true).width === 180);
  Box.release(id);
  assert.equal(Box.s[id]._raw, saved);
  assert.equal(Box.pack(Box.get(id)), saved);
  const loaded = game({w:780,h:540,store:{...store}});
  loaded.G.Draw.open(id);
  assert.equal(loaded.G.Draw.stage, 2);
  assert.equal(loaded.G.Draw.sh.ops.length, after);
  assert.equal(loaded.G.Draw.sh.pg.modern === true, id !== A);
  assert.ok(loaded.G.sheetPic(id, 180, true).width === 180);
  assert.deepEqual(loaded.err, []);
}
// Repeated tab changes must not keep the entire album as decoded arrays and canvases.
for (const sect of [...SECT.keys(), 0]) {
  Gallery.sect = sect; Gallery.t0 = -10; g.step(64);
  const allowed = SECT[sect].ids;
  for (const k in Gallery.pics) if (!k.startsWith('tab')) assert.ok(allowed.includes(k.split('|')[0].replace(/^-/, '')));
  for (const id of [A, B, C]) if (!allowed.includes(id)) assert.ok(Box.s[id]._raw);
}
assert.deepEqual(g.err, []);
console.log('Album: old and current saves, migration, undo/redo, eviction, reload and all gallery sections passed.');
