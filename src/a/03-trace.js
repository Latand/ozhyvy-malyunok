/* A small, local nudge towards the visible outline of the chosen step.
   Input and output are picture coordinates. Only ink moves: coverage uses
   the finger's path. Keep the original screen scale for identical replay. */
const traceGuide = (() => {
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
  return (step, u) => {
    const grid = index(step.runs), unit = Math.min(2, 1 / u), reach = 28 * unit;
    return (x, y) => {
      const nearby = grid.get(key(x, y));
      if (!nearby) return [x, y];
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
          if (best >= reach * reach || best <= (1.8 * unit) ** 2) return [x, y];
        } else gain = ease(Math.min(1, (Math.sqrt(limit) - Math.sqrt(best)) / (4 * unit)));
      }
      const d = Math.sqrt(best) / unit;
      // Leave small details alone, move at most 4 screen pixels and
      // release gradually when the child leaves the guide on purpose.
      const amount = Math.min(4, .29 * (d - 1.8)) * ease(Math.min(1, (28 - d) / 13)) * gain / d;
      return [x + amount * vx, y + amount * vy];
    };
  };
})();
