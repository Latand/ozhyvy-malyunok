/* A sheet of paper with ink on it. Strokes are kept as points in picture units, so they can be drawn again at any size.
   A stroke: {c: colour 0..7, or b: brush 0..7 (dark sheet), w: width, p: [x,y,x,y...], e:1 rubber, r: colouring area, g:1 a gap filled by the game}
   Also {f: area, c} = the rest of an area filled, {x: area} = an area wiped clean.
   fine:1 = freehand detail, never guided or automatically joined;
   m:1 = legacy reveal strokes, replayed on the stencil only for older saves;
   {k:1} = the outlines are ready, colouring begins: from here strokes with r (area) and t (brush) lie on a layer of paint under the outlines, z:1 = a rubber for the paint. */
const GLOW = ['#ffe14d', '#ff6fb5', '#9be8ff', '#c79bff', '#5ff0d0', '#fff2b8', '#7dff6b', '#ff9a4d'];   // star heart flake flower bubble moon neon rainbow
const SOFT = ['#ff9d9d', '#ffc48f', '#ffe27a', '#9ee1a5', '#95cdff', '#c4a6ff', '#ffafd7', '#e3b284'], GLOWFILL = ['#5a35b8', '#8f2f73', '#2a5f9e', '#5b3aa8', '#1f7a78', '#4a4ab0', '#1f6f5a', '#6a35a8'];
const SO = c => typeof c === 'string' ? mix(c, '#ffffff', .5) : SOFT[c];
// The theme of a picture no longer restricts the tools. Old colouring-only
// records start with paint directly on the paper, without a k transition.
// Keep their original layer and region numbers, including through undo.
const themeOf = id => PICS[id]?.mode || (id[0] === 'n' ? 'dark' : id[0] === 'r' ? 'paint' : 'line');
function modeOf(id, ops) {
  const theme = themeOf(id);
  if (theme !== 'paint') return theme;
  const o = ops?.[0];
  return o && (o.r !== undefined || o.f !== undefined || o.x !== undefined || (o.e && !o.trace)) ? 'paint' : 'line';
}
const rand = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const clampG = v => Math.max(0, Math.min(249, v / 4)), PAD = 60, GN = 250;                          // grid for "how much of the area is painted": 4 units a cell

const stampCache = {}, MASKS = [];
function stamp(b, px) {                            // one glowing star, heart, ... drawn once and reused
  const key = b + '/' + px; if (stampCache[key]) return stampCache[key];
  const cv = newCanvas(px * 2, px * 2), x = cv.getContext('2d'), c = GLOW[b]; x.translate(px, px);
  const gl = x.createRadialGradient(0, 0, px * .2, 0, 0, px * .98); gl.addColorStop(0, c + '66'); gl.addColorStop(1, c + '00'); x.fillStyle = gl; x.fillRect(-px, -px, px * 2, px * 2);
  x.scale(px / 100, px / 100); x.lineJoin = x.lineCap = 'round'; x.fillStyle = c; x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath();
  if (b === 0) { for (let i = 0; i < 10; i++) { const r = i % 2 ? 27 : 60, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineWidth = 9; x.strokeStyle = c; x.stroke(); x.fill(); }
  if (b === 1) { x.moveTo(0, 52); x.bezierCurveTo(-78, 4, -58, -52, -28, -50); x.bezierCurveTo(-10, -50, 0, -34, 0, -26); x.bezierCurveTo(0, -34, 10, -50, 28, -50); x.bezierCurveTo(58, -52, 78, 4, 0, 52); x.fill(); }
  if (b === 2) { x.strokeStyle = c; x.lineWidth = 11; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.moveTo(0, 0); x.lineTo(0, -56); x.moveTo(-17, -46); x.lineTo(0, -29); x.lineTo(17, -46); x.restore(); } x.stroke(); }
  if (b === 3) { for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2; x.moveTo(Math.cos(a) * 34 + 25, Math.sin(a) * 34); x.arc(Math.cos(a) * 34, Math.sin(a) * 34, 25, 0, 7); } x.fill(); x.fillStyle = '#ffe14d'; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill(); }
  if (b === 4) { x.arc(0, 0, 46, 0, 7); x.fillStyle = c + '55'; x.fill(); x.strokeStyle = c; x.lineWidth = 9; x.stroke(); }
  if (b === 5) { x.arc(0, 0, 54, .65, 5.1); x.arc(26, -20, 44, 4.35, 1.15, true); x.closePath(); x.fill(); }
  if (b !== 5) { x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-17, -20, 9, 6, -.7, 0, 7); x.fill(); }
  return stampCache[key] = cv;
}
const isLineBrush = b => b >= 6;

class Sheet {
  /* k: device pixels in a picture unit; box: the visible paper in picture units; pt: picture units in one point of the screen */
  constructor(id, k, box = { x: -PAD, y: -PAD, w: 1000 + PAD * 2, h: 1000 + PAD * 2 }, pt = 1.5, only = null, mode = modeOf(id)) {
    this.id = id; this.pic = PICS[id]; this.mode = mode; this.k = k; this.box = box; this.pt = pt; this.ops = [];
    this.ink = newCanvas(Math.max(1, Math.ceil(box.w * k)), Math.max(1, Math.ceil(box.h * k))); this.c = this.ink.getContext('2d'); this.unit(this.c);
    this.tmp = null; this.only = only; this.reset();
  }
  unit(c) { c.setTransform(this.k, 0, 0, this.k, -this.box.x * this.k, -this.box.y * this.k); c.lineCap = c.lineJoin = 'round'; }
  reset() {
    this.stencil = this.fineOp = null; this.partAt = 0; this.qu = this.todo = null; this.forget(); this.touch(0, 0, this.ink.width, this.ink.height);
    this.c.save(); this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.ink.width, this.ink.height); this.c.restore();
    free(this.pc); this.pc = this.grid = this.fx = this.pg = null; this.dn = this.dg = 0;
    if (this.mode === 'paint') this.areas(colourPage(this.pic));
    else {
      this.st = steps(this.pic).map((s, si) => {
        let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const n = s.runs.reduce((q, r) => q + r.length, 0);
        s.runs.forEach(r => r.forEach(q => { a = Math.min(a, q[0]); c = Math.max(c, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[1]); }));
        const side = Math.max(60, Math.min(c - a, d - b) || 60);
        return { si, s: s.s, parts: s.parts, n, tol: Math.max(18 * this.pt, Math.min(30 * this.pt, side * .35)), done: false, runs: s.runs.map(r => ({ p: r, cov: new Array(r.length).fill(null) })) };
      });
      // the small lines: where they are, on a coarse grid
      this.dc = this.pic._dc || (this.pic._dc = (() => { const v = lineSheet(this.pic, GN, '#000000', p => !p.s, false, null, .8), a = v.getContext('2d').getImageData(0, 0, GN, GN).data, g = new Uint8Array(GN * GN); for (let i = 0; i < g.length; i++) g[i] = a[i * 4 + 3] > 90 ? 1 : 0; free(v); return g; })());
      this.dc = this.dc.slice(); for (const v of this.dc) this.dn += v; if (this.dn < 30) this.dn = 0;
    }
  }
  /* the areas for colouring. pg: the picture whose lines divide them */
  areas(pg) {
      this.pg = pg; const rg = regions(pg); this.grid = new Uint8Array(GN * GN); this.fx = new Uint8Array(GN * GN); this.lab = pg._gl || (pg._gl = (() => { const g = new rg.lab.constructor(GN * GN); for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) g[y * GN + x] = rg.lab[(y * 2 + 1) * RN + x * 2 + 1]; return g; })());
      this.all = new Int32Array(rg.n + 1); this.got = new Int32Array(rg.n + 1); for (const r of this.lab) this.all[r]++;
  }
  key(o) { return o.b !== undefined ? o.b : o.c; }
  area(x, y) { const cl = v => Math.max(0, Math.min(RN - 1, Math.round(v / 2))); return regions(this.pg).lab[cl(y) * RN + cl(x)]; }
  mask(r) {                                        // white where the area is; for the background: white where it is NOT
    const P = this.pg; P._mk = P._mk || {}; if (P._mk[r]) return P._mk[r];
    const cv = newCanvas(RN, RN), c = cv.getContext('2d'), im = c.createImageData(RN, RN), g = regions(P), inv = r === g.bg;
    for (let i = 0; i < g.lab.length; i++) if ((g.lab[i] === r) !== inv) im.data[i * 4 + 3] = 255;
    c.putImageData(im, 0, 0); MASKS.push([P, r]); if (MASKS.length > 30) { const [p, i] = MASKS.shift(); free(p._mk[i]); delete p._mk[i]; } return P._mk[r] = cv;
  }
  scratch(w, h) {                                  // a small one for the finger, a big one for whole areas
    const n = w > 512 || h > 512 ? 'big' : 'tmp', o = this[n]; if (o && o.width >= w && o.height >= h) return o.getContext('2d');
    free(o); return (this[n] = newCanvas(Math.max(w, 512), Math.max(h, 512))).getContext('2d');
  }
  free() { this.stencil = this.fineOp = null; this.partAt = 0; this.qu = this.todo = null; this.forget(); free(this.ink, this.tmp, this.big, this.pc); this.tmp = this.big = this.pc = null; }
  /* the pieces of a stroke wait here, and all that came since the last frame goes through the mask of its area at once */
  flush() { const q = this.qu; if (!q) return; this.qu = null; if (q.detail) { this.printDetails(q); return; } this.inside(q.o.r, q.b, t => { for (const [i, end] of q.i) brush(t, q.o, i, end); }, q.o.e ? 'destination-out' : null); }
  touch(X, Y, w, h) { for (const n of ['dirt', 'hot']) { const d = this[n]; if (!d) this[n] = [X, Y, X + w, Y + h]; else { d[0] = Math.min(d[0], X); d[1] = Math.min(d[1], Y); d[2] = Math.max(d[2], X + w); d[3] = Math.max(d[3], Y + h); } } }     // what has changed, in points of the sheet
  /* remember the paint as it is now. `before` holds the whole sheet at the last mark; every older mark keeps only the piece that its action changed */
  shoot(at) {
    this.catchUp();
    const L = this.layer().canvas, M = this.marks || (this.marks = []); if (!this.before) { this.before = newCanvas(L.width, L.height); this.before.getContext('2d').drawImage(L, 0, 0); this.kept = 0; }
    else { const r = this.piece(), m = M[M.length - 1]; if (r) { const cv = newCanvas(r[2], r[3]); cv.getContext('2d').drawImage(this.before, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); if (m) { m.cv = cv; m.r = r; this.kept += r[2] * r[3]; } else free(cv); this.carry(L, this.before, r); } }
    this.hot = null; M.push({ at, g: this.grid.slice(), f: this.fx.slice(), n: this.got.slice() }); while (M.length > 40 || (this.kept > (this.room || 11e6) && M.length > 2)) { const o = M.shift(); if (o.cv) { this.kept -= o.r[2] * o.r[3]; free(o.cv); } }
  }
  piece() { const h = this.hot; if (!h) return null; const x = Math.max(0, Math.floor(h[0]) - 1), y = Math.max(0, Math.floor(h[1]) - 1), w = Math.min(this.ink.width, Math.ceil(h[2]) + 1) - x, q = Math.min(this.ink.height, Math.ceil(h[3]) + 1) - y; return w > 0 && q > 0 ? [x, y, w, q] : null; }
  carry(from, to, r) { const c = to.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(...r); c.drawImage(from, r[0], r[1], r[2], r[3], r[0], r[1], r[2], r[3]); c.restore(); }
  /* back to the last mark, if it is the one for this list of strokes; drop: and forget that mark */
  rewind(at, drop) {
    const M = this.marks, m = M && M[M.length - 1]; if (!m || m.at !== at || !this.grid || !this.before) return false; this.catchUp(); const L = this.layer().canvas, r = this.piece(); if (r) { this.carry(this.before, L, r); this.touch(...r); }
    this.grid = m.g.slice(); this.fx = m.f.slice(); this.got = m.n.slice(); this.hot = null; if (drop) this.unmark(); return true;
  }
  unmark() { const M = this.marks || []; M.pop(); const m = M[M.length - 1]; if (!m) { free(this.before); this.before = null; return; } if (m.cv) { const r = m.r, c = this.before.getContext('2d'); c.clearRect(...r); c.drawImage(m.cv, r[0], r[1]); this.kept -= r[2] * r[3]; free(m.cv); m.cv = null; this.hot = [r[0], r[1], r[0] + r[2], r[1] + r[3]]; } }
  forget() { for (const m of this.marks || []) free(m.cv); free(this.before); this.marks = this.before = this.hot = null; }
  /* the paint of another sheet of the same drawing, with all that is known about it */
  take(g) {
    if (this.qu) this.flush(); this.todo = null; this.forget(); if (this.pg !== g.pg) { this.pg = g.pg; this.lab = g.lab; this.all = g.all; } const w = this.ink.width, h = this.ink.height;
    this.carry(g.layer().canvas, this.layer().canvas, [0, 0, w, h]); this.touch(0, 0, w, h); this.hot = null; this.grid = g.grid.slice(); this.fx = g.fx.slice(); this.got = g.got.slice();
  }
  layer() { if (this.qu) this.flush(); return this.pc ? this.pc.getContext('2d') : this.c; }       // where the paint goes
  /* the outlines are ready: what she left untouched of the small lines gets a thin dark line, and the paper is divided into areas along HER lines */
  // Build the colour layer from a ready outline or the visible hand-drawn lines.
  prepare(mark) {
    if (this.pg) return;
    this.catchUp();
    if (!this.dry) this.outlines(mark);
    this.stencil = null;
    this.ops.push(mark); this.dg = this.dn;
    if (this.only) return;
    this.areas(mark.k === 2 ? colourPage(this.pic, !!mark.v3) : drawnPage(this, mark));
    this.pc = newCanvas(this.ink.width, this.ink.height); this.unit(this.pc.getContext('2d'));
  }
  outlines(mark) {
    this.stencil = null;
    const layer = templateLayer(this.pic, mark, Math.round(1000 * this.k),
      this.mode === 'dark' ? '#ede6ff' : DARKLINE, this.only);
    if (!layer) return;
    this.c.save(); this.c.globalCompositeOperation = 'destination-over';
    this.c.drawImage(layer, 0, 0, 1000, 1000); this.c.restore(); free(layer);
    this.touch(0, 0, this.ink.width, this.ink.height);
  }
  // Original colour map for older drawings with k:1. Its region numbers must stay stable.
  mark(fresh) {
    if (this.mode === 'paint' || this.pg) return; this.catchUp(); const dark = this.mode === 'dark';
    // a scribble that was no outline goes to the paint, where the rubber can reach it
    let loose = fresh && !dark ? this.ops.filter(o => o.p && o.c !== undefined && o.s === undefined && !o.m && !o.g && !o.e && !o.l) : []; if (loose.length) { const all = this.ops, was = this.st.map(s => s.done); this.ops = []; this.reset(); this.play(all.filter(o => !loose.includes(o))); if (!was.every((d, i) => !d || this.st[i].done)) { loose = []; this.ops = []; this.reset(); this.play(all); } this.st.forEach((s, i) => { s.done = was[i]; }); }
    this.ops.push({ k: 1 });
    if (this.dn) { if (!this.dry) this.small(); this.dg = this.dn; } if (this.only) return;
    const big = p => { const b = bounds(p.d); return Math.min(b[2] - b[0], b[3] - b[1]) > 84; }, on = new Set(this.pic.parts.map(p => p.n).filter(Boolean));
    const sig = this.st.map(s => s.runs.map(r => r.cov.filter((v, i) => v && i % 9 === 0).map(v => Math.round(v.x + v.y)).join()).join()).join('|'); this.pic._pgs = this.pic._pgs || {};
    let pg = this.pic._pgs[sig]; if (!pg) { pg = { id: this.pic.id, least: 700, parts: this.pic.parts.filter(p => p.d && (!p.no || p.role === 'frame') && !p.solid && (!isLine(p) || (this.pic.orb && p.s && (p.role === 'line' || p.role === 'row'))) && (p.s || p.role === 'frame' || (big(p) && !(p.on && !on.has(p.on))))).map(p => ({ d: this.hers(p), n: p.n, on: p.on, i: p.i, f: p.f, role: p.role, src: p })) }; const o = this.pic._pgs; for (const k of Object.keys(o).slice(0, -2)) { for (const m in o[k]._mk || {}) free(o[k]._mk[m]); o[k]._mk = {}; delete o[k]; } o[sig] = pg; }
    this.areas(pg); this.pc = newCanvas(this.ink.width, this.ink.height); this.unit(this.pc.getContext('2d'));
    for (const o of loose) { const q = this.begin({ c: o.c, w: o.w, l: 1, p: [] }); for (let i = 0; i < o.p.length; i += 2) this.add(q, o.p[i], o.p[i + 1]); this.finish(q); }
  }
  /* the small lines that nobody drew */
  small() { const l = lineSheet(this.pic, Math.round(1000 * this.k), this.mode === 'dark' ? '#e9e2ff' : DARKLINE, p => !p.s, false, this.only, .7), c = this.c; c.save(); c.globalCompositeOperation = 'destination-over'; c.drawImage(l, 0, 0, 1000, 1000); c.restore(); free(l); }
  /* the finger goes over the small lines */
  // Collect a frame of detail strokes. Clip once instead of copying a scratch
  // canvas and compositing the whole sheet for each Apple Pencil sample.
  reveal(o, ax, ay, x, y) {
    if (!this.mute) this.cells(ax, ay, x, y, o.w / 2, 2);
    if (this.dry) return;
    const colour = o.b !== undefined ? GLOW[o.b] : CO(o.c);
    if (this.qu && (this.qu.o !== o || this.qu.xy.length >= 98)) this.flush();
    const q = this.qu || (this.qu = { detail: true, o, colour, xy:[ax, ay], x:ax, y:ay, X:ax, Y:ay });
    q.xy.push(x,y);
    q.x = Math.min(q.x,x); q.y = Math.min(q.y,y); q.X = Math.max(q.X,x); q.Y = Math.max(q.Y,y);
  }
  printDetails(q) {
    const c = this.c, r = q.o.w/2, p = q.xy, h = r+2;
    const x = Math.max(0, q.x-h), y = Math.max(0, q.y-h);
    const w = Math.min(1000, q.X+h)-x, d = Math.min(1000, q.Y+h)-y;
    if (w<=0 || d<=0) return;
    if (!this.stencil) this.stencil = detailStencil(this.pic, Math.min(1536, Math.round(1000*this.k)), this.only);
    // Each capsule winds in the same direction so overlapping segments add.
    c.save(); c.beginPath();
    for (let i=2; i<p.length; i+=2) {
      const ax=p[i-2], ay=p[i-1], bx=p[i], by=p[i+1];
      if (i>2 && ax===bx && ay===by) continue;
      const theta = Math.atan2(by-ay,bx-ax), lo = theta-Math.PI/2, hi = theta+Math.PI/2;
      c.moveTo(bx+Math.cos(lo)*r,by+Math.sin(lo)*r);
      c.arc(bx,by,r,lo,hi); c.arc(ax,ay,r,hi,hi+Math.PI); c.closePath();
    }
    const {tiles,u,n}=this.stencil;
    c.clip(); c.scale(1/u,1/u); c.fillStyle=q.colour;
    for(let j=Math.floor(y*u/96); j<=Math.min(n-1,Math.floor((y+d)*u/96)); ++j)
      for(let i=Math.floor(x*u/96); i<=Math.min(n-1,Math.floor((x+w)*u/96)); ++i){
        const mask=tiles[j*n+i];
        if(mask)c.fill(mask);
      }
    c.restore();
  }
  // Saved detail strokes need no brush simulation. Replay a bounded piece
  // even if the pen stayed down for several thousand samples.
  details(o, from, to) {
    const p=o.p;
    for(let i=from;i<to;i+=2) {
      const a=i?i-2:0;
      this.reveal(o,p[a],p[a+1],p[i],p[i+1]);
    }
    this.flush();
  }
  /* small lines under the finger: v 2 = seen, 1 = rubbed out again. How many are new */
  cells(ax, ay, X, Y, R, v) {
    if (this.mute) return 0;
    const L = Math.hypot(X - ax, Y - ay), n = Math.max(1, Math.ceil(L / (R * .6))); let got = 0;
    for (let j = 0; j <= n; j++) { const x = ax + (X - ax) * j / n, y = ay + (Y - ay) * j / n; for (let b = Math.max(0, Math.floor((y - R) / 4)); b <= Math.min(GN - 1, (y + R) / 4); b++) for (let a = Math.max(0, Math.floor((x - R) / 4)); a <= Math.min(GN - 1, (x + R) / 4); a++) { const i = b * GN + a; if (this.dc[i] && this.dc[i] !== v && (a * 4 + 2 - x) ** 2 + (b * 4 + 2 - y) ** 2 <= R * R) { this.dc[i] = v; got++; } } }
    this.dg += v === 2 ? got : -got; if (v === 2) this.fresh = (this.fresh || 0) + got; return got;
  }
  /* an untouched small line near this point? */
  nearSmall(x, y, R) { if (!this.dn) return false; for (let b = Math.max(0, Math.floor((y - R) / 4)); b <= Math.min(GN - 1, (y + R) / 4); b++) for (let a = Math.max(0, Math.floor((x - R) / 4)); a <= Math.min(GN - 1, (x + R) / 4); a++) if (this.dc[b * GN + a] === 1 && (a * 4 + 2 - x) ** 2 + (b * 4 + 2 - y) ** 2 <= R * R) return true; return false; }
  /* draw something only inside one area; bx = its bounds in units */
  inside(r, bx, fn, under) {
    if (this.dry) return; this.catchUp(); const c = this.layer(), k = this.k, B = this.box;
    const X = Math.max(0, Math.floor((bx[0] - B.x) * k) - 2), Y = Math.max(0, Math.floor((bx[1] - B.y) * k) - 2), W = Math.min(this.ink.width, Math.ceil((bx[2] - B.x) * k) + 2) - X, H = Math.min(this.ink.height, Math.ceil((bx[3] - B.y) * k) + 2) - Y;
    if (W <= 0 || H <= 0) return; this.touch(X, Y, W, H);
    const t = this.scratch(W, H); t.save(); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, W, H); t.beginPath(); t.rect(0, 0, W, H); t.clip(); t.setTransform(k, 0, 0, k, -B.x * k - X, -B.y * k - Y); t.lineCap = t.lineJoin = 'round';
    fn(t); t.globalCompositeOperation = r === regions(this.pg).bg ? 'destination-out' : 'destination-in'; t.imageSmoothingEnabled = true;
    // Scale the context: some Skia builds ignore destination-in when drawImage resizes a canvas.
    t.scale(1000 / RN, 1000 / RN); t.drawImage(this.mask(r), 0, 0); t.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (under) c.globalCompositeOperation = under; c.drawImage(t.canvas, 0, 0, W, H, X, Y, W, H); c.restore();
  }
  begin(o) {
    this.catchUp(); o.p = o.p || []; o._n = 0; o._l = o.h || 0; o._k = 0;
    // A first eraser stroke on a tracing sheet has no region either.
    if (!this.pg && !this.ops.length && o.e && themeOf(this.id) === 'paint') o.trace = 1;
    if (this.mode === 'paint' && this.pg.modern) {
      o.v2 = 1;
      if (this.pg.least === 25) o.v3 = 1;
    }
    if (o.guide && this.st && this.st[o.s]) { o._guide = traceGuide(this.st[o.s], o.guide, o.a, o.fit); o._path = []; }
    this.ops.push(o); return o;
  }
  add(o, x, y) {
    x = Math.round(x); y = Math.round(y); o.p.push(x, y);
    if (o._guide) o._path.push(...o._guide(x, y));
    this.seg(o);
  }
  /* draw the newest point of a stroke */
  seg(o, end, at) {
    const p = o._path || o.p, i = at ?? (p.length / 2 - 1); if (i < 0) return; const c = (o.z && o.r === undefined) || o.l ? this.layer() : this.c;
    const X = p[i * 2], Y = p[i * 2 + 1], ax = i ? p[i * 2 - 2] : X, ay = i ? p[i * 2 - 1] : Y, len = Math.hypot(X - ax, Y - ay);
    const m0 = i > 1 ? [(p[i * 2 - 4] + ax) / 2, (p[i * 2 - 3] + ay) / 2] : [ax, ay], m1 = i ? [(ax + X) / 2, (ay + Y) / 2] : [X, Y];
    if (this.dry) { if (end) return; o._l += len; if (o.m) this.reveal(o, ax, ay, X, Y); else this.note(o, ax, ay, X, Y, len); return; }
    const line = (t, w, k = 1, x = 0, y = 0) => {
      t.lineWidth = w * k; t.beginPath();
      if (end) { t.moveTo((m1[0] - x) * k, (m1[1] - y) * k); t.lineTo((X - x) * k, (Y - y) * k); }
      else if (!i) { t.moveTo((X - x) * k, (Y - y) * k); t.lineTo((X + .1 - x) * k, (Y - y) * k); }
      else { t.moveTo((m0[0] - x) * k, (m0[1] - y) * k); t.quadraticCurveTo((ax - x) * k, (ay - y) * k, (m1[0] - x) * k, (m1[1] - y) * k); }
      t.stroke();
    };
    if (o.r === undefined || o.m) { const h = o.w * (o.b === undefined ? .5 : 1.4) + 4, k = this.k, j = Math.max(0, i - 3); let a = 1e9, b = 1e9, e = -1e9, d = -1e9; for (let n = j; n <= i; n++) { a = Math.min(a, p[n * 2]); e = Math.max(e, p[n * 2]); b = Math.min(b, p[n * 2 + 1]); d = Math.max(d, p[n * 2 + 1]); } this.touch((a - h - this.box.x) * k, (b - h - this.box.y) * k, (e - a + h * 2) * k, (d - b + h * 2) * k); }
    if (o.m) { if (!end) { this.reveal(o, ax, ay, X, Y); o._l += len; } return; }
    // Some Skia builds clip destination-out strokes when the context is scaled down.
    if (o.e && o.r === undefined) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; line(c, o.w, this.k, this.box.x, this.box.y); c.restore(); }
    else if (o.r !== undefined) {
const q = o.w * (o.t ? .95 : .5) + 2; const b = [Math.min(m0[0], ax, m1[0], X) - q, Math.min(m0[1], ay, m1[1], Y) - q, Math.max(m0[0], ax, m1[0], X) + q, Math.max(m0[1], ay, m1[1], Y) + q]; if (this.qu && this.qu.o !== o) this.flush(); const u = this.qu; if (!u) this.qu = { o, b, i: [[i, end]] }; else { u.i.push([i, end]); u.b = [Math.min(u.b[0], b[0]), Math.min(u.b[1], b[1]), Math.max(u.b[2], b[2]), Math.max(u.b[3], b[3])]; }
    } else if (o.b === undefined) { c.strokeStyle = CO(o.c); line(c, o.w); }
    else if (isLineBrush(o.b)) {
      const col = o.b === 7 ? `hsl(${(o._l * .5) % 360} 100% 65%)` : GLOW[o.b];
      c.lineCap = !i || end ? 'round' : 'butt'; c.globalCompositeOperation = 'destination-over'; c.globalAlpha = .2; c.strokeStyle = col; line(c, o.w * 1.7); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineCap = 'round'; line(c, o.w * .8); c.strokeStyle = mix(col[0] === '#' ? col : '#ffffff', '#ffffff', .75);
      if (i > 1) { const j = i * 2, z = i > 2 ? [(p[j - 6] + p[j - 4]) / 2, (p[j - 5] + p[j - 3]) / 2] : [p[j - 4], p[j - 3]]; c.lineWidth = o.w * .2; c.beginPath(); c.moveTo(z[0], z[1]); c.quadraticCurveTo(p[j - 4], p[j - 3], m0[0], m0[1]); c.stroke(); } line(c, o.w * .2);   // the bright core of the piece before, which the new piece has just covered
    } else if (!end) {                             // stamps along the way
      const gap = o.w * .92, put = (x, y) => { const n = o._k++, s = o.w * (1.02 + rand(n + p[0]) * .3), im = stamp(o.b, 64); c.save(); c.translate(x, y); c.rotate((rand(n * 3 + p[1]) - .5) * .7); c.drawImage(im, -s, -s, s * 2, s * 2); c.restore(); };
      if (!i) { put(X, Y); o._n = gap; } else { let d = o._n; while (d <= len) { put(ax + (X - ax) * d / len, ay + (Y - ay) * d / len); d += gap; } o._n = d - len; }
    }
    if (end) return; o._l += len; this.note(o, ax, ay, X, Y, len);
  }
  // Short consecutive chunks let us reject most of a picture without touching
  // each sample. Keep the original order (including even indices) for ties.
  traceBlocks() {
    if (this._steps === this.st) return this._blocks;
    const blocks = [];
    for (const s of this.st) for (const r of s.runs) for (let start = 0; start < r.p.length; start += 12) {
      const end = Math.min(start + 12, r.p.length);
      let l = Infinity, t = Infinity, h = -Infinity, b = -Infinity;
      for (let i = start; i < end; i++) {
        const [x, y] = r.p[i];
        l = Math.min(l, x); t = Math.min(t, y); h = Math.max(h, x); b = Math.max(b, y);
      }
      blocks.push({s, r, start, end, l, t, h, b});
    }
    this._steps = this.st; this._blocks = blocks;
    return blocks;
  }
  /* remember what the stroke has covered */
  note(o, ax, ay, X, Y, len) {
    if (this.mute || o.join || o.learn >= 3) return;
    // Coverage is used by the next hint, never to stamp the guide onto the ink.
    if (o.fine) {
      if (this.dn) this.cells(ax, ay, X, Y, Math.max(9, o.w * .5 + 4), 2);
      return;
    }
    if (o.r !== undefined || o.z || this.mode === 'paint') {
      if (!this.grid) return;
      // A custom colour needs eight RGB comparisons, just once per colour change.
      if (!o.e && this._hue !== o.c) { this._hue = o.c; this._nearest = closest(o.c); }
      const n = Math.max(1, Math.ceil(len / (o.w / 4))), R = o.w / 2, fx = o.e ? 0 : (o.t || 0) * 8 + (this._nearest || 0) + 1;
      for (let j = 1; j <= n; j++) this.dab(ax + (X - ax) * j / n, ay + (Y - ay) * j / n, R, o.e ? 0 : 1, o.r, fx); return;
    }
    // Progress follows the finger even when the rendered line was nudged.
    const inkX = X, inkY = Y, inkA = ax, inkB = ay;
    if (o._path) {
      const p = o.p, i = p.length - 2;
      X = p[i]; Y = p[i+1]; ax = i ? p[i-2] : X; ay = i ? p[i-1] : Y;
      len = Math.hypot(X-ax, Y-ay);
    }
    if (o.e && this.dn) this.cells(ax, ay, X, Y, o.w / 2, 1);
    if (o.l) return;
    const dx = X - ax, dy = Y - ay, L2 = len * len || 1, tight = o.w / 2 + 7;
    const left = Math.min(ax, X), right = Math.max(ax, X), top = Math.min(ay, Y), bottom = Math.max(ay, Y);
    const blocks = this.traceBlocks();
    let fresh = 0, close = o.s, cd = 1e9;
    // The step we started on and the one nearest the finger get full tolerance.
    if (!o.e && !o.g && !o.guide) for (const block of blocks) {
      const x = Math.max(0, block.l - X, X - block.h), y = Math.max(0, block.t - Y, Y - block.b);
      if (x * x + y * y >= cd) continue;
      const p = block.r.p;
      for (let j = block.start; j < block.end; j += 2) {
        const d = (p[j][0] - X) ** 2 + (p[j][1] - Y) ** 2;
        if (d < cd) { cd = d; close = block.s.si; }
      }
    }
    for (const block of blocks) {
      const {s, r} = block;
      if (o.skip && o.s !== s.si) continue;
      // A nearby ear shouldn't complete itself while tracing the mane.
      // Leave pre-guide recordings on their original scoring rule.
      const tol = o.nib && s.si === o.s ? Math.min(s.tol, o.nib) :
        o.guide && s.si !== o.s ? Math.min(tight, 18) :
        (o.g && o.s === undefined) || s.si === close || s.si === o.s ? s.tol : Math.min(s.tol, tight);
      // The eraser touches actual ink, up to the step tolerance plus 8 guide units from its sample.
      const reach = o.e ? o.w / 2 + s.tol + 8 : tol;
      if (block.l > right + reach || block.h < left - reach || block.t > bottom + reach || block.b < top - reach) continue;
      const radius = o.e ? o.w / 2 : tol;
      for (let i = block.start; i < block.end; i++) {
        const v = r.cov[i], q = r.p[i];
        if (o.e && !v) continue;
        const x = o.e ? v.x : q[0], y = o.e ? v.y : q[1];
        if (x > right + radius || x < left - radius || y > bottom + radius || y < top - radius) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
        if (o.e) {
          if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < radius) r.cov[i] = null;
          continue;
        }
        const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
        if (d < tol && (!v || d < v.d)) {
          if (!v) fresh++;
          r.cov[i] = { x: inkA + t * (inkX - inkA), y: inkB + t * (inkY - inkB), d, c: this.key(o) };
        }
      }
    }
    this.fresh = (this.fresh || 0) + fresh;
  }
  dab(x, y, R, v, only, fx) {
    // Test only cell centres inside the brush bounds. Most have already been
    // painted in this colour, so check the effect before reading the area.
    const a = Math.max(0, Math.ceil((x - R - 2) / 4)), b = Math.min(GN - 1, Math.floor((x + R - 2) / 4));
    const c = Math.max(0, Math.ceil((y - R - 2) / 4)), d = Math.min(GN - 1, Math.floor((y + R - 2) / 4));
    const { grid, lab, got, fx: effects } = this;
    for (let j = c; j <= d; j++) {
      const dy = j * 4 + 2 - y;
      for (let i = a, n = j * GN + i; i <= b; i++, n++) {
        if ((effects[n] === fx && grid[n] === v) || (only !== undefined && lab[n] !== only)) continue;
        const dx = i * 4 + 2 - x;
        if (dx * dx + dy * dy > R * R) continue;
        effects[n] = fx;
        if (grid[n] !== v) { grid[n] = v; got[lab[n]] += v ? 1 : -1; }
      }
    }
  }
  finish(o) { if (o.p && o.p.length > 2) { this.seg(o, true); this.flush(); } else if (o.t && o.r !== undefined && this.pg && o.p.length) { const h = o.w, [x, y] = o.p; this.inside(o.r, [x - h, y - h, x + h, y + h], t => brushTap(t, o)); } this.flush(); if (o._guide) { delete o._guide; delete o._path; } }
  /* the bounds of an area in units; the paper round the picture has none */
  span(r) { const B = this.box, P = this.pg; if (r === regions(P).bg) return [B.x, B.y, B.x + B.w, B.y + B.h]; const M = P._sp || (P._sp = {}); if (M[r]) return M[r]; let a = GN, b = GN, c = -1, d = -1; for (let i = 0; i < this.lab.length; i++) if (this.lab[i] === r) { const x = i % GN, y = Math.floor(i / GN); if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return M[r] = [a * 4 - 8, b * 4 - 8, c * 4 + 12, d * 4 + 12]; }
  fillArea(r, c, grow, b, replace, pat, stamp) {                           // paint goes under what she has already painted
    const bx = this.span(r);
    this.inside(r, bx, t => {
      t.fillStyle = pat ? patternPaint(t,pat,c) : brushFill(t, b || 0, c);
      if (grow) { t.beginPath(); t.arc(grow[0], grow[1], grow[2], 0, 7); t.fill(); }
      else t.fillRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]);
      if (stamp) stampDetail(t, bx, b, c);
    }, replace ? 'source-over' : 'destination-over');
  }
  setArea(r, v, fx = 0, replace) { for (let i = 0; i < this.lab.length; i++) if (this.lab[i] === r) { this.grid[i] = v; if (replace || !v || !this.fx[i]) this.fx[i] = fx; } this.got[r] = v ? this.all[r] : 0; }
  wipe(r) { const B = this.box; this.inside(r, this.span(r), t => { t.fillStyle = '#000'; t.fillRect(B.x, B.y, B.w, B.h); }, 'destination-out'); this.setArea(r, 0); }
  /* put a whole saved drawing on the sheet */
  play(ops) {
    // Deferred views and miniatures may receive their source only here.
    if (!this.ops.length && !this.pg && modeOf(this.id, ops) === 'paint') {
      this.mode = 'paint'; this.st = this.dc = null; this.dn = 0;
      if (ops[0].v3) this.areas(colourPage(this.pic));
    }
    if (this.mode === 'paint' && !this.ops.length && ops.length && !ops[0].v3)
      this.areas(ops[0].v2 ? colourPage(this.pic, false) : this.pic);
    for (const o of ops) {
      if (o.m && o.p) {
        this.details(o,0,o.p.length); this.ops.push(o); continue;
      }
      if (o.k >= 2) { this.prepare(o); continue; }
      if (o.k) { this.mark(); continue; } if ((o.r !== undefined || o.f !== undefined || o.x !== undefined || o.z) && !this.pg) continue;
      if (o.f !== undefined) { this.fillArea(o.f, o.c, null, o.t, o.bkg, o.pat, o.stamp); this.setArea(o.f, 1, (o.t || 0) * 8 + closest(o.c) + 1, o.bkg); this.ops.push({ ...o }); continue; }
      if (o.x !== undefined) { this.wipe(o.x); this.ops.push({ ...o }); continue; }
      if (o.r !== undefined && !o.e && o.p.length > 2) { this.whole(o); continue; }
      const q = this.begin({ ...o, p: [] }); for (let i = 0; i < o.p.length; i += 2) this.add(q, o.p[i], o.p[i + 1]); this.finish(q);
    }
    if (this.st && (!this.pg || ops.some(o => o.k))) for (const s of this.st) s.done = this.ready(s); return this;
  }
  /* a saved drawing, everything about it but the paint; the paint comes from a ready view of the same drawing or, without one, waits for work() */
  load(ops, v) {
    this.dry = 1; try { this.play(ops); } finally { this.dry = 0; } if (!v) { this.todo = this.ops.slice(); this.ti = this.partAt = 0; if (!this.todo.length) this.todo = null; return this; }
    const B = this.box, same = this.fits(v); for (const [q, c] of [[v.ink, this.c], [v.pc, this.pc && this.pc.getContext('2d')]]) if (q && c) { c.save(); if (same) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(q, 0, 0); } else { c.imageSmoothingQuality = 'high'; c.drawImage(q, v.box.x, v.box.y, v.box.w, v.box.h); } c.restore(); }
    this.soft = !same || !!v.soft; return this;
  }
  fits(v) { const a = v.box, b = this.box; return Math.abs(v.k - this.k) < 1e-6 && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < .01 && v.ink.width === this.ink.width && v.ink.height === this.ink.height; }
  /* paint some of the strokes that wait, for ms milliseconds or n strokes; true = all is there */
  work(ms, n = 1e9) {
    const t = performance.now();
    while (this.todo) {
      const o=this.todo[this.ti];
      if ((o.m || o.fine) && o.p) {
        const end=Math.min(this.partAt+96,o.p.length);
        this.mute=1;
        try {
          if (o.m) this.details(o,this.partAt,end); // legacy reveal
          else {
            // Keep stamp spacing, colour phase and curve tangents across frames.
            if (!this.partAt) this.fineOp = { ...o, _l:o.h || 0, _k:0, _n:0 };
            for (let j=this.partAt;j<end;j+=2) this.seg(this.fineOp,false,j/2);
            if (end===o.p.length) { this.finish(this.fineOp); this.fineOp=null; }
          }
        } finally { this.mute=0; }
        this.partAt=end<o.p.length ? end : 0;
      } else this.paint(o);
      if (!this.partAt && ++this.ti >= this.todo.length) this.todo = null;
      else if (--n <= 0 || performance.now()-t > ms) return false;
    }
    return true;
  }
  catchUp() { if (this.todo && !this.mute) this.work(1e9); return this; }
  paint(o) {
    this.mute = 1; const ops = this.ops; this.ops = []; try {
      if (o.k >= 2) this.outlines(o); else if (o.k) { if (this.dn) this.small(); } else if (o.f !== undefined) this.fillArea(o.f, o.c, null, o.t, o.bkg, o.pat, o.stamp); else if (o.x !== undefined) { const B = this.box; this.inside(o.x, this.span(o.x), t => { t.fillStyle = '#000'; t.fillRect(B.x, B.y, B.w, B.h); }, 'destination-out'); }
      else if (o.r !== undefined && !o.e && o.p.length > 2) this.lines(o); else { const q = this.begin({ ...o, p: [] }); for (let i = 0; i < o.p.length; i += 2) this.add(q, o.p[i], o.p[i + 1]); this.finish(q); }
    } finally { this.mute = 0; this.ops = ops; }
  }
  /* a saved colouring stroke in one go */
  whole(o) {
    const q = this.begin({ ...o, p: o.p.slice() }), p = q.p, n = p.length; this.lines(q);
    for (let i = 0; i < n; i += 2) { const x = p[i ? i - 2 : 0], y = p[i ? i - 1 : 1]; this.note(q, x, y, p[i], p[i + 1], Math.hypot(p[i] - x, p[i + 1] - y)); }
  }
  lines(o) {
    const q = o, p = q.p, n = p.length, h = o.w * (o.t ? .95 : .5) + 2; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (let i = 0; i < n; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); }
    this.inside(o.r, [a - h, b - h, c + h, d + h], t => { if (o.t) { if (ONCE.has(o.t)) { brush(t, { ...q, all: 1 }, n / 2 - 1); return; } const v = { ...q, p: [], _k: 0, _n: 0 }; for (let i = 0; i < n / 2; i++) { v.p.push(p[i * 2], p[i * 2 + 1]); brush(t, v, i); } brush(t, v, n / 2 - 1, true); return; } t.strokeStyle = o.pat ? patternPaint(t,o.pat,o.c) : CO(o.c); t.lineWidth = o.w; t.beginPath(); t.moveTo(p[0], p[1]); for (let i = 2; i < n; i += 2) t.quadraticCurveTo(p[i - 2], p[i - 1], (p[i - 2] + p[i]) / 2, (p[i - 1] + p[i + 1]) / 2); t.lineTo(p[n - 2], p[n - 1]); t.stroke(); });
  }
  redo() { const a = this.ops, was = this.st && this.st.map(s => s.done); this.ops = []; this.reset(); this.play(a); if (was) this.st.forEach((s, i) => { s.done = was[i]; }); }

  /* --- is a traced part ready --- */
  gaps(s) { const out = []; for (const r of s.runs) { let a = -1; for (let i = 0; i <= r.p.length; i++) { const no = i < r.p.length && !r.cov[i]; if (no && a < 0) a = i; if (!no && a >= 0) { out.push({ r, a, b: i, n: i - a }); a = -1; } } } return out; }
  share(s) { let n = 0; for (const r of s.runs) for (const v of r.cov) if (v) n++; return n / s.n; }
  ready(s) {
    if (this.share(s) < .85) return false; const lim = 80 * this.pt / 10;
    for (const g of this.gaps(s)) if (g.n > lim) return false;
    return s.runs.every(r => r.cov.filter(v => v).length >= r.cov.length * .6);
  }
  colourOf(s) { const n = {}; let b = null; for (const r of s.runs) for (const v of r.cov) if (v) { n[v.c] = (n[v.c] || 0) + 1; if (b === null || n[v.c] > n[b]) b = v.c; } return b === null ? null : typeof b === 'string' && b[0] === '#' ? b : +b; }
  /* small strokes that close the gaps of a part */
  patches(s, w) {
    const c = this.colourOf(s) || 0, out = [], prev = this.ops.filter(o => o.b === 7).pop();
    for (const g of this.gaps(s)) {
      if (g.r.p.length <= 26 && this.ops.some(o => o.s === s.si && o.nib)) continue;
      const near = i => { const v = g.r.cov[i], q = g.r.p[i]; return v && v.c === c && Math.hypot(v.x - q[0], v.y - q[1]) < 30 ? v : null; }, p = [], A = near(g.a - 1), Z = near(g.b); if (A) p.push(A.x, A.y); for (let i = g.a; i < g.b; i += 2) p.push(...g.r.p[i]); if (Z) p.push(Z.x, Z.y); else p.push(...g.r.p[g.b - 1]);
      out.push({ ...(this.mode === 'dark' ? { b: c } : { c }), ...(c === 7 && prev ? { h: Math.round(prev._l) } : {}), w, g: 1, s: s.si, p: p.map(Math.round) });
    }
    return out;
  }
  /* the outline of a part as she drew it: our shape moved to where her line went */
  own(p) { const f = i => this.st.find(q => q.parts.includes(i)), n = p.no && p.role === 'sun' && f(p.i + 1); return f(p.i) || (n && n.done ? n : undefined); }
  hers(p) {
    const s = this.own(p); if (!s) return p.d;
    const pts = []; for (const r of s.runs) { const d = r.p.map((q, i) => r.cov[i] ? [r.cov[i].x - q[0], r.cov[i].y - q[1]] : null); r.p.forEach((q, i) => { let x = 0, y = 0, n = 0; for (let j = i - 3; j <= i + 3; j++) if (d[j]) { x += d[j][0]; y += d[j][1]; n++; } if (n) pts.push([q[0], q[1], x / n, y / n]); }); }
    return p.d.map(c => {
      const N = c.p.length, sh = c.p.map(q => { let b = null, m = 16 * 16; for (const a of pts) { const e = (a[0] - q[0]) ** 2 + (a[1] - q[1]) ** 2; if (e < m) { m = e; b = a; } } return b ? [b[2], b[3]] : null; });
      const known = []; sh.forEach((v, i) => v && known.push(i)); if (!known.length) return c;
      return { z: c.z, p: c.p.map((q, i) => { let v = sh[i]; if (!v) { let a = i, b = i, da = 0, db = 0; while (!sh[(a + N) % N]) { a--; da++; } while (!sh[b % N]) { b++; db++; } const A = sh[(a + N) % N], B = sh[b % N], t = da / (da + db); v = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; } return [q[0] + v[0], q[1] + v[1]]; }) };
    });
  }
  /* colour the inside of a finished traced drawing. phase 1: colour, shadows and patches under her ink; 2: nose, mouth, blush, clothes over it */
  tints(ctx, only, phase) {
    const hand = this.ops.some(o => o.fine);
    if (hand && phase === 2) return;
    const lum = h => { const [r, g, b] = rgb(h); return r * .3 + g * .59 + b * .11; }, dark = this.mode === 'dark', P = this.pic, T = [], has = new Set(P.parts.map(p => p.n).filter(Boolean)); ctx.lineCap = ctx.lineJoin = 'round';
    if (!P._late) P._late = new Set(P.parts.filter(p => p.d && !p.s && !p.on && !P.parts.some(q => q.i > p.i && q.s && q.d && !isLine(q) && p.d.some(c => c.p.some((v, k) => k % 4 === 0 && inPoly(q.d, v))))).map(p => p.i));   // nothing traced lies over these
    const small = p => !!(P._late.has(p.i) && !(p.role === 'sun' && p.no) && !(p.keep && !p.solid) && (p.solid || p.no || isLine(p) || (b => Math.hypot(b[2] - b[0], b[3] - b[1]) < 330)(bounds(p.d))));
    /* a detail in the colours of the part it lies on: lighter stays lighter, darker stays darker */
    const seen = p => { if (!this.dn) return false; let a = 0, n = 0; for (const c of p.d) c.p.forEach((q, i) => { if (i % 3) return; const v = this.dc[Math.floor(clampG(q[1])) * GN + Math.floor(clampG(q[0]))]; n++; if (v === 2) a++; }); return a > n * .3; };
    const detail = (p, ub, uf) => {
      if (!p.no && (hand || seen(p)) && (p.solid || isLine(p))) return;
      const closed = !isLine(p); if (p.solid) { trail(ctx, p.d); ctx.fillStyle = dark ? '#fff' : p.f && lum(p.f) > 60 ? p.f : DARKLINE; ctx.fill(); return; }
      const [pr, pg, pb] = p.f ? rgb(p.f) : [0, 0, 0], own = p.keep || p.no || (!dark && !p.on && pr > 190 && pr - pg > 90 && pb > 90 && pr > pb), lite = p.f && lum(p.f) >= (uf ? lum(uf) : 170), f = p.f && (own ? p.f : lite ? mix(ub, '#ffffff', dark ? .3 : .62) : mix(ub, darker(ub, .8), .3));
      if (closed && f) volume(ctx, p.d, f, p.keep ? p.f2 : 0, !p.keep || p.no);
      if (!p.no && !hand) { const w = p.w || (closed ? p.on ? 0 : 9 : 9), hot = p.ln && !p.f && (([a, b, c]) => a > 190 && a - b > 70 && c > 70 && a > c)(rgb(p.ln)), col = own || hot ? p.ln || (p.f ? darker(p.f, .56) : DARKLINE) : dark ? '#ffffff' : p.f ? darker(ub, .6) : lum(p.ln || DARKLINE) < 90 ? DARKLINE : lum(p.ln) > 205 ? mix(ub, '#ffffff', .6) : darker(ub, .5); if (w) { if (!closed && p.tap) { ctx.fillStyle = col; taper(ctx, p.d, w, p.tap); } else { ctx.lineWidth = w; ctx.strokeStyle = col; trail(ctx, p.d); ctx.stroke(); } } }
    };
    const inside = (p, d, base) => { const K = kids(P, p); if (!K.length) return; ctx.save(); trail(ctx, d); ctx.clip(); K.forEach(q => detail(q, base, p.f)); ctx.restore(); };
    for (const p of P.parts) {
      if (!p.d || (p.on && has.has(p.on))) continue;
      const s = this.own(p), closed = !isLine(p), out = only && !only(p), ck = s ? this.colourOf(s) : null, base = ck === null ? (dark ? '#2c2166' : '#ffffff') : dark ? GLOWFILL[ck] : SO(ck);
      if (s && !s.done && !this.whole1) { if (closed) T.push({ p, base: p.f || base, d: p.d }); if (phase !== 2 && !out) drawPic(ctx, P, 'ready', { only: q => q === p }); continue; }
      if (s && closed) { const d = this.hers(p); T.push({ p, base, d }); if (phase === 2 || out) continue; volume(ctx, d, base, dark ? mix(base, '#ffffff', .12) : mix(base, SO(ck) || base, .5)); inside(p, d, base); continue; }
      if (s || out || (phase && (phase === 2) !== small(p))) continue;
      const q = p.d[0].p.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]).map(v => v / p.d[0].p.length), u = [...T].reverse().find(t => inPoly(t.d, q)), ub = u ? u.base : dark ? '#4a3d99' : '#ffe08a';
      detail(p, ub, u && u.p.f); if (closed) inside(p, p.d, p.keep ? p.f : ub);
    }
  }
}
function inPoly(d, q) { let r = false; for (const c of d) { if (!c.z) continue; const P = c.p; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; } return r; }

/* the lines of a sheet on a clear ground, to lie over the paint. ink(p): only the lines of these parts */
// Keep the mask as sparse horizontal spans. An image copied or patterned
// from a large canvas can keep another bitmap alive on every repaint.
function detailStencil(pic, px, only) {
  const n=Math.ceil(px/96), tiles=new Array(n*n);
  const c=newCanvas(px,px), z=c.getContext('2d',{willReadFrequently:true});
  const a=linePixels(z,pic,px,p=>!p.s,false,only,.85).data;
  free(c);
  for(let y=0;y<px;y++){
    let x=0;
    while(x<px) {
      if (a[(y*px+x)*4+1]>140) { x++;continue; }
      const start=x, i=Math.floor(x/96), limit=Math.min(px,(i+1)*96);
      while(x<limit && a[(y*px+x)*4+1]<=140)x++;
      const t=Math.floor(y/96)*n+i;
      (tiles[t] ||= new Path2D()).rect(start,y,x-start,1);
    }
  }
  return {tiles,n,u:px/1000};
}
function linePixels(c,pic,px,ink,thin,only,kw) {
  c.fillStyle='#fff';c.fillRect(0,0,px,px);c.scale(px/1000,px/1000);
  drawPic(c,pic,'lines',{line:'#000000',ink,thin,only,kw});
  return c.getImageData(0,0,px,px);
}
function lineSheet(pic, px, col, ink, thin, only, kw) {
  const cv = newCanvas(px, px), c = cv.getContext('2d', { willReadFrequently: true });
  const im = linePixels(c,pic,px,ink,thin,only,kw), a = im.data, [r, g, b] = rgb(col || DARKLINE);
  for (let i = 0; i < a.length; i += 4) { a[i + 3] = 255 - a[i + 1] < 40 ? 0 : Math.min(255, (255 - a[i + 1]) * 1.15); a[i] = r; a[i + 1] = g; a[i + 2] = b; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.putImageData(im, 0, 0); const out = newCanvas(px, px); out.getContext('2d').drawImage(cv, 0, 0); free(cv); return out;
}
