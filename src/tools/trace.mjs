// node tools/trace.mjs — no browser or dependencies needed
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const [guide, support] = Function(readFileSync(new URL('../a/03-trace.js', import.meta.url), 'utf8') +
  '\nreturn [traceGuide, traceSupport]')();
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

// The same line with increasingly uneven finger movements. Starting near
// the end continues it. Restarting near the beginning retries the section.
const stroke = (err, u = 1) => ({ s: 0, guide: u, p: Array.from({length: 41}, (_, i) =>
  [200 + i * 4, Math.round(500 + err * Math.sin(.76 * i) / u)]).flat() });
const strength = (ops, x = 360, s = 0) =>
  support({ st: [line, line], ops }, { s, guide: 1 }, x, 500);
const steady = stroke(2), shaky = stroke(16), mid = stroke(12);
const precise = strength([steady]), fresh = strength([]), wobbly = strength([shaky]);
const retry = strength([mid], 201), again = strength([mid, mid], 199);
assert.ok(precise < fresh && fresh < wobbly);
assert.ok(strength([mid]) < retry && retry < again && again <= 100);
assert.equal(strength([mid], 201, 1), strength([mid]));
assert.ok(strength([shaky, steady]) < strength([steady, shaky]));
assert.ok(Math.abs(strength([stroke(12, .8)]) - strength([mid])) < 4);
assert.equal(strength([{...mid, g: 1}, {...mid, e: 1}, {...mid, p: [200, 500]}, stroke(200)]), fresh);
assert.equal(support({}, { e: 1 }, 20, 30), undefined);
const old = new Array(10000).fill({});
Object.defineProperty(old, old.length - 9, { get() { throw Error('looked back too far'); } });
assert.equal(strength(old), fresh);
assert.deepEqual(guide(line, 1)(90, 510), [90, 510 - .29 * (10 - 1.8)]); // older drawing
for (const a of [precise, fresh, wobbly, again, 100]) {
  const op = JSON.parse(JSON.stringify({ ...shaky, a }));
  const f = guide(line, 1, a), replay = guide(line, op.guide, op.a);
  const pts = Array.from({ length: op.p.length / 2 }, (_, i) => op.p.slice(2*i, 2*i+2));
  const ink = pts.map(p => f(...p));
  assert.deepEqual(pts.reverse().map(p => replay(...p)).reverse(), ink);
  const rms = arr => Math.sqrt(arr.reduce((s, [,y]) => s + (y - 500) ** 2, 0) / arr.length);
  console.log('strength', a, 'wobble retained', Math.round(100 * rms(ink) / rms(pts)) + '%');
  for (const u of [.28, .65, 1, 2.5, 4]) {
    const nudge = guide(line, u, a);
    for (let e = -32; e <= 32; e += .125) {
      const y = 500 + e / u, [x, Y] = nudge(210, y);
      assert.equal(x, 210);
      assert.ok(Math.abs(Y - y) * u <= 4 + 1e-9);
      if (Math.abs(e) <= 1.8 || Math.abs(e) >= 28) assert.equal(Y, y);
    }
  }
  assert.deepEqual(guide({ runs: [row(490), row(510)] }, 1, a)(90, 500), [90, 500]);
}
console.log('Accuracy, local retries, bounds and saved support OK');

// Only new guided strokes opt into the stronger correction. At a crossing
// or outside the local target range the child still has full control.
for (const u of [.28,.62,1,2,4]) {
  const updated=guide(line,u,68,1), prior=guide(line,u,68);
  const shift=(fn,e)=>u*(500+e/u-fn(210,500+e/u)[1]);
  assert.ok(shift(updated,8)>2*shift(prior,8));
  for(let e=0;e<=34;e+=.1) {
    const dx=shift(updated,e);
    assert.ok(dx>=-1e-8 && dx<=Math.min(e*.76,10)+1e-8);
    if (e<=.6 || e>=28) assert.ok(Math.abs(dx)<1e-8);
  }
  assert.deepEqual(guide({runs:[row(490),row(510)]},u,100,1)(90,500),[90,500]);
  console.log('Scale',u,'8px deviation after correction:',(8-shift(updated,8)).toFixed(2));
}
