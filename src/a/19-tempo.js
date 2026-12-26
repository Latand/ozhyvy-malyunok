/* A speed test. The address of the page with #r_kyt,tempo at the end opens that picture, lets a made-up finger draw with every brush and writes the times on the page.
   #r_kyt,many: the picture gets 300 strokes and the browser's store is filled with 3 MB, then come 40 short quick strokes. #r_kyt,many2: the same with two points of the sheet for one of the screen.
   down, up: work when the finger comes and goes, move: work for the new points of the finger, frame: work for one picture (both in ms), gap: time from one picture to the next, worst: the longest gap. */
const Tempo = {
  on: false, out: [], q: [],
  dpr: 0,
  /* many short strokes on a full picture in a full store */
  *crowd() {
    const D = Draw, rest = function* (n, m) { for (let i = 0; i < n; i++) yield m; }, M = () => ({ mv: [], fr: [], gap: [], dn: [], up: [] }), junk = 'x'.repeat(75000), keys = []; if (this.dpr) { this.force = this.dpr; fit(); }
    try { for (let i = 0; i < 40; i++) { localStorage.setItem('ozhyvy-test:' + i, i + junk); keys.push('ozhyvy-test:' + i); } } catch (e) { this.out.push('store full at ' + keys.length); }
    yield* rest(20, M()); if (D.stage < 2) { D.pick(1); D.colour(); yield* rest(40, M()); }
    const save = Box.save, X = D.ox, Y = D.oy, u = D.u, at = k => [X + (150 + (k * 137) % 700) * u, Y + (200 + (k * 211) % 600) * u], short = (k, n, r) => { const [x, y] = at(k), a = []; for (let i = 0; i < n; i++) a.push([x + Math.sin(i * .9 + k) * r, y + i * 3 - n * 1.5 + Math.cos(i * .5) * r * .4]); return a; };
    Box.save = () => {}; for (let k = 0; k < 300; k++) { D.pick(k % 8); D.br = k % D.bs.length; for (const _ of this.stroke(short(k, 41, 60), M())) if (k % 3 === 0) break; if (D.act) D.lift(D.act); if (k % 6 === 0) yield null; } Box.save = save; D.changed = true; D.keep(); yield* rest(90, M());
    let m = M(); yield* rest(60, m); this.add('waiting, ' + D.sh.ops.length + ' strokes', m);
    m = M(); const t0 = performance.now(); let n = 0; for (let k = 0; k < 40; k++) { D.pick(k % 8); D.br = (k * 5) % D.bs.length; for (const _ of this.stroke(short(k * 3 + 1, 33, 45), m)) { n++; yield m; } for (let j = 0; j < 6; j++) { n++; yield m; } } const all = performance.now() - t0, big = m.gap.filter(v => v > 34).length;
    this.add('40 quick strokes', m); const av = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1); this.out.push(`  down ${av(m.dn)} worst ${Math.max(...m.dn).toFixed(0)}, up ${av(m.up)} worst ${Math.max(...m.up).toFixed(0)}, ${n} pictures in ${(all / 1000).toFixed(1)} s, ${big} of them late, saved ${Math.round((localStorage.getItem('ozhyvy-1:' + D.id) || '').length / 1024)} KB`);
    for (const k of keys) localStorage.removeItem(k); this.force = 0;
  },
  start() { this.on = true; this.plan = (this.many ? this.crowd() : this.steps()); this.frame = this.frame.bind(this); setTimeout(() => self.requestAnimationFrame(this.frame), 1500); },
  add(name, m) { const s = [...m.gap].sort((a, b) => a - b), av = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-'; this.out.push(`${name}: move ${av(m.mv)}, frame ${av(m.fr)}, gap ${av(m.gap)}, p95 ${(s[Math.floor(s.length * .95)] || 0).toFixed(0)}, worst ${(s[s.length - 1] || 0).toFixed(0)}`); this.show(); },
  show(end) { let e = document.getElementById('tempo'); if (!e) { e = document.createElement('pre'); e.id = 'tempo'; e.style.cssText = 'position:fixed;left:30%;top:0;margin:0;padding:6px;background:rgba(255,255,255,.85);color:#222;font:12px/1.35 monospace;pointer-events:none;z-index:9'; document.body.appendChild(e); } e.textContent = `${Math.round(W)}x${Math.round(H)} x${DPR}\n` + this.out.join('\n') + (end ? '\ndone' : ''); },
  /* a wavy line inside the picture, four points for each frame as a pencil gives them */
  *stroke(pts, m) { let t9 = performance.now(); const p = { id: 77, x: pts[0][0], y: pts[0][1], x0: pts[0][0], y0: pts[0][1], t: T, type: 'touch', alone: true, far: 1 }; Draw.down(p); if (m.dn) m.dn.push(performance.now() - t9); for (let i = 1; i < pts.length; i += 4) { const g = pts.slice(i, i + 4).map(q => ({ x: q[0], y: q[1] })), l = g[g.length - 1], t = performance.now(); p.x = l.x; p.y = l.y; Draw.move(p, g); m.mv.push(performance.now() - t); yield m; } t9 = performance.now(); Draw.up(p); if (m.up) m.up.push(performance.now() - t9); yield m; },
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
  frame(ms) { const m = this.m; if (m && this.last) m.gap.push(ms - this.last); this.last = ms; if (m) m.fr.push(this.cost); let r; try { r = this.plan.next(); } catch (e) { this.out.push(String(e.stack || e)); r = { done: true }; } this.m = r.value || null; if (r.done) { this.show(true); this.on = false; return; } self.requestAnimationFrame(this.frame); },
};
