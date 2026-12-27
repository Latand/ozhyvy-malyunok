// node tools/contours.mjs [id ...] — audit every colour map and actual bucket mask with Skia.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const { G, err } = game();
const { Sheet, PICS, regions, modeOf } = G;
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PICS);
const sheet = id => new Sheet(id, .5, { x: 0, y: 0, w: 1000, h: 1000 });
let colours = 0, traced = 0, worst = 0;
const horizons = {
  n_obriy: [[100, 100], [640, 220], [520, 600], [520, 780], [520, 916]],
  m_more: [[110, 160], [420, 470], [550, 620], [550, 785]],
  m_pole: [[110, 160], [282, 276], [490, 780]]
};
function checkHorizon(s) {
  const points = horizons[s.id];
  if (!points) return;
  const areas = new Set(points.map(p => s.area(...p)));
  assert.ok(!areas.has(regions(s.pg).bg) && areas.size === points.length, s.id + ': expected separate regions');
}

// The very same stroke must close a small break, but leave a deliberate opening.
// The synthetic loop is entirely above the character and all its detail lines.
for (const gap of [4, 38]) {
  const s = sheet('vuhastyk');
  const p = [100, 14, 20, 14, 20, 92, 180, 92, 180, 14, 112 + gap, 14];
  s.ops = [{ p, w: 12, c: 1 }];
  s.prepare({ k: 3, v3: 1 });
  assert.equal(s.area(100, 50) === regions(s.pg).bg, gap === 38, 'break of ' + gap);
  s.free();
}

for (const id of ids) {
  const s = sheet(id);
  if (modeOf(id) !== 'paint') s.prepare({ k: 2, v3: 1 });
  const { n, lab, bg } = regions(s.pg);
  assert.ok(n > 1 && bg && !lab.includes(0), id + ': missing area');
  assert.equal(s.area(998, 998), bg, id + ': outside');
  checkHorizon(s);
  if (id === 'f_lytsar') {
    const tail = s.area(880, 850);
    assert.ok(tail !== bg && [s.area(836, 772), s.area(862, 700)].every(r => r === tail), id + ': tail');
  }

  // Give every region its own colour code. Check the whole paint layer after
  // compositing, so overlaps, clipped fills and accidental paper fills all fail.
  const ops = [];
  for (let r = 1; r <= n; r++) if (r !== bg) {
    assert.ok(s.all[r], id + ': unreachable region ' + r);
    ops.push({ f: r, c: '#' + (0x880000 + r).toString(16), bkg: 1, v2: 1, v3: 1 });
  }
  s.play(ops);
  const bytes = s.layer().getImageData(0, 0, 500, 500).data;
  for (let i = 0; i < lab.length; i++) {
    const r = lab[i], a = bytes[4*i + 3], colour = bytes[4*i + 1] * 256 + bytes[4*i + 2];
    if (r === bg ? a !== 0 : a !== 255 || colour !== r)
      assert.fail(id + ': wrong fill at ' + i + ', expected ' + r + ', actual ' + colour + ', alpha ' + a);
  }
  colours += n - 1;
  s.free();

  if (modeOf(id) === 'paint') continue;
  // Exercise the hand-drawn branch with a repeatable wobble on every guided run.
  const hand = sheet(id);
  hand.ops = hand.st.flatMap(step => step.runs.map(run => ({
    s: step.si, w: 28, guide: .65, ...(hand.mode === 'dark' ? { b: 2 } : { c: 3 }),
    p: run.p.flatMap(([x, y], j) => [Math.round(x + 9*Math.sin(j*.7)), Math.round(y + 9*Math.cos(j*.5))])
  })));
  hand.prepare({ k: 3, v3: 1 });
  checkHorizon(hand);
  const g = regions(hand.pg);
  let missed = 0, inside = 0;
  for (let i = 0; i < lab.length; i++) if (lab[i] !== bg) {
    inside++;
    if (g.lab[i] === g.bg) missed++;
  }
  // Allow natural shifts of the border, but catch an entire silhouette leaking.
  assert.ok(missed / inside < .1, id + ': excessive loss of fillable area ' + missed / inside);
  worst = Math.max(worst, missed / inside);
  traced++;
  hand.free();
}
assert.deepEqual(err, []);
console.log(ids.length, 'pages,', colours, 'bucket fills,', traced, 'wobbly traces, worst area loss', (100 * worst).toFixed(2) + '%');
