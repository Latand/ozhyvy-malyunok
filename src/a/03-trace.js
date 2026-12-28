/* A local nudge towards the visible outline of the chosen step.
   Input and output are picture coordinates. Only ink moves: coverage uses
   the finger's path. Keep the original screen scale for identical replay. */
const [traceGuide, traceSupport] = (() => {
  const grids = new WeakMap(), cell = 64;   // maximum reach, including the ambiguity check
  const key = (x, y) => Math.floor(x / cell) + 64 * Math.floor(y / cell);
  function index(runs) {
    if (grids.has(runs)) return grids.get(runs);
    const grid = new Map();
    for (const { p } of runs) for (let i = 1; i < p.length; i++) {
      const [x, y] = p[i - 1], [X, Y] = p[i], dx = X - x, dy = Y - y;
      if (!dx && !dy) continue;
      const seg = { x, y, dx, dy, inv: 1 / (dx * dx + dy * dy) };
      // A single lookup per point, independent of the stroke history.
      for (let a = Math.floor(Math.min(x, X) / cell) - 1; a <= Math.floor(Math.max(x, X) / cell) + 1; a++)
        for (let b = Math.floor(Math.min(y, Y) / cell) - 1; b <= Math.floor(Math.max(y, Y) / cell) + 1; b++) {
          const k = a + 64 * b;
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(seg);
        }
    }
    grids.set(runs, grid);
    return grid;
  }
  const ease = t => t * t * (3 - 2 * t);
  function project(step, u, a, measure, fit) {
    const grid = index(step.runs), unit = Math.min(2, 1 / u), reach = 28 * unit;
    // A missing strength means an older recording. Replay its exact pull.
    const strength = a === undefined ? 1 : Math.min(100, Math.max(1, a)) / 100;
    const quiet = a === undefined ? 1.8 : (fit ? .65 : 1.8) / (u * unit);
    return (x, y) => {
      const nearby = grid.get(key(x, y));
      if (!nearby) return measure ? Infinity : [x, y];
      let best = reach * reach, vx = 0, vy = 0;
      // Project onto segments, not sample points. In the second pass, look
      // for a competing pull across a narrow gap, corner or crossing.
      let gain = 1;
      for (let pass = 0; pass < 2; pass++) {
        let limit = pass ? (Math.sqrt(best) + 4 * unit) ** 2 : best;
        for (const s of nearby) {
          const ax = s.x - x, ay = s.y - y;
          const t = Math.max(0, Math.min(1, -(ax * s.dx + ay * s.dy) * s.inv));
          const dx = ax + t * s.dx, dy = ay + t * s.dy, dd = dx * dx + dy * dy;
          if (dd >= limit || (pass && dx * vx + dy * vy > .2 * best)) continue;
          limit = dd;
          if (!pass) { vx = dx; vy = dy; }
        }
        if (!pass) {
          best = limit;
          if (measure) return best >= reach * reach ? Infinity : Math.sqrt(best) * u;
          if (best >= reach * reach || best <= (quiet * unit) ** 2) return [x, y];
        } else gain = ease(Math.min(1, (Math.sqrt(limit) - Math.sqrt(best)) / (4 * unit)));
      }
      const d = Math.sqrt(best) / unit;
      // New ink stays near the guide even on a first attempt. Keep subpixel
      // movements, crossings and intentional detours under the pen's control.
      if (fit) {
        const pull = Math.min(10, (.44 + strength*.32) * (d - quiet));
        const amount = gain * pull * ease(Math.min(1, (28-d)/10)) / d;
        return [x+amount*vx, y+amount*vy];
      }
      // Earlier recordings must keep their exact contours and fill regions.
      // Leave small details alone, move at most 4 screen pixels and
      // release gradually when the child leaves the guide on purpose.
      if (a !== undefined) gain *= strength * (.55 + .45 * ease(Math.min(1, (d - quiet) / 8)));
      const amount = Math.min(4, .29 * (d - quiet)) * ease(Math.min(1, (28 - d) / 13)) * gain / d;
      return [x + amount * vx, y + amount * vy];
    };
  }
  // Choose once per touch, before adding the new stroke. Only the resulting
  // percentage travels with the ink. Undo, zoom and replay need no history.
  function support(sheet, o, x, y) {
    if (!o.guide || !sheet.st || !sheet.st[o.s]) return;
    const ops = sheet.ops;
    // Start at a moderate strength. A full recent stroke carries four
    // times this initial weight and twice as much as the preceding one.
    let total = 68 * .25, weight = .25, taken = 0, restarts = 0;
    // At most three strokes, eight raw points apiece. Ignore fill-ins, dots
    // and deliberate detours outside the guide. Use each stroke's own zoom.
    for (let i = ops.length - 1; i >= 0 && i >= ops.length - 8 && taken < 3; i--) {
      const v = ops[i];
      if (!v.guide || !v.p || v.p.length < 4 || !sheet.st[v.s] || v.g || v.e) continue;
      const p = v.p, distance = project(sheet.st[v.s], v.guide, undefined, true);
      const n = Math.min(8, p.length / 2);
      let samples = 0, sum = 0;
      for (let j = 0; j < n; j++) {
        const k = 2 * Math.round((p.length / 2 - 1) * j / (n - 1));
        const d = distance(p[k], p[k + 1]);
        if (!Number.isFinite(d)) continue;
        sum += d * d; samples++;
      }
      if (samples < 2 || samples < n / 2) continue;
      // A steady hand needs little help. Increase the nudge gradually as
      // the typical error rises from 3 to 13 screen pixels.
      const rms = Math.sqrt(sum / samples);
      const wobble = ease(Math.max(0, Math.min(1, (rms - 3) / 10)));
      const w = .5 ** taken * Math.min(1, samples / 4);
      total += (25 + 65 * wobble) * w;
      weight += w; taken++;
      // Compare starts, not tips. Lifting and continuing a long curve
      // should not count as trying the same section again.
      if (v.s === o.s && Math.hypot(p[0] - x, p[1] - y) * o.guide < 30) restarts++;
    }
    return Math.min(100, Math.round(total / weight + 14 * restarts));
  }
  return [(step, u, a, fit) => project(step, u, a, false, fit), support];
})();
