// node tools/sweep.mjs [id ...] — play all traceable pictures, save, reload on a phone.
// PHONE=1 node tools/sweep.mjs reverses the two screens.
// Use the draw screen's actual touch handlers. Fast-forward decorative animations.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const phone = { w: 390, h: 700 }, tablet = { w: 1024, h: 700 };
const [first, second] = process.env.PHONE === '1' ? [phone, tablet] : [tablet, phone];
const g = game(first), { G } = g, D = G.Draw;
g.step(32);
const ids = process.argv.length > 2 ? process.argv.slice(2)
  : Object.keys(G.PICS).filter(id => G.modeOf(id) !== 'paint');
const saved = new Map(), failures = [];
let steps = 0, strokes = 0;
const finger = (x, y) => ({ x: D.ox + x * D.u, y: D.oy + y * D.u, type: 'touch', alone: true, t: G.T });
function draw(run) {
  const path = run.p.map(([x, y], j) => finger(x + 9 * Math.sin(j * .7), y + 9 * Math.cos(j * .5)));
  const p = path[0];
  D.down(p);
  assert.ok(p.ink, 'stroke did not start on the sheet');
  for (let j = 1; j < path.length; j += 4) {
    const batch = path.slice(j, j + 4);
    Object.assign(p, batch.at(-1)); D.move(p, batch);
  }
  D.up(p); strokes++;
}

function finish() {
  D.settle();
  // Resolve animated patches before their dependent end-of-tracing job.
  D.jobs = D.jobs.filter(job => !job(1));
  D.jobs = D.jobs.filter(job => !job());
  D.sh.catchUp();
}
function pixel(sh, x, y) {
  const dx = Math.floor((x - sh.box.x) * sh.k), dy = Math.floor((y - sh.box.y) * sh.k);
  return [...sh.layer().getImageData(dx, dy, 1, 1).data];
}
function check(d, { x, y, r, n, color }) {
  assert.equal(d.stage, 2);
  const sh = d.sh;
  assert.equal(sh.ops.length, n);
  assert.equal(sh.area(x, y), r);
  assert.ok(sh.all[r] && sh.all[r] === sh.got[r]);
  assert.deepEqual(pixel(sh, x, y), color);
}

for (const id of ids) {
  try {
    D.open(id); D.pick(0);
    for (const s of D.sh.st) {
      assert.ok(!s.done, 'step ' + s.s + ' completed by a neighbouring stroke');
      for (const run of s.runs) draw(run);
      finish();
      assert.ok(s.done, 'step ' + s.s + ' incomplete (' + Math.round(D.sh.share(s) * 100) + '%)');
      steps++;
    }
    assert.ok(D.fin && D.rec.d && D.stage === 1, 'trace did not finish');
    assert.ok(D.sh.ops.some(o => o.guide) && !D.sh.ops.some(o => o.skip), 'expected a guided trace');
    D.colour(); D.sh.catchUp();
    assert.ok(D.sh.ops.some(o => o.k === 3), 'lost hand-drawn outlines');
    D.pick(4); D.bucket = true;
    const [x, y] = D.big(), sh = D.sh, r = sh.area(x, y), n = sh.ops.length + 1;
    const tap = (x, y) => { const p = finger(x, y); D.down(p); D.up(p); };
    tap(1, 1);
    assert.equal(sh.ops.length, n - 1, 'paint escaped onto the background');
    tap(x, y);
    const expected = { x, y, r, n, color: [...Buffer.from(G.COLORS[4].slice(1), 'hex'), 255] };
    check(D, expected);
    D.undo();
    assert.equal(D.sh.ops.length, n - 1);
    assert.equal(D.sh.got[r], 0);
    assert.equal(pixel(D.sh, x, y)[3], 0);
    D.redo(); check(D, expected);
    D.keep(); G.Box.flush(); saved.set(id, expected);
  } catch (e) { failures.push(id); console.error(id, e.stack); }
  await new Promise(setImmediate);
}
G.go(G.Gallery);
assert.deepEqual(g.err, []);
console.log(steps, 'steps,', strokes, 'strokes,', saved.size, 'pictures traced, coloured, undone and redone');

const reloaded = game({ ...second, store: { ...g.store } });
for (const [id, expected] of saved) {
  try {
    const d = reloaded.G.Draw;
    d.open(id); d.sh.catchUp();
    check(d, expected);
  } catch (e) { failures.push(id); console.error(id, e.stack); }
  await new Promise(setImmediate);
}
assert.deepEqual(reloaded.err, []);
assert.deepEqual(failures, []);
console.log('Reloaded', saved.size, 'saved pictures on a different screen');
