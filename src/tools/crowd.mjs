// node --expose-gc tools/crowd.mjs [pictures] [strokes] [points]
// Exercise the real IndexedDB read callback with synthetic rows, without disk I/O or a browser profile.
import { game } from './fake.mjs';
import assert from 'node:assert/strict';
const [count = 81, strokes = 600, points = 120] = process.argv.slice(2).map(Number);
const g = game(), { Box, Draw, Gallery, House, PICS, modeOf, herOnes, go, sheetPic } = g.G, id = 'r_kyt';
const ids = [id, ...Object.keys(PICS).filter(k => k !== id)].slice(0, count);
const sample = Array.from({length: strokes}, (_, j) => {
  const p = [];
  for (let i = 0; i < points; i++) p.push(110 + j % 300 + i * 4, 250 + (j % 400) + Math.round(Math.sin(i * .28 + j) * 20));
  return { w: 20, c: j % 8, r: 1, p };
});
const record = { t: 42, d: 1, o: sample };
const paint = Box.pack(record), line = Box.pack({ ...record, o: [{k: 1}, ...sample] });
const rows = ids.map(k => ({ id: k, t: record.t, v: modeOf(k) === 'paint' ? paint : line }));
const read = { result: rows }, db = { transaction: () => ({ objectStore: () => ({ getAll: () => read }) }) };
const open = { result: db };
g.self.indexedDB = { open: () => open };
Box.open(); open.onsuccess();
const heap = () => { global.gc?.(); return process.memoryUsage().heapUsed; };
let decoded = 0;
const unpack = Box.unpack;
Box.unpack = s => { decoded++; return unpack(s); };
const mem = heap();
const t = performance.now();
read.onsuccess();
const friends = herOnes(id);
const restore = performance.now() - t;
assert.equal(ids.length, Object.keys(Box.s).length);
assert.ok(ids.every(k => Box.has(k)));
assert.equal(friends.length, ids.filter(k => k !== id && PICS[k].eyes?.length).length);
const mb = (heap() - mem) / 1048576;
console.log({ pictures: ids.length, strokes, points, unpackedAtStartup: decoded, restoreMs: +restore.toFixed(2), additionalHeapMB: +mb.toFixed(2) });
Box.idb = null;
Draw.open(id);
const ready = () => !Draw.sh.todo && !Draw.nx;
for (let i = 0; i < 2000 && !ready(); i++) g.step(16);
assert.ok(ready());
assert.equal(Draw.sh.ops.length, strokes);
assert.deepEqual(Draw.sh.ops[strokes - 1].p, sample[strokes - 1].p);
g.step(1600);
const frame = [], move = [];
for (let k = 0; k < 30; k++) {
  Draw.pick(k % 8);
  const pt = i => [Draw.ox + (350 + i * 9) * Draw.u, Draw.oy + (400 + k * 4 + 35 * Math.sin(i * .65)) * Draw.u];
  g.down(...pt(0));
  for (let i = 1; i <= 32; i += 4) {
    const start = performance.now();
    for (let j = 0; j < 4; j++) g.move(...pt(i + j));
    const end = performance.now();
    move.push(end - start);
    g.step(16);
    frame.push(performance.now() - end);
  }
  g.up(...pt(32)); g.step(16);
}
Draw.keep(); Box.flush();
const p95 = a => +a.sort((a, b) => a - b)[Math.floor(a.length * .95)].toFixed(2);
console.log({ savedStrokes: Draw.sh.ops.length, unpackedAfterDrawing: decoded, move4PointsP95ms: p95(move), frameP95ms: p95(frame) });
assert.ok(Draw.sh.ops.length >= strokes + 30);
assert.equal(Box.unpack(g.store['ozhyvy-2:' + id]).o.length, Draw.sh.ops.length);
const n = Draw.sh.ops.length;
const coverage = Draw.sh.got.slice();
go(Gallery);
const t0 = performance.now();
const pic = sheetPic(id, 256);
assert.equal(pic.width, 256);
const preview = performance.now() - t0;
const t1 = performance.now();
Draw.open(id);
console.log({ previewMs: +preview.toFixed(2), reopenMs: +(performance.now() - t1).toFixed(2) });
assert.equal(Draw.sh.ops.length, n);
assert.deepEqual(Draw.sh.got, coverage);
go(Gallery);
if (Box.release) {
  // Leaving a section may evict thumbnails and decoded arrays, never an edit.
  Box.release(id);
  assert.ok(Box.s[id]._raw);
  assert.equal(Box.get(id).o.length, n);
  const before = decoded;
  House.id = 'm_dim'; House.who = 0; House.holes = [{h:80}];
  assert.ok(House.guest().id);
  assert.ok(decoded - before <= 3);
}
for (const row of rows.slice(1)) {
  assert.equal(Box.pack(Box.get(row.id)), row.v);
  Box.release?.(row.id);
}
assert.equal(g.err.length, 0);
