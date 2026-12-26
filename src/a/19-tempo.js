/* A speed test. The address of the page with #r_kyt,tempo at the end opens that picture, lets a made-up finger draw with every brush and writes the times on the page.
   move: work for the new points of the finger, frame: work for one picture (both in ms), gap: time from one picture to the next, worst: the longest gap. */
const Tempo = {
  on: false, out: [], q: [],
  start() { this.on = true; this.plan = this.steps(); this.frame = this.frame.bind(this); setTimeout(() => self.requestAnimationFrame(this.frame), 1500); },
  add(name, m) { const s = [...m.gap].sort((a, b) => a - b), av = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-'; this.out.push(`${name}: move ${av(m.mv)}, frame ${av(m.fr)}, gap ${av(m.gap)}, p95 ${(s[Math.floor(s.length * .95)] || 0).toFixed(0)}, worst ${(s[s.length - 1] || 0).toFixed(0)}`); this.show(); },
  show(end) { let e = document.getElementById('tempo'); if (!e) { e = document.createElement('pre'); e.id = 'tempo'; e.style.cssText = 'position:fixed;left:30%;top:0;margin:0;padding:6px;background:rgba(255,255,255,.85);color:#222;font:12px/1.35 monospace;pointer-events:none;z-index:9'; document.body.appendChild(e); } e.textContent = `${Math.round(W)}x${Math.round(H)} x${DPR}\n` + this.out.join('\n') + (end ? '\ndone' : ''); },
  /* a wavy line inside the picture, four points for each frame as a pencil gives them */
  *stroke(pts, m) { const p = { id: 77, x: pts[0][0], y: pts[0][1], x0: pts[0][0], y0: pts[0][1], t: T, type: 'touch', alone: true, far: 1 }; Draw.down(p); for (let i = 1; i < pts.length; i += 4) { const g = pts.slice(i, i + 4).map(q => ({ x: q[0], y: q[1] })), l = g[g.length - 1], t = performance.now(); p.x = l.x; p.y = l.y; Draw.move(p, g); m.mv.push(performance.now() - t); yield m; } Draw.up(p); yield m; },
  *steps() {
    const D = Draw, M = () => ({ mv: [], fr: [], gap: [] }), rest = function* (n, m) { for (let i = 0; i < n; i++) yield m; };
    let m = M(); yield* rest(60, m); this.add('rest', m);
    if (D.st()) { D.pick(1); yield* rest(5, M()); m = M(); for (const s of D.sh.st) for (const r of s.runs) { const P = r.p.map((q, j) => [D.ox + (q[0] + Math.sin(j * .3) * 5) * D.u, D.oy + q[1] * D.u]); if (P.length > 8) yield* this.stroke(P, m); } this.add('outline', m); m = M(); yield* rest(90, m); this.add('outline ready', m); if (D.stage < 2) D.colour(); yield* rest(30, M()); }
    const X = D.ox + 500 * D.u, Y = D.oy + 520 * D.u, wave = k => { const a = []; for (let i = 0; i < 160; i++) a.push([X - 150 + i * 2 + Math.sin(k) * 60, Y + Math.sin(i * .12 + k) * 60 + Math.cos(k * 2) * 90]); return a; };
    for (let b = 0; b < D.bs.length; b++) { D.pick(b % 8); D.br = b; m = M(); yield* this.stroke(wave(b), m); this.add('brush ' + b, m); yield* rest(12, M()); }
    m = M(); for (let k = 0; k < 24; k++) { D.pick(k % 8); D.br = k % D.bs.length; yield* this.stroke(wave(k * 1.7), M()); } for (let k = 0; k < 3; k++) { D.br = k; yield* this.stroke(wave(k * 2.3), m); } this.add('after 40 strokes', m);
    m = M(); yield* rest(60, m); this.add('rest, painted', m);
    if (D.undo) for (let k = 1; k <= 12; k++) { m = M(); const t = performance.now(); D.undo(); m.mv.push(performance.now() - t); yield m; yield m; if (k === 1 || k % 4 === 0) this.add('undo ' + k, m); }
  },
  frame(ms) { const m = this.m; if (m && this.last) m.gap.push(ms - this.last); this.last = ms; if (m) m.fr.push(this.cost); let r; try { r = this.plan.next(); } catch (e) { this.out.push(String(e.stack || e)); r = { done: true }; } this.m = r.value; if (r.done) { this.show(true); this.on = false; return; } self.requestAnimationFrame(this.frame); },
};
