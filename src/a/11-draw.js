/* The drawing screen: colours down the left side, the rubber at the bottom, one picture on the paper. */
const Draw = {
  ...lensTools,
  ...spillTools,
  ...lessonTools,
  ...drawingTools,
  size: 1, clock: 0, cust: '#19b5a5', last: [], pan: null,
  br: 0, stage: 0, bs: [],
  open(id, paintNow = false, traceNow = false) {
    if (scr === Draw) { Draw.leave(); scr = null; }
    this.id = id; go(this);
    if (paintNow && this.stage < 2) this.colour();
    if (traceNow && this.stage === 2 && this.mode !== 'paint') {
      // A blank template is just a mode switch. Preserve a painted version
      // behind the new sheet, recoverable with Undo.
      if (this.sh.ops.length === 1 && this.sh.ops[0].k === 2) this.undo();
      else this.fresh();
    }
  },
  enter() {
    const id = this.id, r = Box.get(id); this.mode = modeOf(id);
    free(this.example); this.example = null; this.menu = false; this.peek = 0; this.lesson = ownLesson(r.o);
    this.bucket = this.dragPaper = false; this.pinch = null; this.changed = false; this.waiting = []; this.cheerAt = 0; this.stage = this.mode === 'paint' || r.o.some(o => o.k) ? 2 : 0; this.lv = []; this.lvAt = 0; this.hinted = 0;     // stage 0: the outline, 1: the small lines, 2: colouring
    this.rec = r; this.past = []; this.next2 = []; this.pan = null; this.sel = null; this.rub = false; this.act = null; this.fin = 0; this.jobs = []; this.late = null; this.unbase(); this.shown = -9; this.touched = T; this.showed = 0; this.t0 = T; this.lastLift = -9; this.cur = 0; this.look = { x: 0, y: .2 }; this.blinkAt = T + 2; this.sh = null; this.hopAt = 0; this.pend = 0; this.lay();
    if (!this.personal() && !this.sh.pg && this.sh.st && (r.d || this.sh.st.every(s => s.done))) { this.end(true); if (this.sh.pg) this.stage = 2; }
  },
  st() { return this.stage === 2 || this.personal() ? null : this.sh.st; },
  /* a clean sheet; the old drawing stays in the gallery until the new one is there */
  fresh() { const r = this.rec; if (this.act) this.lift(this.act); if (!this.sh.ops.length && r.q) { r.o = r.q; r.q = null; r.d = r.q1 ? 1 : 0; this.sh.ops = r.o; this.sh.free(); this.sh = null; Box.save(this.id); Snd.pop(2); this.enter(); return; } r.q1 = r.d; this.jobs.forEach(j => j(1)); this.jobs = []; this.shelve(); r.q = this.sh.ops; r.o = []; r.d = 0; r.pt = 0; this.sh.free(); this.sh = null; Box.save(this.id); Snd.pop(2); const s = this.sel; this.enter(); if (this.mode === 'paint') { this.sel = s; this.shown = T; } },
  leave() { this.stopWarning(); free(this.example); this.example = null; this.resumeInk(true); this.past = []; this.next2 = []; if (this.act) this.lift(this.act); this.jobs.forEach(j => j(1)); this.jobs = []; this.settle(true); this.keep(); Box.flush(); Gallery.forget(this.id); this.shelve(); this.unbase(); this.sh.free(); free(this.top, this.pale, this.bold, this.way, this.colP); this.pale = this.bold = this.sh = this.top = this.way = this.colP = null; },
  /* the painted layers go into a view, so that nothing has to be painted again */
  shelve() { const g = this.sh; if (this.late) { this.late = null; return; } if (this.nx) { this.nx.free(); this.nx = null; return; } if (g && !g.todo && g.ink) Views.keep(this.id, g); },
  /* she starts to change the drawing while its finer copy is still being painted: this one is good enough */
  settled() { if (this.nx) { this.nx.free(); this.nx = null; this.sh.soft = true; } },
  keep() { if (!this.sh) return; const r = this.rec; if (r.o === this.sh.ops && !this.changed) return; r.o = this.sh.ops; this.changed = false; if (!r.o.length && !r.q && !r.t) return; Box.save(this.id); },
  lay(now) {                                       // now: other strokes than those on the sheet
    const cw = colW(), g = W < 600 ? 6 : 12; const strip = this.stage === 2 && tall() ? 118 : 0; this.P = { x: cw + g, y: g + toolHeight(), w: W - cw - g * 2, h: H - g * 2 - strip - toolHeight() }; const P = this.P, u = Math.min(P.w, P.h) * .985 / 1000; this.dragPaper = false; this.zoom = 1; this.u = this.baseU = u; this.ox = P.x + P.w / 2 - 500 * u; this.oy = P.y + P.h / 2 - 500 * u;
    const box = { x: (P.x - this.ox) / u, y: (P.y - this.oy) / u, w: P.w / u, h: P.h / u }, ops = now || (this.sh ? this.sh.ops : this.rec.o), was = this.sh && this.sh.st ? this.sh.st.map(s => s.done) : []; this.unbase(); if (this.sh) { this.sh.flush(); this.shelve(); this.sh.free(); } free(this.top); this.rec.pt = Math.max(1 / u, this.rec.pt || 0);
    // Keep enough pixels for fine detail on phones without a zoom-sized bitmap.
    const resolution = Math.max(u * DPR, Math.min(.9, Math.sqrt(1.8e6 / (box.w * box.h))));
    this.sh = new Sheet(this.id, resolution, box, this.rec.pt); { const v = Views.of(this.id, ops); if (v && this.sh.fits(v) && !v.soft) this.sh.load(ops, v); else if (Views.cheap(ops)) this.sh.play(ops); else { this.sh.load(ops, v); if (v) this.nx = new Sheet(this.id, resolution, box, this.rec.pt).load(ops); } this.hurry = 0; } if (this.sh.ops.length === ops.length) this.sh.ops = ops.slice(); was.forEach((d, i) => { if (d) this.sh.st[i].done = true; }); this.rec.o = this.sh.ops;
    this.top = this.mode === 'paint' ? lineSheet(this.sh.pg, Math.round(1000 * this.sh.k)) : null; this.lv = liveOf(this.sh.fx);
    const small = W < 600 || H < 600; this.wid = (this.stage === 2 ? (small ? 32 : 42) : this.mode === 'dark' ? Math.min(34, Math.max(16, 1000 * u * .055)) : Math.min(small ? 14 : 18, 1000 * u * .03)) / u;
    // eight round things and the rubber
    const cb = colB(), low = H < 480, own = !(this.mode === 'dark' && this.stage < 2); this.slots = [];                 // the eight colours, any colour, the last five, the rubber
    if (low) { const ch = own ? (H - 12) / 6.1 : (H - 66) / 4; for (let i = 0; i < 8; i++) this.slots.push({ i, x: cb / 2 * (i % 2 + .5), y: 6 + ch * (Math.floor(i / 2) + .5), r: Math.min(ch * .43, cb * .2) }); if (own) { this.slots.push({ i: 8, x: cb * .75, y: 6 + ch * 4.5, w: cb * .4, h: ch * .72, r: ch * .36 }, { i: 9, x: cb * .25, y: 6 + ch * 4.5, r: Math.min(ch * .44, cb * .2) }); for (let j = 0; j < 5; j++) this.slots.push({ i: 10 + j, x: cb * (j + .5) / 5, y: 6 + ch * 5.55, r: Math.min(ch * .3, cb * .085) }); } else this.slots.push({ i: 8, x: cb / 2, y: H - 33, w: cb * .74, h: 38, r: 27 }); }
    else { const rub = clamp(H * .085, 46, 70), sm = own ? clamp(H * .05, 27, 40) : 0, wh = own ? clamp(H * .085, 46, 66) : 0, ch = (H - 14 - rub - wh - sm * 3) / 8; for (let i = 0; i < 8; i++) this.slots.push({ i, x: cb / 2, y: 6 + ch * (i + .5), r: Math.min(ch * .41, cb * .36) }); this.slots.push({ i: 8, x: cb / 2, y: H - 5 - rub / 2, w: cb * .74, h: rub * .72, r: rub / 2 });
      if (own) { const y = 6 + ch * 8; this.slots.push({ i: 9, x: cb / 2, y: y + wh / 2, r: wh * .43 }); for (let j = 0; j < 5; j++) this.slots.push({ i: 10 + j, x: cb / 2 + (j === 4 ? 0 : (j % 2 ? 1 : -1) * Math.min(sm * .52, cb * .22)), y: y + wh + sm * (Math.floor(j / 2) + .5), r: sm * .43 }); } }
    // the brushes: a second column, or two rows under the paper on a phone
    this.bs = []; if (this.stage === 2) for (let i = 0; i < 14; i++) { if (tall()) { const c6 = (W - cb - 8) / 7; this.bs.push({ i, x: cb + 4 + c6 * (i % 7 + .5), y: H - 118 + 30 + Math.floor(i / 7) * 58, r: Math.min(26, c6 * .48) }); } else { const two = H < 480 ? 2 : 1, n = 14 / two, bh = (H - 12) / n; this.bs.push({ i, x: cb + (two === 2 ? 26 + 52 * (i % 2) : 38), y: 6 + bh * (Math.floor(i / two) + .5), r: Math.min(bh * .46, two === 2 ? 24 : 31) }); } }
  },
  U(p) {
    const a = (p.x-this.ox)/this.u, b = (p.y-this.oy)/this.u;
    return this.personal() && this.act && !this.dragPaper ? [clamp(a,0,1000),clamp(b,0,1000)] : [a,b];
  },
  /* --- picture --- */
  draw(c, dt) {
    const S = SECT[sectOf(this.id)], P = this.P, sh = this.sh, m = this.mode, dark = m === 'dark', pic = PICS[this.id], B = sh.box;
    this.paints(); this.resumeInk(); this.jobs = this.jobs.filter(j => !j()); if (this.pend && T > this.pend && !this.act) { this.pend = 0; this.settle(); }
    sh.flush(); this.part = this.quick(c, dark, pic, dt); if (this.part) return; if (!this.busy) this.clock += dt;
    c.fillStyle = S.bg; c.fillRect(0, 0, W, H); c.fillStyle = S.side; c.fillRect(0, 0, colW(), H);
    this.under(c); c.save(); c.beginPath(); c.rect(P.x, P.y, P.w, P.h); c.clip(); this.drawingPaper(c,dark,P.x,P.y,P.w,P.h);
    // hop of joy
    c.translate(this.ox, this.oy); c.scale(this.u, this.u); let hop = 0, sq = 1; const up = Math.min(110, Math.max(24, (pic._top === undefined ? pic._top = Math.min(...pic.parts.filter(p => p.d && !p.on).map(p => bounds(p.d)[1])) : pic._top) - B.y - 24)); const joy = this.fin || this.cheerAt; if (joy && !this.spill) { const t = T - joy - .6; if (T > joy + .6 && t < 1.1) { const q = t < .55 ? t / .55 : (t - .55) / .55; hop = Math.sin(q * Math.PI) * (t < .55 ? up : up / 2); sq = 1 + Math.sin(q * Math.PI) * .05; if (this.act) { hop = 0; sq = 1; } } }
    this.hops = !!hop || sq !== 1; if (this.hops) { c.translate(500, 960 - hop); c.scale(2 - sq, sq); c.translate(-500, -960); }
    this.sheet(c, m, dark); this.look2(dt, pic); this.face(c, pic, dark); c.restore(); this.hops = false; this.round(c);
    this.palette(c); if (this.rub && this.act && this.act.ink) this.ring(c);
    this.hand(c); this.buttons(c); this.warning(c);
    if (this.menu) { this.guideChoices(c); return; }
    if (this.pan) { this.btns = []; this.drawPanel(c); } Fx.draw(c, dt); this.lens(c);
  },
  /* a full drawing is painted a little in every frame */
  paints() {
    if (this.late) { if (this.grow(28)) { const at = this.late; this.late = null; this.sh.take(this.bk.g); this.put(at); } return; }
    const g = this.nx || this.sh; if (!g.todo) { this.ahead(); return; } if (!g.work(this.hurry ? 14 : 9, Math.ceil(Views.quota))) return; if (!this.nx) { this.sh.soft = false; this.lvAt = 0; return; }
    const n = this.nx, s = this.sh; [n.ink, s.ink, n.c, s.c, n.pc, s.pc] = [s.ink, n.ink, s.c, n.c, s.pc, n.pc]; n.free(); this.nx = null; s.soft = false; s.touch(0, 0, s.ink.width, s.ink.height);
  },
  /* the shadow under the paper: only the strip that shows, not a sheet as big as the paper */
  under(c) { const P = this.P; c.fillStyle = 'rgba(60,10,40,.2)'; c.fillRect(P.x, P.y + P.h, P.w, 4); },
  /* the paper is painted square, which is much cheaper than a round clip around big pictures; then the ground and the shadow go over its four corners */
  round(c) {
    const P = this.P, r = Math.min(22, P.w/3, P.h/3);
    const cut = () => {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(r, 0); c.quadraticCurveTo(0, 0, 0, r); c.closePath();
      c.fillStyle = SECT[sectOf(this.id)].bg; c.fill();
    };
    for (const sx of [1,-1]) {
      c.save(); c.translate(P.x + (sx < 0 ? P.w : 0), P.y); c.scale(sx, 1); cut();
      c.translate(0, P.h); c.scale(1, -1); cut();
      c.fillStyle = 'rgba(60,10,40,.2)'; c.fill(); c.translate(0, -4); cut(); c.restore();
    }
  },
  /* paint, small effects, ink and lines, in picture units; s = only this part of it. A layer made for this screen is copied pixel by pixel */
  sheet(c, m, dark, s) {
    const sh = this.sh, B = sh.box, k = sh.k, put = (im, x, y, w, h) => { const z = this.u * DPR; if (!this.hops && Math.abs(im.width - w * z) < 1.01 && Math.abs(im.height - h * z) < 1.01) { const X = Math.round((this.ox + (x + w / 2) * this.u) * DPR - im.width / 2), Y = Math.round((this.oy + (y + h / 2) * this.u) * DPR - im.height / 2), q = s ? [(this.ox + s[0] * this.u) * DPR - X, (this.oy + s[1] * this.u) * DPR - Y, (this.ox + s[2] * this.u) * DPR - X, (this.oy + s[3] * this.u) * DPR - Y] : [0, 0, 1e9, 1e9], a = Math.max(0, Math.floor(q[0])), b = Math.max(0, Math.floor(q[1])); lay1(c, im, X + a, Y + b, a, b, Math.min(im.width, Math.ceil(q[2])) - a, Math.min(im.height, Math.ceil(q[3])) - b); return; } if (!s) { c.drawImage(im, x, y, w, h); return; } const f = im.width / w, a = Math.max(0, Math.floor((s[0] - x) * f)), b = Math.max(0, Math.floor((s[1] - y) * f)), e = Math.min(im.width, Math.ceil((s[2] - x) * f)), d = Math.min(im.height, Math.ceil((s[3] - y) * f)); if (e > a && d > b) c.drawImage(im, a, b, e - a, d - b, x + a / f, y + b / f, (e - a) / f, (d - b) / f); };
    if (sh.pc) put(sh.pc, B.x, B.y, B.w, B.h); if (this.stage < 2 && !this.personal()) this.guides(c, dark, put);
    if (this.stage === 2 && T > this.lvAt && !this.busy) { this.lvAt = T + .35; this.lv = liveOf(sh.fx); } if (m !== 'paint') drawLive(c, this.lv, this.clock);
    put(sh.ink, B.x, B.y, B.w, B.h); if (m === 'paint') drawLive(c, this.lv, this.clock); if (this.top) put(this.top, 0, 0, 1000, 1000);
  },
  /* where the colours and brushes lie, and where the buttons lie on the paper */
  sides() { return [[0, 0, colW() + 10, H], ...(this.bs.length && tall() ? [[0, H - 126, W, H]] : [])]; },
  corners() {
    const P = this.P;
    return [[P.x-3, 0, W, P.y], [P.x, P.y + P.h - 180, P.x + 180, P.y + P.h], [W-224, P.y + P.h - 115, W, P.y + P.h]];
  },
  /* she is drawing now, or has just lifted the finger: nothing else on the sheet moves, so the finger gets all the time */
  quick(c, dark, pic, dt) {
    const a = this.act, sh = this.sh, P = this.P, joy = this.fin || this.cheerAt, busy = this.busy = !!a || !!sh.todo || !!this.nx || T - this.touched < 1.2;
    const key = [busy, this.menu, this.lesson, T<this.peek, !!sh.todo, !!this.late, this.stage, this.bucket, this.dragPaper, this.zoom, this.ox, this.oy, this.cur, this.fin, this.cheerAt, W, H, DPR, this.sel === null, !!this.pan, sh.st ? sh.st.filter(v => v.done).length : 0].join(), same = key === this.qkey && sh === this.qsh; this.qkey = key; this.qsh = sh;
    const pal = [this.sel, this.rub, this.br, this.cust, this.last.join(), this.pslot, this.pbr].join(), but = [this.personal() && sh.ops.length,sh.ops.length > 0, this.next2.length > 0, this.size, this.seen(), pressed, this.fin ? T > this.fin + .9 : this.stage === 2 && this.painted()].join(), pal0 = this.qpal, but0 = this.qbut; this.qpal = pal; this.qbut = but;
    if (this.menu || this.spill || T<this.peek || !busy || !same || still || sh.todo || this.late || this.pan || (this.sel === null && !this.rub) || (joy && T - joy < 2) || T - this.t0 < 1.3 || (this.shown > 0 && T - this.shown < 1)) { sh.dirt = null; this.qfx = null; this.qrub = null; this.eyeN = 0; this.eyed = null; return false; }
    this.goal = null; const u = this.u, R = [], add = (x, y, X, Y) => { x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); X = Math.min(W, Math.ceil(X)); Y = Math.min(H, Math.ceil(Y)); if (X > x && Y > y) R.push([x, y, X, Y]); };
    if (sh.dirt) { const d = sh.dirt, k = 1 / sh.k * u; add(Math.max(P.x, this.ox + sh.box.x*u + d[0]*k - 3), Math.max(P.y, this.oy + sh.box.y*u + d[1]*k - 3), Math.min(P.x + P.w, this.ox + sh.box.x*u + d[2]*k + 3), Math.min(P.y + P.h, this.oy + sh.box.y*u + d[3]*k + 3)); sh.dirt = null; }
    if (pal !== pal0 || this.later) this.sides().forEach(q => add(...q)); if (but !== but0) this.corners().forEach(q => add(...q));
    const fx = Fx.a.length ? Fx.a.reduce((q, p) => [Math.min(q[0], p.x - 14), Math.min(q[1], p.y - 14), Math.max(q[2], p.x + 14), Math.max(q[3], p.y + 14)], [1e9, 1e9, -1e9, -1e9]) : null; for (const q of [fx, this.qfx]) if (q) add(q[0] - 14, q[1] - 14, q[2] + 14, q[3] + 14); this.qfx = fx;
    if (this.qrub) { add(...this.qrub); this.qrub = null; } if (this.rub && a && a.ink) { const q = this.wid2() * u / 2 + 4; this.qrub = [a.x - q, a.y - q, a.x + q, a.y + q]; add(...this.qrub); }
    this.eyeT = (this.eyeT || 0) + dt; if (++this.eyeN > 3) { this.eyeN = 0; this.look2(this.eyeT, pic); this.eyeT = 0; const o = this.eyed || [9, 9], n = [this.look.x, this.look.y, this.blink]; if (Math.hypot(n[0] - o[0], n[1] - o[1]) > .012 || o[2] !== n[2]) this.eyed = n; if (this.eyed === n) for (const e of pic.eyes || []) { const q = (e.r || 60) * 1.75; add(this.ox + (e.x - q) * u, this.oy + (e.y - q) * u, this.ox + (e.x + q) * u, this.oy + (e.y + q) * u); } }
    // pieces that touch become one
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const p = R[i], q = R[j]; if (p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]) { R[i] = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]; R.splice(j, 1); i = -1; break; } }
    this.lensDamage(add, R);
    const g = 22, Z = SECT[sectOf(this.id)], hit = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3], paper = [P.x, P.y, P.x + P.w, P.y + P.h];
    for (const q of R) {
      const w = q[2] - q[0], h = q[3] - q[1], inn = q[0] >= P.x && q[1] >= P.y && q[2] <= paper[2] && q[3] <= paper[3], edge = !inn || ((q[0] < P.x + g || q[2] > paper[2] - g) && (q[1] < P.y + g || q[3] > paper[3] - g)); c.save(); c.beginPath(); c.rect(q[0], q[1], w, h); c.clip();
      if (edge) { c.fillStyle = Z.bg; c.fillRect(q[0], q[1], w, h); c.fillStyle = Z.side; c.fillRect(0, 0, colW(), H); this.under(c); }
      if (hit(q, paper)) { c.save(); if (edge) { c.beginPath(); c.rect(P.x, P.y, P.w, P.h); c.clip(); } this.drawingPaper(c,dark,q[0],q[1],w,h); c.translate(this.ox, this.oy); c.scale(u, u); this.sheet(c, this.mode, dark, [(q[0] - this.ox) / u - 2, (q[1] - this.oy) / u - 2, (q[2] - this.ox) / u + 2, (q[3] - this.oy) / u + 2]); this.face(c, pic, dark); c.restore(); if (edge) this.round(c); }
      if (this.sides().some(v => hit(q, v))) this.palette(c); if (this.rub && a && a.ink) this.ring(c); this.btns = []; this.buttons(c); c.restore();
    }
    if (Fx.a.length) Fx.draw(c, dt); this.lens(c,true); return true;
  },
  calm() { return T - this.t0 > 3 && T - this.touched > 1.2 && !this.late && !this.sh.todo && !this.jobs.length && !(this.pan && T - this.pan.t < .6) && !(this.fin && T - this.fin < 3) && !(this.cheerAt && T - this.cheerAt < 3); },
  ring(c) { const a = this.act; c.lineWidth = 3; c.strokeStyle = '#8a7fb0'; disc(c, a.x, a.y, this.wid2() * this.u / 2, 'rgba(255,255,255,.6)'); c.stroke(); },
  /* the drawing to trace, in solid lines: all of it pale, the part to draw now strong, a light runs along it to show the way */
  guides(c, dark, put = (im, x, y, w, h) => c.drawImage(im, x, y, w, h)) {
    const sh = this.sh, pt = 1 / this.u, pic = PICS[this.id], px = Math.round(1000 * sh.k), eyes = (pic.eyes || []).length, a = this.shown < 0 ? 1 : this.shown ? clamp((T - this.shown) / .7, 0, 1) : 0; 
    if (!this.pale || this.pale.width !== px) { free(this.pale); this.pale = lineSheet(pic, px, dark ? PALEN : PALE, p => !p.s, false, null, .55); }   // nose, mouth, fur: what is not traced
    c.lineCap = c.lineJoin = 'round'; const line0 = (c, r) => { const n = Math.max(2, Math.floor(r.p.length * (a || 1))); c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(r.p[i][0], r.p[i][1]) : c.moveTo(r.p[i][0], r.p[i][1]); c.stroke(); };
    if (this.fin) { c.globalAlpha = .8 + .2 * Math.sin(this.clock * 4); if (!this.bold || this.bold.width !== px) { free(this.bold); this.bold = lineSheet(pic, px, dark ? '#ffffff' : '#8f7fe0', p => !p.s, false, null, .6); } put(this.bold, 0, 0, 1000, 1000); c.globalAlpha = 1; return; } c.globalAlpha = 1; const pale = () => { c.globalAlpha = .55 * a; put(this.pale, 0, 0, 1000, 1000); c.globalAlpha = 1; };
    const walk = c => sh.st.forEach((s, i) => { if (s.done) return; const on = a && i === this.cur;
      if (this.lesson) {
        const accent = on ? (dark ? '#fff' : '#7252d1') : dark ? '#aaa4d6' : '#b2a5d3';
        for (const r of s.runs) this.pattern(c,r.p,this.lesson,pt,accent,on);
        return;
      } if (on) { c.strokeStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(120,100,190,.16)'; c.lineWidth = 20 * pt; s.runs.forEach(r => line0(c, r)); } c.globalAlpha = a ? 1 : .45; c.lineWidth = (on ? 5 : 3) * pt; c.strokeStyle = on ? (dark ? '#ffffff' : '#6f5bd0') : dark ? 'rgba(185,169,255,.6)' : 'rgba(150,138,198,.75)'; s.runs.forEach(r => line0(c, r)); c.globalAlpha = 1; });
    // once the lines stand still they are drawn one time, together with the pale ones, and copied after that
    if (a && a < 1) { pale(); walk(c); } else { const key = [this.id, this.lesson, px, a, this.cur, dark, pt, sh.st.map(s => +s.done)].join(), q = 40, n = Math.round(1080 * sh.k); if (!this.way || this.wayKey !== key) { this.wayKey = key; if (!this.way || this.way.width !== n) { free(this.way); this.way = newCanvas(n, n); } const z = this.way.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, n, n); const f = sh.k; z.setTransform(f, 0, 0, f, 40*f, 40*f); z.lineCap = z.lineJoin = 'round'; z.globalAlpha = this.lesson === 2 ? .12 : a ? .55 : .3; z.drawImage(this.pale, 0, 0, 1000, 1000); z.globalAlpha = 1; walk(z); } put(this.way, -q, -q, 1080, 1080); }
    const s = sh.st[this.cur]; if (this.lesson < 2 && a >= 1 && s && !s.done && !this.busy) { const all = s.runs.reduce((n, r) => n + r.p.length, 0), q = (T * 42) % (all + 26); let k = q; for (const r of s.runs) { if (k < r.p.length) { for (let j = 0; j < 7; j++) { const v = r.p[Math.floor(k) - j * 2]; if (v) disc(c, v[0], v[1], (7.5 - j) * pt, `rgba(255,${dark ? 240 : 170},${dark ? 150 : 40},${.95 - j * .13})`); } break; } k -= r.p.length; } }
  },
  look2(dt, pic) {
    const e = pic.eyes || []; if (!e.length) return; let gx = 500, gy = 620; const a = this.act; if (a) [gx, gy] = this.U(a); else if (this.sel === null) { gx = -900; gy = 500; } else if (this.goal) [gx, gy] = this.goal;
    const m = e[0], d = Math.hypot(gx - m.x, gy - m.y) || 1, q = Math.min(1, d / 160); this.look.x += ((gx - m.x) / d * q - this.look.x) * Math.min(1, dt * 9); this.look.y += ((gy - m.y) / d * q - this.look.y) * Math.min(1, dt * 9);
    if (T > this.blinkAt + .15) this.blinkAt = T + 1.6 + Math.random() * 3; this.blink = T > this.blinkAt ? 1 : 0;
  },
  face(c, pic, dark) { if (!this.personal() && (pic.eyes || []).length) drawEyes(c, pic, { ...this.look, blink: this.blink, glow: dark }); },
  /* the column of colours and brushes stands still nearly always: then it is one picture */
  palette(c) {
    if (tall() || this.later || T - this.t0 < 3.6 || (this.sel === null && !this.rub)) { this.column(c); return; }
    const key = [this.id, this.stage, W, H, DPR, this.bucket, this.dragPaper, this.sel, this.rub, this.br, this.cust, this.last.join(), this.pslot, this.pbr].join(); if (!this.colP || this.colKey !== key) { const w = Math.ceil((colW() + 12) * DPR), h = main.height; if (!this.colP || this.colP.width !== w || this.colP.height !== h) { free(this.colP); this.colP = newCanvas(w, h); } const z = this.colP.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, w, h); z.setTransform(DPR, 0, 0, DPR, 0, 0); this.column(z); this.colKey = this.later ? '' : key; }
    lay1(c, this.colP);
  },
  column(c) {
    const dark = this.mode === 'dark' && this.stage < 2, none = this.sel === null && !this.rub;
    for (const s of this.slots) {
      if (s.i > 9 && !this.last[s.i - 10]) continue; const on = s.i === 8 ? this.rub : !this.rub && (s.i > 9 ? this.sel === 9 && this.cust === this.last[s.i - 10] : this.sel === s.i); let k = back((T - this.t0) * 4 - s.i * .16) * (on ? 1.14 : 1); if (k <= 0) continue; if (none && s.i < 8) k *= 1 + .13 * Math.max(0, Math.sin(T * 5 - s.i * .75)); if (this.pslot === s.i) k *= .93;
      c.save(); c.translate(s.x + (on ? 3 : 0), s.y); c.scale(k, k);
      if (s.i === 8) { const w = s.w, h = s.h; if (on) { rbox(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 15); c.fillStyle = '#fff'; c.fill(); } rbox(c, -w / 2, -h / 2, w, h, 11); c.fillStyle = '#ffb3cd'; c.fill(); c.save(); c.clip(); c.fillStyle = '#5b7cff'; c.fillRect(-w / 2, -h / 2, w * .46, h); c.fillStyle = '#fff'; for (const q of [.08, .23, .38]) c.fillRect(-w / 2 + w * q, -h / 2, w * .055, h); c.restore(); rbox(c, -w / 2, -h / 2, w, h, 11); c.lineWidth = 3; c.strokeStyle = 'rgba(60,20,70,.55)'; c.stroke(); }
      else if (s.i === 9) { disc(c, 0, 0, s.r * 1.16, on ? '#fff' : 'rgba(255,255,255,.5)'); for (let q = 0; q < 24; q++) { c.fillStyle = `hsl(${q * 15} 95% 58%)`; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s.r, q * Math.PI / 12, (q + 1.15) * Math.PI / 12); c.fill(); } disc(c, 0, 0, s.r * .52, '#fff'); disc(c, 0, 0, s.r * .43, this.cust); }
      else if (s.i > 9) { disc(c, 0, 0, s.r * 1.14, on ? '#fff' : 'rgba(255,255,255,.55)'); disc(c, 0, 0, s.r * .94, this.last[s.i - 10]); }
      else if (dark) { disc(c, 0, 0, s.r * 1.12, on ? '#fff' : 'rgba(255,255,255,.2)'); disc(c, 0, 0, s.r, NIGHT); if (s.i < 6) c.drawImage(stamp(s.i, 128), -s.r * 1.25, -s.r * 1.25, s.r * 2.5, s.r * 2.5); else for (let j = 0; j < 12; j++) { const a = -.8 + j * .13, x = -s.r * .6 + j * s.r * .11, y = Math.sin(j * .55) * s.r * .4; c.beginPath(); c.arc(x, y, s.r * .15, 0, 7); c.fillStyle = s.i === 7 ? `hsl(${j * 30} 100% 65%)` : GLOW[6]; c.fill(); } }
      else { disc(c, 0, 0, s.r * 1.16, on ? '#fff' : 'rgba(255,255,255,.38)'); this.blob(c, s.r, s.i); }
      c.restore();
    }
    if (this.stage === 2) {
      if (tall()) { c.fillStyle = SECT[sectOf(this.id)].side; c.fillRect(colB(), H - 118, W - colB(), 118); } else { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(colB(), 0, colW() - colB(), H); }
      let made = 0; this.later = 0; const col = this.hue(); for (const b of this.bs) { const on = !this.rub && !this.bucket && !this.dragPaper && this.br === b.i, k = back((T - this.t0) * 4 - b.i * .1) * (on ? 1.1 : this.pbr === b.i ? .9 : 1); if (k <= 0) continue; c.save(); c.translate(b.x, b.y); c.scale(k, k); if (on) { disc(c, 0, 0, b.r + 5, this.seen()); disc(c, 0, 0, b.r + 2, '#fff'); } disc(c, 0, 0, b.r, this.seen() !== CO(col) ? '#b9aed6' : on ? '#ffffff' : 'rgba(255,255,255,.86)'); const q = b.r * 1.86; c.save(); disc(c, 0, 0, b.r); c.clip(); const px = Math.ceil(q * DPR), ready = icons[b.i + '|' + col + '|' + px]; if (ready || !b.im || !b.im.width || !made++) b.im = ready || brushIcon(b.i, col, px); else this.later = 1; c.drawImage(b.im, -q / 2, -q / 2, q, q); c.restore(); c.restore(); }
    }
  },
  /* a round scribble, the way she drew the colours */
  blob(c, r, i) {
    disc(c, 0, 0, r * .9, COLORS[i]); c.strokeStyle = COLORS[i]; c.lineWidth = r * .14; c.lineCap = 'round'; c.beginPath(); for (let a = 0; a < 6.283 * 2.15; a += .25) { const q = r * (.93 + .06 * Math.sin(a * 1.9 + i * 2)), x = Math.cos(a + i) * q, y = Math.sin(a + i) * q * (.98 - .03 * Math.sin(a)); a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = r * .09; c.beginPath(); for (let a = 0; a < 9; a += .25) { const q = r * (.2 + a * .062), x = Math.cos(a + i * 1.3) * q, y = Math.sin(a + i * 1.3) * q; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  },
  /* are there small lines still to go over? */
  small() { const g = this.sh; return !!g.dn && !g.pg && g.dg < g.dn * .93; },
  /* the chosen colour for rings and dots on white */
  seen() { const c = CO(this.hue()), [a, b, d] = rgb(c); return a * .3 + b * .59 + d * .11 > 205 ? mix(c, '#4a3a63', .38) : c; },
  hue() { return this.sel === null ? 6 : this.sel === 9 ? this.cust : this.sel; },
  painted() { if (!this.sh.pg) return false; const g = this.sh.got, bg = regions(this.sh.pg).bg; let n = 0; for (let r = 1; r < g.length; r++) if (r !== bg) n += g[r]; return n > 60; },
  /* the hand that shows what to do when nothing happens */
  hand(c) {
    const idle = T - this.touched, s = W < 600 ? 58 : 78; this.goal = null; if (this.personal() || this.menu || this.act || this.pan || this.dragPaper || this.pinch || this.zoom > 1) return;
    if (this.sel === null && !this.rub) { if (T - this.t0 < 1.5 || idle < 1.5) return; const t = (idle - 1.5) % 2.4, b = this.slots[2], q = t < .7 ? ease(t / .7) : 1; thing(c, 'hand', b.x + 60 - 38 * q + s * .1, b.y + 70 - 48 * q + s * .42 + (t > .9 && t < 1.1 ? -6 : 0), s, -.35); return; }
    let path = null; if (this.stage === 0) { const g = this.sh.st[this.cur] && this.sh.gaps(this.sh.st[this.cur]).sort((a, b) => b.n - a.n)[0]; if (g) path = g.r.p.slice(g.a, g.b); }
    else if (this.stage === 1) {
      if (idle > (this.small() ? 9 : 2.5) && this.btns.length > 1) { const b = this.btns[this.btns.length - 1], t = idle % 1.6; if (T < this.fin + 2) return; thing(c, 'hand', b.x + 14, b.y + s * .5 - (t < .3 ? t * 30 : 0), s, -.2); return; }
      const dc = this.sh.dc; if (!this.small()) return; if (!this.spot || !this.spot.length || dc[this.spot[0][2]] !== 1) { const f = dc.indexOf(1); this.spot = []; if (f >= 0) { const fx = f % GN, fy = Math.floor(f / GN); for (let y = fy; y < Math.min(GN, fy + 14); y++) for (let x = Math.max(0, fx - 14); x < Math.min(GN, fx + 14); x++) if (dc[y * GN + x] === 1) this.spot.push([x * 4 + 2, y * 4 + 2, y * GN + x]); } } path = this.spot;
    }
    else if (!this.painted()) { const b = this.big(); if (b) { path = []; if (this.bucket) path.push(b); else for (let i = 0; i < 40; i++) path.push([b[0] + Math.sin(i * .5) * b[2] * .3, b[1] + (i / 40 - .5) * b[2] * .5]); } }
    if (!path || !path.length) return; if (idle > 2.2) this.goal = path[Math.floor(path.length / 3)];
    if (idle > 4.5 && this.showed < 3) { if (!this.h0) this.h0 = T; const t = (T - this.h0) / 1.9; if (t > 1.25) { this.h0 = 0; this.showed++; this.touched = T - 1.5; return; } const q = path[Math.min(path.length - 1, Math.floor(ease(t * .8) * path.length))]; thing(c, 'hand', this.ox + q[0] * this.u + s * .07, this.oy + q[1] * this.u + s * .44, s, 0, clamp((1.25 - t) * 5, 0, 1)); } else this.h0 = 0;
  },
  big() { const P = this.sh.pg; if (!P || !areaParts(P)) return null; const g = regions(P); let b = 0; for (let r = 1; r <= g.n; r++) if (r !== g.bg && (!b || P._at[r][2] > P._at[b][2])) b = r; return P._at[b]; },
  wid2() { return (this.stage === 2 ? [10, 40, 72][this.size] : W < 600 ? 34 : 42) / this.u; },
  /* --- finger --- */
  pick(i) {
    this.dragPaper = false; if (i === 8) this.bucket = false;
    this.pslot = i; this.touched = T; if (i === 9) { this.pan = { t: T, c: null }; Snd.pop(3); return; }
    if (i > 9) { if (!this.last[i - 10]) return; this.cust = this.last[i - 10]; i = 9; }
    if (i === 8) { this.rub = true; if (this.sel === null) this.sel = 4; } else { this.rub = false; this.sel = i; this.colAt = T; } if (!this.shown) this.shown = -9; Snd.pop(i);
  },
  /* any colour: skin tones above, all the others below; the finger chooses and lets go */
  panel() { const P = this.P, w = Math.min(P.w - 20, 460), h = Math.min(P.h - 16, H < 480 ? 300 : 450), x = P.x + (P.w - w) / 2, y = P.y + (P.h - h) / 2, q = 16, sk = Math.min(46, (w - q * 2) / 8), top = H < 480 ? 26 : 34; return { x, y, w, h, q, sk, sy: y + top + sk / 2 + 4, fx: x + q, fy: y + top * 2 + sk + 8, fw: w - q * 2, fh: h - top * 2 - sk - 8 - q }; },
  colourAt(x, y) {
    const p = this.panel(); if (Math.abs(y - p.sy) < p.sk * .7) { const i = Math.floor((x - p.fx) / ((p.fw) / 8)); return SKIN[clamp(i, 0, 7)]; } if (y < p.fy - 8) return null;
    const u = clamp((x - p.fx) / p.fw, 0, .9999), v = clamp((y - p.fy) / p.fh, 0, 1), L = .95 - v * .78; if (u > .92) return hex([L * 255, L * 255, L * 258]); const hh = u / .92 * 360, S = .92, f = n => { const k = (n + hh / 30) % 12, a = S * Math.min(L, 1 - L); return (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; }; return hex([f(0), f(8), f(4)]);
  },
  drawPanel(c) {
    const p = this.panel(), k = back((T - this.pan.t) * 5); c.save(); c.fillStyle = 'rgba(30,10,50,.28)'; c.fillRect(this.P.x, this.P.y, this.P.w, this.P.h); c.translate(p.x + p.w / 2, p.y + p.h / 2); c.scale(k, k); c.translate(-p.x - p.w / 2, -p.y - p.h / 2); rbox(c, p.x, p.y, p.w, p.h, 24); c.fillStyle = '#fff'; c.fill(); const ts = H < 480 ? 15 : 19, top = H < 480 ? 26 : 34;
    word(c, 'колір шкіри', p.x + p.w / 2, p.y + top * .62, ts, '#4a3a63'); word(c, 'усі кольори', p.x + p.w / 2, p.sy + p.sk / 2 + top * .6, ts, '#4a3a63'); SKIN.forEach((v, i) => { const x = p.fx + p.fw / 8 * (i + .5); disc(c, x, p.sy, p.sk * .46, 'rgba(60,30,40,.18)'); disc(c, x, p.sy, p.sk * .43, v); });
    if (!this.pan.cv) { const cv = this.pan.cv = newCanvas(96, 64), z = cv.getContext('2d'); for (let y = 0; y < 64; y++) for (let x = 0; x < 96; x++) { z.fillStyle = this.colourAt(p.fx + (x + .5) / 96 * p.fw, p.fy + (y + .5) / 64 * p.fh); z.fillRect(x, y, 1, 1); } }
    c.save(); rbox(c, p.fx, p.fy, p.fw, p.fh, 14); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(this.pan.cv, p.fx, p.fy, p.fw, p.fh); c.restore(); if (this.pan.c) { const up = this.pan.y - 62 >= this.P.y + 46, x = up ? clamp(this.pan.x, p.x + 30, p.x + p.w - 30) : this.pan.x + (this.pan.x > p.x + p.w / 2 ? -78 : 78), y = up ? this.pan.y - 62 : Math.max(this.P.y + 46, this.pan.y); disc(c, x, y, 40, '#fff'); disc(c, x, y, 34, this.pan.c); disc(c, this.pan.x, this.pan.y, 9, '#fff'); disc(c, this.pan.x, this.pan.y, 6, this.pan.c); } c.restore();
  },
  choose(col) { this.pan = null; if (!col) return; this.cust = col; this.sel = 9; this.rub = false; if (!this.shown) this.shown = -9; this.last = [col, ...this.last.filter(v => v !== col)].slice(0, 5); this.colAt = T; Snd.pop(6); this.prefs(); },
  prefs() { if (Box.off) return; try { localStorage.setItem('ozhyvy-pref', JSON.stringify({ last: this.last, cust: this.cust, size: this.size, br: this.br })); } catch (e) { /* only a convenience */ } },
  recall() { try { const v = JSON.parse(localStorage.getItem('ozhyvy-pref') || '{}'), ok = q => typeof q === 'string' && /^#[0-9a-f]{6}$/.test(q); this.last = (Array.isArray(v.last) ? v.last : []).filter(ok).slice(0, 5); if (ok(v.cust)) this.cust = v.cust; if ([0, 1, 2].includes(v.size)) this.size = v.size; if (v.br >= 0 && v.br < 14) this.br = Math.floor(v.br); } catch (e) { /* the usual colours */ } },
  /* --- back and forward: every action is remembered as the list of strokes before it --- */
  list() { const a = this.sh.ops.slice(); if (this.sh.st) a.done = this.sh.st.map(v => v.done); return a; },
  step() {                                         // called before something changes
    this.stopWarning(); this.settled();
    this.jobs = this.jobs.filter(j => !j(1)); const at = this.list(); this.past.push(at); if (this.past.length > 60) this.past.shift(); this.next2 = []; if (this.stage === 2) this.sh.shoot(at);
  },
  /* the whole drawing again from its strokes, with marks for the last steps, so that the next steps back are quick */
  replay(at) {
    this.settled(); if (this.based(at)) return;
    const g = this.sh, L = this.past, n = L.length; let k = n; while (k > 0 && k > n - 12 && L[k - 1].some(o => o.k || o.r !== undefined) && L[k - 1].every((o, i) => o === (L[k] || at)[i])) k--; if (this.mode === 'line' || this.mode === 'dark') while (k < n && !L[k].some(o => o.k)) k++;
    g.ops = []; g.reset(); let from = k < n ? L[k] : at; g.play(from); for (let i = k; i < n; i++) { g.shoot(L[i]); const to = L[i + 1] || at; g.play(to.slice(from.length)); from = to; }
  },
  /* The way back in an old drawing. Hundreds of strokes take seconds to paint again, so a second sheet, the base, is painted while the finger rests:
     it holds the drawing as it was at the oldest mark of the sheet in use, with marks of its own for the steps before that. Going back is then only a copy.
     bk: {g: the sheet, to: the strokes it is painted from, n: how many of them are on it, from: marks from this stroke on} */
  unbase() { if (this.bk) this.bk.g.free(); this.bk = null; },
  fitsBase(at) { const b = this.bk; if (!b || b.n > at.length) return false; for (let i = 0; i < b.n; i++) if (b.to[i] !== at[i]) return false; return true; },
  /* the base for these strokes: the one that is there, taken back by its marks if it is ahead, or a new one */
  base(at) {
    const b = this.bk, M = b && b.g.marks; if (b) while (!this.fitsBase(at)) { const m = M && M[M.length - 1]; if (!m || !b.g.rewind(m.at, true)) { this.unbase(); break; } b.n = m.at; }
    if (this.bk) { this.bk.to = at; return; } const s = this.sh, st = at.map((o, i) => this.starts(o) ? i : -1).filter(i => i >= 0), g = new Sheet(this.id, s.k, s.box, s.pt); g.room = 6e6; this.bk = { g, to: at, n: 0, from: st[Math.max(0, st.length - 26)] || 0 };
  },
  /* does a step begin with this stroke? */
  starts(o) { return !!(o.p && !o.g && !o.l || o.k || o.bkg || o.skip === 1); },
  /* some more strokes onto the base, for ms milliseconds or n strokes; true = it is ready */
  grow(ms, n = 1e9) {
    const b = this.bk, t = performance.now(); for (; b.n < b.to.length; b.n++) { if (n-- <= 0 || performance.now() - t > ms) return false; const o = b.to[b.n]; if (b.n >= b.from && b.g.pg && this.starts(o)) b.g.shoot(b.n); b.g.play([o]); } b.g.flush(); return true;
  },
  /* the finger rests: a little more of the base */
  ahead() {
    if (this.stage < 2 || this.act || this.jobs.length || this.pan || T - this.touched < .5 || T - this.t0 < 1.5) return; const M = this.sh.marks, m = M && M[0], n = m ? m.at.length : this.sh.ops.length, b = this.bk;
    if (!b || b.n !== n || b.last !== this.sh.ops[n - 1] || (b.g.marks && !b.g.marks.length)) { const at = m ? m.at : this.sh.ops.slice(); if (!b && Views.cheap(at)) return; if (b && b.n === n && this.fitsBase(at)) { if (this.past.length && !m && T - this.touched < 2) return; this.unbase(); } this.base(at); }
    if (this.grow(8, Math.ceil(Views.quota))) this.bk.last = this.bk.to[n - 1];
  },
  /* back to these strokes by way of the base; if much of it is still to be painted, the old picture stays until it is ready */
  based(at) {
    this.late = null; if (!this.sh.pg || Views.cheap(at) || (this.mode !== 'paint' && !at.some(o => o.k))) return false; this.base(at); this.sh.todo = null;
    if (Views.cheap(at.slice(this.bk.n))) { this.grow(1e9); this.sh.take(this.bk.g); } else this.late = at; return true;
  },
  undo() {
    if (this.act) { this.act.dead = 1; this.lift(this.act); } this.jobs = this.jobs.filter(j => !j(1)); this.jobs = []; this.settled(); const g = this.sh, now = this.list(); if (!now.length && !this.past.length) return;
    if (!this.past.length) { const b = []; now.forEach((o, i) => { if (this.starts(o)) {
      let j = i; if (o.k === 3) while (j && now[j-1].skip === 2 && now[j-1].g) j--;
      b.push(j);
    } }); for (const i of b.slice(-13)) this.past.push(now.slice(0, i)); }       // an old drawing: every stroke is a step
    const at = this.past.pop() || []; this.next2.push(now); if (now.some(o => o.k) !== at.some(o => o.k) || this.late || !g.rewind(at, true)) this.replay(at); this.put(at); Snd.pop(1);
  },
  redo() {
    const to = this.next2.pop(); if (!to) return; if (this.late) { this.past.push(this.list()); this.replay(to); this.put(to); Snd.pop(5); return; } if (this.act) { this.act.dead = 1; this.lift(this.act); } const now = this.sh.ops, keep = this.next2, same = now.every((o, i) => o === to[i]); this.step(); this.next2 = keep;
    if (same) this.sh.play(to.slice(now.length)); else { this.sh.ops = []; this.sh.reset(); this.sh.play(to); } this.put(to); Snd.pop(5);
  },
  put(a) { this.sh.ops = a.slice(); if (a.done && this.sh.st) this.sh.st.forEach((v, i) => { v.done = a.done[i]; }); this.after(); },
  after() {
    this.changed = true; this.touched = T; this.lvAt = 0; this.cheerAt = 0; this.pend = 0; this.pan = null;
    if (this.sh.st) {
      if (this.sh.ops.some(o => o.k || o.p && !o.e && !o.g)) this.lesson = ownLesson(this.sh.ops);
      const all = !this.personal() && this.sh.st.every(s => s.done), to = this.sh.pg ? 2 : all ? 1 : 0; this.rec.d = (all && !this.sh.ops.some(o => o.k && o.skip)) || (to === 2 && this.allPainted()) ? 1 : 0; this.fin = all ? this.fin || T - 5 : 0; if (to !== 2) this.bucket = false; this.spot = null; if (to !== this.stage) { this.stage = to; if (to < 2 && this.mode === 'dark' && this.sel === 9) { this.sel = 0; this.back9 = 1; } else if (to === 2 && this.back9) { this.sel = 9; this.back9 = 0; } const past = this.past, next = this.next2; this.lay(); this.past = past; this.next2 = next; } if (to === 0 && !this.personal()) this.next(); }
    else this.rec.d = this.allPainted() ? 1 : 0;
    this.keep();
  },
  down(p) {
    // The first repair stroke must stay a free line even when all guides are done.
    if (this.spill && this.stage < 2 && this.spill.until > T && !this.dragPaper) {
      p.mending = this.spill.ends.some(([x,y]) => Math.hypot(p.x-this.ox-x*this.u, p.y-this.oy-y*this.u)<36);
    }
    this.stopWarning();
    if (this.menu) { this.menu = false; this.qkey = ''; p.dead = 1; return; }
    if (T < this.peek) { this.peek = 0; this.qkey = ''; }
    this.touched = T; if (this.pan) { const q = this.panel(); if (p.x > q.x && p.x < q.x + q.w && p.y > q.y && p.y < q.y + q.h) { p.pan = 1; this.hover(p); return; } this.pan = null; p.dead2 = 1; if (p.x > colW() && !(tall() && p.y > H - 118)) return; const w = this.slots.find(v => v.i === 9); if (Math.hypot(w.x - p.x, w.y - p.y) < w.r * 1.25) return; } if (p.x < colW() || (this.bs.length && tall() && p.y > H - 118)) { let b = this.slots[0], m = 1e9; for (const q of this.bs) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < m) { m = d; b = q; } } const br = m; for (const s of this.slots) { const d = Math.hypot(s.x - p.x, (s.y - p.y)); if (d < m) { m = d; b = s; } } if (this.slots.includes(b)) this.pick(b.i); else { this.bucket = this.dragPaper = false; this.br = this.pbr = b.i; this.prefs(); this.rub = false; if (this.sel === null) this.sel = 6; if (!this.shown) this.shown = -9; Snd.pop(b.i % 8); } p.pal = 1; return; }
    if (!this.onPaper(p)) { p.dead = 1; return; }
    if (this.personal() && !this.dragPaper && !this.inSquare(p)) { p.dead=1; return; }
    if (this.sh.todo || this.late) { this.waitForInk(p); return; }
    if (this.dragPaper) { p.anchor = this.U(p); return; }
    if (this.bucket) { p.pour = true; return; }
    if (!this.act) this.start(p);
  },
  start(p) {
    if (this.personal() && !this.dragPaper && !this.inSquare(p)) { p.dead=1; return; }
    if (this.sh.todo || this.late) { this.waitForInk(p); return; }
    if (this.bucket) { p.pour = true; return; }
    p.redos = this.next2; p.changed = this.changed; p.cur = this.cur;
    const col = this.stage === 2; if (this.sel === null) this.pick(this.mode === 'dark' && !col ? 0 : 6); this.step(); this.act = p; p.len = 0; p.away = 0; p.mv = T; this.pend = 0; this.pslot = -1; const [x, y] = this.U(p), o = {}; if (this.mode === 'dark' && !col) o.b = this.sel === 9 ? 0 : this.sel; else o.c = this.hue(); o.w = Math.max(4, Math.round(this.wid / Math.sqrt(this.zoom)));
    if (this.rub) { this.jobs = this.jobs.filter(j => !j(1)); delete o.b; delete o.c; o.e = 1; o.w = Math.round(this.wid2()); if (col && this.mode !== 'paint') o.z = 1; p.area = col ? this.sh.area(x, y) : 0; }
    else if (col) { o.r = this.size === 0 ? this.sh.area(x, y) : this.sh.near(x, y, Math.max(16 / this.u, 20 / this.zoom)); p.here = this.sh.area(x, y); p.hit = 0; p.out = p.here === regions(this.sh.pg).bg || o.r !== p.here || (this.sh.all[p.here] * 16 * this.u * this.u > 1600 && this.sh.edge(x, y, 6 / this.u, o.r)); if (this.br) o.t = this.br;
      o.w = this.paintWidth(o.r);
      if (this.size === 0) { p.out = false; p.fine = true; }
     }
    else if (!this.personal() && !p.mending) {
      // Where lines touch, favour the lit one by at most eight drawing units.
      let b = -1, m = 1e9; if (!this.fin) this.sh.st.forEach((s, i) => { if (!s.done) for (const r of s.runs) for (const q of r.p) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < s.tol * 1.2 && d + (i === this.cur ? 0 : 8) < m + (b === this.cur ? 0 : 8)) { m = d; b = i; } } });
      if (this.fin || ((b < 0 || m > 14 / this.u) && this.sh.nearSmall(x, y, (b < 0 ? 20 : 9) / this.u))) { o.m = 1; o.w = Math.round((this.fin ? 46 : 38) / this.u); } else if (b >= 0) { this.cur = b; o.s = b; o.guide = this.u; }
    }
    if (!col && this.lesson) o.learn = this.lesson;
    if (o.guide) o.a = traceSupport(this.sh, o, x, y);
    p.ink = this.sh.begin(o); this.sh.fresh = 0; this.sh.add(p.ink, x, y); p.ux = x; p.uy = y; this.changed = true; if (this.mode === 'dark' && !this.rub) Snd.star(this.n = (this.n || 0) + 1);
  },
  hover(p) { const v = this.colourAt(p.x, p.y); if (v) { this.pan.c = v; this.pan.x = p.x; this.pan.y = p.y; } },
  move(p, pts) {
    if (p.gesture) { this.movePinch(); return; }
    if (p.waiting) {
      for (const q of pts || [p]) p.waiting.path.push({x:q.x, y:q.y});
      return;
    }
    if (p.anchor) { this.view(this.zoom, p.x, p.y, ...p.anchor); return; }
    if (p.pour) { if (T-p.t > .24) p.aim = true; return; }
    if (p.pan) { if (this.pan) this.hover(p); return; } if (p.dead2 && !p.pal) return;
    if (p.pal && p.x > colW() + 14 && this.onPaper(p) && !this.act) { p.pal = 0; this.start(p); return; }
    if (this.act !== p) {                          // another finger: it takes over when the first one is gone, rests or only touched
      const a = this.act; if (p.pal || p.old || !p.far || (a && a.len >= 6 && T - a.mv < .6 && !(p.type === 'pen' && a.type !== 'pen'))) return;
      if (a) { a.old = 1; if (a.len < 6 && a.ink) { this.jobs.forEach(j => j(1)); this.jobs = this.jobs.filter(j => j.end); this.sh.ops = this.sh.ops.filter(o => o !== a.ink); a.ink = this.act = null; const at = this.past.pop(); if (!at || !this.sh.rewind(at, true)) this.sh.redo(); } else this.lift(a); }
      this.start(p); return;
    }
    if (!p.ink) return; this.touched = p.mv = T;
    if (p.ink.r !== undefined && p.out && p.len < 60) {   // started on a line or a little outside: the area she runs into is the one she means
      const bg = regions(this.sh.pg).bg; for (const q of pts || [p]) { const [x, y] = this.U(q), r = this.sh.area(x, y); if (r !== bg) p.hit = 1; if (r !== p.ink.r && (r !== bg || (p.here === bg && !p.hit && p.len > 30))) { const o = p.ink; this.sh.ops = this.sh.ops.filter(a => a !== o); if (!this.sh.rewind(this.past[this.past.length - 1])) this.sh.redo(); p.out = false; p.ink = this.sh.begin({ c: o.c, w: this.paintWidth(r), r, ...(o.t ? { t: o.t } : {}) }); const old = o.p; for (let i = 0; i < old.length; i += 2) this.sh.add(p.ink, old[i], old[i + 1]); this.sh.add(p.ink, x, y); p.ux = x; p.uy = y; break; } }
    }
    for (const q of pts || [p]) { const [x, y] = this.U(q), d = Math.hypot(x - p.ux, y - p.uy); if (d * this.u < 1.6 || d < Math.min(5, p.ink.w * .07)) continue; p.len += d * this.u;
      if (p.ink.r !== undefined && !p.out && !p.fine) {       // she has settled in another area: the paint goes with her
        const r = this.sh.area(x, y); if (r === p.ink.r || r === regions(this.sh.pg).bg) p.away = 0; else if (r !== p.ar) { p.ar = r; p.away = 0; } else if ((p.away += d * this.u) > 90) { const o = p.ink; this.sh.finish(o); this.close(o); p.ink = this.sh.begin({ c: o.c, w: this.paintWidth(r), r, ...(o.t ? { t: o.t } : {}) }); this.sh.add(p.ink, p.ux, p.uy); p.away = 0; }
      }
      this.sh.add(p.ink, x, y); if (p.ink.m && Math.random() < .3) Fx.burst(q.x, q.y, 1, this.mode === 'dark' ? ['#ffffff', GLOW[p.ink.b]] : [CO(p.ink.c), '#ffd93b'], 60); p.ux = x; p.uy = y; }
    if (p.ink.e) Snd.rub(); else if (this.sh.fresh > 11) { this.sh.fresh = 0; Snd.tick(this.n = (this.n || 0) + 1); } else if ((this.mode === 'dark' || p.ink.t === 4 || p.ink.t === 6) && p.len > (p.sl || 0) + 60) { p.sl = p.len; Snd.star(this.n = (this.n || 0) + 1); }
    if (this.st() && !this.fin) { const s = this.st()[this.cur]; if (s && !s.done && this.sh.share(s) > .985) this.settle(); }
  },
  lift(p) {
    if (!p.ink) return; const o = p.ink; p.ink = null; this.act = null;
    const cap = this.joinTip(o);
    this.sh.finish(o);
    if (cap) {
      const link = this.sh.begin({ c: o.c, s: o.s, w: Math.max(3, Math.round(o.w*.7)), g: 1, join: 1 });
      this.sh.add(link, cap[0], cap[1]); this.sh.add(link, cap[2], cap[3]); this.sh.finish(link);
    }
    this.lastLift = T; this.touched = T;
    if (o.e && this.stage === 2 && p.len < 8 && T - p.t > .6 && p.area !== regions(this.sh.pg).bg) { this.sh.wipe(p.area); this.sh.ops.push({ x: p.area }); }
    if (o.r !== undefined && !o.e && !p.fine) this.close(o);
    if (this.st()) {
      this.st().forEach(s => { if (s.done && (this.sh.share(s) < .6 || (o.e && this.fin && !this.sh.ready(s)))) s.done = false; });
      if (this.fin && !this.st().every(s => s.done)) { this.fin = 0; this.stage = 0; this.rec.d = 0; this.next(); }
      if (this.stage === 1 && o.m && !this.small() && !this.hinted) { this.hinted = 1; Snd.win(); const P = this.P; for (let i = 0; i < 4; i++) Fx.burst(P.x + P.w * (.2 + i * .2), P.y + P.h * .35, 12, null, 260); }
      if (!this.fin) this.pend = T + .4;
    }
    this.keep();
  },
  up(p) { if (p.gesture) { this.stopPinch(); return; } if (p.waiting) { p.waiting.lifted = true; return; } if (p.pour) { if (p.alone && (!p.far || p.aim)) this.pour(p); return; } this.pslot = this.pbr = -1; if (p.pan) { if (this.pan) { const q = this.panel(); this.choose(p.x < q.x - 40 || p.x > q.x + q.w + 40 || p.y < q.y - 40 || p.y > q.y + q.h + 40 ? null : this.pan.c); } return; } if (this.act === p) { if (p.ink && p.len > 6) { const [x, y] = this.U(p); if (Math.hypot(x - p.ux, y - p.uy) * this.u > 1) this.sh.add(p.ink, x, y); } this.lift(p); } },
  cancel(p) { if (p.gesture) { this.stopPinch(); return; } if (p.waiting) { p.waiting.lifted = true; return; } this.pslot = this.pbr = -1; if (p.pan) { if (this.pan) this.pan.c = null; return; } if (this.act === p) this.lift(p); },
  /* colouring: when nearly all of an area is painted, the last bits close by themselves; airy brushes keep their gaps */
  close(o) {
    const r = o.r, g = this.sh, bg = regions(g.pg).bg, side = Math.sqrt(g.all[r]) * 4 * this.u, k = o.t || 0; if (r === bg || g.got[r] >= g.all[r]) return; if (g.got[r] < g.all[r] * (side < 60 ? .3 : .88)) return;
    const at = [o.p[o.p.length - 2], o.p[o.p.length - 1]], t0 = T, c = o.c;
    if (k === 5 || k === 7 || k === 9) g.setArea(r, 1, k * 8 + closest(c) + 1);
    else { g.setArea(r, 1, k * 8 + closest(c) + 1); g.ops.push({ f: r, c, ...(k ? { t: k } : {}) }); let done = false; this.jobs.push(all => { if (this.sh !== g) return true; if (done) return true; const t = all ? 1 : (T - t0) / .32; if (t >= 1) { g.fillArea(r, c, null, k); done = true; } else g.fillArea(r, c, [at[0], at[1], 30 + t * 700], k); return done; }); }
    this.reward(this.ox + at[0] * this.u, this.oy + at[1] * this.u, c);
  },
  /* tracing: look which parts are ready */
  settle(quick) {
    if (!this.st() || this.fin) return; let n = 0;
    for (const s of this.st()) if (!s.done && this.sh.ready(s)) {
      s.done = true; n++; for (const o of this.sh.patches(s, Math.round(this.wid))) { const q = o.p, k = q.length / 2; o.p = []; this.sh.begin(o); let i = 0; const t0 = T, g = this.sh; const j = all => { if (this.sh !== g) return true; const m = all ? k : Math.min(k, Math.ceil((T - t0) / .3 * k)); while (i < m) { g.add(o, q[i * 2], q[i * 2 + 1]); i++; } if (i >= k) { g.finish(o); return true; } return false; }; if (quick) j(1); else this.jobs.push(j); }
      if (!quick) { const r = s.runs[0].p; for (let i = 0; i < r.length; i += 14) Fx.burst(this.ox + r[i][0] * this.u, this.oy + r[i][1] * this.u, 2, null, 120); }
      this.changed = true;
    }
    this.next(); const all = this.st().every(s => s.done); if (!n && !(quick && all)) return;
    if (all) { if (quick) { this.rec.d = 1; this.rec.q = null; this.changed = true; } else { const j = now => { if (now || this.jobs.length > 1 || this.act) return false; if (this.st() && !this.fin && this.st().every(s => s.done)) this.end(); return true; }; j.end = 1; this.jobs.push(j); } } else if (!quick) Snd.part(); this.keep();
  },
  next() { const s = this.st(); if (s[this.cur] && !s[this.cur].done) { let b = this.cur; if (this.sh.share(s[b]) > .05) return; } const i = s.findIndex(q => !q.done); this.cur = i < 0 ? 0 : i; },
  end(silent) { this.fin = silent ? T - 5 : T; this.stage = 1; this.spot = null; this.touched = T; this.rec.d = 1; this.rec.q = null; this.changed = true; this.keep(); if (!silent) this.cheer(); },
  cheer() { Snd.win(); setTimeout(() => Snd.laugh(voice(this.id)), 900); const P = this.P; for (let i = 0; i < 5; i++) Fx.burst(P.x + P.w * (.15 + i * .175), P.y + P.h * .3, 14, null, 300); },
  resize() { this.resumeInk(true); this.pinch = null; if (this.act) this.lift(this.act); this.jobs.forEach(j => j(1)); this.jobs = []; this.settle(true); this.lay(); if (this.st()) { this.next(); if (!this.fin && this.st().every(s => s.done)) this.end(); } },
};
const voice = id => .8 + rand(id.length * 7 + id.charCodeAt(id.length - 1)) * .7;
