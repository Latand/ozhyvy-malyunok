// node tools/trace.mjs — no browser or dependencies needed
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const guide = Function(readFileSync(new URL('../a/03-trace.js', import.meta.url), 'utf8') + '\nreturn traceGuide')();
const row = y => ({ p: Array.from({ length: 101 }, (_, i) => [i * 10, y]) });
const line = { runs: [row(500)] };
for (const u of [.28, .65, 1, 2.5, 4]) {
  const f = guide(line, u), unit = Math.min(2, 1 / u);
  let before = 0, after = 0;
  for (let x = 0; x <= 1000; x++) {
    const err = 12 * Math.sin(x / 22) + 4 * Math.sin(x / 4);
    const y = 500 + err * unit, [X, Y] = f(x, y);
    assert.equal(X, x);
    assert.ok(Math.abs(Y - y) * u <= 4 + 1e-9);
    assert.ok(Math.abs(Y - y) <= Math.abs(y - 500) * .29 + 1e-9);
    if (Math.abs(err) <= 1.8) assert.equal(Y, y);
    before += (y - 500) ** 2;
    after += (Y - 500) ** 2;
  }
  const kept = Math.sqrt(after / before);
  assert.ok(kept > .74 && kept < .85, 'retain most of the wobble');
  assert.deepEqual(f(120, 500 + 30 * unit), [120, 500 + 30 * unit]);
  console.log('scale', u, 'wobble retained', Math.round(100 * kept) + '%');
}
const both = guide({ runs: [row(490), row(510)] }, 1);
assert.deepEqual(both(90, 500), [90, 500]); // midway, no jump between strokes
assert.ok(both(90, 496)[1] < 496 && both(90, 504)[1] > 504);
const cross = guide({ runs: [row(500), { p: [[500, 0], [500, 1000]] }] }, 1);
assert.deepEqual(cross(510, 510), [510, 510]);
const ring = { p: Array.from({ length: 201 }, (_, i) =>
  [500 + Math.cos(i * Math.PI / 100) * 300, 500 + Math.sin(i * Math.PI / 100) * 300]) };
const path = ring.p.map(([x, y], i) => [x + 8 * Math.cos(i / 3), y + 9 * Math.sin(i / 4)]);
const trace = pts => { const f = guide({ runs: [ring] }, .8); return pts.map(p => f(...p)); };
const first = trace(path);
assert.deepEqual(trace(path.slice().reverse()).reverse(), first); // both hands, replay
assert.ok(first.some(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]) > 2));
assert.deepEqual(trace([path[0], path[0]]), [first[0], first[0]]);
assert.deepEqual(guide({ runs: [{ p: [[1, 2], [1, 2]] }] }, 1)(2, 3), [2, 3]);
console.log('Crossings, curves and replay OK');
