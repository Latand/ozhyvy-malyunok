/* The drawing screen: colours down the left side, the rubber at the bottom, one picture on the paper. */
const Draw = {
  br: 0, stage: 0, bs: [],
  open(id) { if (scr === Draw) { Draw.leave(); scr = null; } this.id = id; go(this); },
  enter() {
    const id = this.id, r = Box.get(id); this.mode = modeOf(id);
    this.cheerAt = 0; this.stage = this.mode === 'paint' || r.o.some(o => o.k) ? 2 : 0; this.lv = []; this.lvAt = 0; this.hinted = 0;     // stage 0: the outline, 1: the small lines, 2: colouring
    this.rec = r; this.sel = null; this.rub = false; this.act = null; this.fin = 0; this.jobs = []; this.shown = r.o.length ? -9 : 0; this.touched = T; this.showed = 0; this.t0 = T; this.lastLift = -9; this.cur = 0; this.look = { x: 0, y: .2 }; this.blinkAt = T + 2; this.sh = null; this.hopAt = 0; this.pend = 0; this.lay();
    if (this.sh.st && (r.d || this.sh.st.every(s => s.done))) { this.end(true); if (this.sh.pg) this.stage = 2; }
  },
  st() { return this.stage === 2 ? null : this.sh.st; },
  /* the outline is ready: from now on she paints */
  colour() {
    if (this.act) this.lift(this.act); this.jobs.forEach(j => j(1)); this.jobs = []; Snd.pop(9); this.sh.mark(true); this.stage = 2; this.changed = true; this.rub = false; if (this.sel === null) this.sel = 6; this.lay(); this.t0 = T; this.touched = T; this.keep();
  },
  /* a clean sheet; the old drawing stays in the gallery until the new one is there */
  fresh() { const r = this.rec; if (this.act) this.lift(this.act); if (!this.sh.ops.length && r.q) { r.o = r.q; r.q = null; r.d = r.q1 ? 1 : 0; this.sh.ops = r.o; this.sh.free(); this.sh = null; Box.save(this.id); Snd.pop(2); this.enter(); return; } r.q1 = r.d; this.jobs = []; r.q = this.sh.ops; r.o = []; r.d = 0; r.pt = 0; this.sh.free(); this.sh = null; Box.save(this.id); Snd.pop(2); const s = this.sel; this.enter(); if (this.mode === 'paint') { this.sel = s; this.shown = T; } },
  leave() { if (this.act) this.lift(this.act); this.jobs.forEach(j => j(1)); this.jobs = []; this.settle(true); this.keep(); Gallery.forget(this.id); this.sh.free(); free(this.top, this.pale, this.bold); this.pale = this.bold = this.sh = this.top = null; },
  keep() { if (!this.sh) return; const r = this.rec; if (r.o === this.sh.ops && !this.changed) return; r.o = this.sh.ops; this.changed = false; if (!r.o.length && !r.q && !r.t) return; Box.save(this.id); },
  lay() {
    const cw = colW(), g = W < 600 ? 6 : 12; const strip = this.stage === 2 && tall() ? 118 : 0; this.P = { x: cw + g, y: g, w: W - cw - g * 2, h: H - g * 2 - strip }; const P = this.P, u = Math.min(P.w, P.h) * .985 / 1000; this.u = u; this.ox = P.x + P.w / 2 - 500 * u; this.oy = P.y + P.h / 2 - 500 * u;
    const box = { x: (P.x - this.ox) / u, y: (P.y - this.oy) / u, w: P.w / u, h: P.h / u }, ops = this.sh ? this.sh.ops : this.rec.o, was = this.sh && this.sh.st ? this.sh.st.map(s => s.done) : []; if (this.sh) this.sh.free(); free(this.top); this.rec.pt = Math.max(1 / u, this.rec.pt || 0);
    this.sh = new Sheet(this.id, u * DPR, box, this.rec.pt); this.sh.play(ops); was.forEach((d, i) => { if (d) this.sh.st[i].done = true; }); this.rec.o = this.sh.ops;
    this.top = this.mode === 'paint' ? lineSheet(PICS[this.id], Math.round(1000 * u * DPR)) : null; this.lv = liveOf(this.sh.fx);
    const small = W < 600 || H < 600; this.wid = (this.stage === 2 ? (small ? 32 : 42) : this.mode === 'dark' ? Math.min(34, Math.max(16, 1000 * u * .055)) : Math.min(small ? 14 : 18, 1000 * u * .03)) / u;
    // eight round things and the rubber
    const cb = colB(); const cols = H < 480 ? 2 : 1, rows = 8 / cols, rub = H < 480 ? 54 : clamp(H * .1, 54, 74), ch = (H - 12 - rub) / rows; this.slots = []; for (let i = 0; i < 8; i++) this.slots.push({ i, x: cb / cols * (Math.floor(i / rows) + .5), y: 8 + ch * (i % rows + .5), r: Math.min(ch * .41, cb / cols * .36) }); this.slots.push({ i: 8, x: cb / 2, y: H - 6 - rub / 2, w: cb * .74, h: rub * .72, r: rub / 2 });
    // the brushes: a second column, or two rows under the paper on a phone
    this.bs = []; if (this.stage === 2) for (let i = 0; i < 12; i++) { if (tall()) { const c6 = (W - cb - 12) / 6; this.bs.push({ i, x: cb + 6 + c6 * (i % 6 + .5), y: H - 118 + 30 + Math.floor(i / 6) * 58, r: Math.min(26, c6 * .47) }); } else { const two = H < 480 ? 2 : 1, n = 12 / two, bh = (H - 12) / n; this.bs.push({ i, x: cb + (two === 2 ? 26 + 52 * (i % 2) : 38), y: 6 + bh * (Math.floor(i / two) + .5), r: Math.min(bh * .46, two === 2 ? 24 : 31) }); } }
  },
  U(p) { return [(p.x - this.ox) / this.u, (p.y - this.oy) / this.u]; },
  /* --- picture --- */
  draw(c, dt) {
    const S = SECT[sectOf(this.id)], P = this.P, sh = this.sh, m = this.mode, dark = m === 'dark', pic = PICS[this.id], B = sh.box;
    this.jobs = this.jobs.filter(j => !j()); if (this.pend && T > this.pend && !this.act) { this.pend = 0; this.settle(); }
    c.fillStyle = S.bg; c.fillRect(0, 0, W, H); c.fillStyle = S.side; c.fillRect(0, 0, colW(), H);
    rbox(c, P.x, P.y + 4, P.w, P.h, 22); c.fillStyle = 'rgba(60,10,40,.2)'; c.fill(); rbox(c, P.x, P.y, P.w, P.h, 22); c.fillStyle = dark ? NIGHT : PAPER; c.fill(); c.save(); c.clip();
    // hop of joy
    c.translate(this.ox, this.oy); c.scale(this.u, this.u); let hop = 0, sq = 1; const up = Math.min(110, Math.max(24, (pic._top === undefined ? pic._top = Math.min(...pic.parts.filter(p => p.d && !p.on).map(p => bounds(p.d)[1])) : pic._top) - B.y - 24)); const joy = this.fin || this.cheerAt; if (joy) { const t = T - joy - .6; if (T > joy + .6 && t < 1.1) { const q = t < .55 ? t / .55 : (t - .55) / .55; hop = Math.sin(q * Math.PI) * (t < .55 ? up : up / 2); sq = 1 + Math.sin(q * Math.PI) * .05; if (this.act) { hop = 0; sq = 1; } } }
    c.translate(500, 960 - hop); c.scale(2 - sq, sq); c.translate(-500, -960);
    if (sh.pc) c.drawImage(sh.pc, B.x, B.y, B.w, B.h); if (this.stage < 2) this.guides(c, dark);
    if (this.stage === 2 && T > this.lvAt) { this.lvAt = T + .35; this.lv = liveOf(sh.fx); } if (m !== 'paint') drawLive(c, this.lv);
    c.drawImage(sh.ink, B.x, B.y, B.w, B.h); if (m === 'paint') drawLive(c, this.lv); if (this.top) c.drawImage(this.top, 0, 0, 1000, 1000);
    this.face(c, pic, dark, dt); c.restore();
    this.palette(c); if (this.rub && this.act && this.act.ink) { const a = this.act; c.lineWidth = 3; c.strokeStyle = '#8a7fb0'; c.fillStyle = 'rgba(255,255,255,.6)'; disc(c, a.x, a.y, this.wid2() * this.u / 2, c.fillStyle); c.stroke(); }
    this.hand(c); this.buttons(c); Fx.draw(c, dt);
  },
  /* the drawing to trace, in solid lines: all of it pale, the part to draw now strong, a light runs along it to show the way */
  guides(c, dark) {
    const sh = this.sh, pt = 1 / this.u, pic = PICS[this.id], px = Math.round(1000 * this.u * DPR), eyes = (pic.eyes || []).length, a = this.shown < 0 ? 1 : this.shown ? clamp((T - this.shown) / .7, 0, 1) : 0; if (!a && eyes) return;
    if (!this.pale || this.pale.width !== px) { free(this.pale); this.pale = lineSheet(pic, px, dark ? PALEN : PALE, p => !p.s, false, null, .55); }   // nose, mouth, fur: what is not traced
    c.lineCap = c.lineJoin = 'round'; const line = r => { const n = Math.max(2, Math.floor(r.p.length * (a || 1))); c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(r.p[i][0], r.p[i][1]) : c.moveTo(r.p[i][0], r.p[i][1]); c.stroke(); };
    c.globalAlpha = this.fin ? .8 + .2 * Math.sin(T * 4) : a ? .55 * a : .3; if (this.fin) { if (!this.bold || this.bold.width !== px) { free(this.bold); this.bold = lineSheet(pic, px, dark ? '#ffffff' : '#8f7fe0', p => !p.s, false, null, .6); } c.drawImage(this.bold, 0, 0, 1000, 1000); } else c.drawImage(this.pale, 0, 0, 1000, 1000); c.globalAlpha = 1; if (this.fin) return;
    sh.st.forEach((s, i) => { if (s.done) return; const on = a && i === this.cur; if (on) { c.strokeStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(120,100,190,.16)'; c.lineWidth = 20 * pt; s.runs.forEach(line); } c.globalAlpha = a ? 1 : .45; c.lineWidth = (on ? 5 : 3) * pt; c.strokeStyle = on ? (dark ? '#ffffff' : '#6f5bd0') : dark ? 'rgba(185,169,255,.6)' : 'rgba(150,138,198,.75)'; s.runs.forEach(line); c.globalAlpha = 1; });
    const s = sh.st[this.cur]; if (a >= 1 && s && !s.done && !this.act) { const all = s.runs.reduce((n, r) => n + r.p.length, 0), q = (T * 42) % (all + 26); let k = q; for (const r of s.runs) { if (k < r.p.length) { for (let j = 0; j < 7; j++) { const v = r.p[Math.floor(k) - j * 2]; if (v) disc(c, v[0], v[1], (7.5 - j) * pt, `rgba(255,${dark ? 240 : 170},${dark ? 150 : 40},${.95 - j * .13})`); } break; } k -= r.p.length; } }
  },
  face(c, pic, dark, dt) {
    const e = pic.eyes || []; if (!e.length) return; let gx = 500, gy = 620; const a = this.act; if (a) [gx, gy] = this.U(a); else if (this.sel === null) { gx = -900; gy = 500; } else if (this.goal) [gx, gy] = this.goal;
    const m = e[0], d = Math.hypot(gx - m.x, gy - m.y) || 1, q = Math.min(1, d / 160); this.look.x += ((gx - m.x) / d * q - this.look.x) * Math.min(1, dt * 9); this.look.y += ((gy - m.y) / d * q - this.look.y) * Math.min(1, dt * 9);
    if (T > this.blinkAt + .15) this.blinkAt = T + 1.6 + Math.random() * 3; drawEyes(c, pic, { ...this.look, blink: T > this.blinkAt ? 1 : 0, glow: dark });
  },
  palette(c) {
    const dark = this.mode === 'dark' && this.stage < 2, none = this.sel === null && !this.rub;
    for (const s of this.slots) {
      const on = s.i === 8 ? this.rub : !this.rub && this.sel === s.i; let k = back((T - this.t0) * 4 - s.i * .16) * (on ? 1.14 : 1); if (k <= 0) continue; if (none && s.i < 8) k *= 1 + .13 * Math.max(0, Math.sin(T * 5 - s.i * .75)); if (this.pslot === s.i) k *= .93;
      c.save(); c.translate(s.x + (on ? 3 : 0), s.y); c.scale(k, k);
      if (s.i === 8) { const w = s.w, h = s.h; if (on) { rbox(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 15); c.fillStyle = '#fff'; c.fill(); } rbox(c, -w / 2, -h / 2, w, h, 11); c.fillStyle = '#ffb3cd'; c.fill(); c.save(); c.clip(); c.fillStyle = '#5b7cff'; c.fillRect(-w / 2, -h / 2, w * .46, h); c.fillStyle = '#fff'; for (const q of [.08, .23, .38]) c.fillRect(-w / 2 + w * q, -h / 2, w * .055, h); c.restore(); rbox(c, -w / 2, -h / 2, w, h, 11); c.lineWidth = 3; c.strokeStyle = 'rgba(60,20,70,.55)'; c.stroke(); }
      else if (dark) { disc(c, 0, 0, s.r * 1.12, on ? '#fff' : 'rgba(255,255,255,.2)'); disc(c, 0, 0, s.r, NIGHT); if (s.i < 6) c.drawImage(stamp(s.i, 128), -s.r * 1.25, -s.r * 1.25, s.r * 2.5, s.r * 2.5); else for (let j = 0; j < 12; j++) { const a = -.8 + j * .13, x = -s.r * .6 + j * s.r * .11, y = Math.sin(j * .55) * s.r * .4; c.beginPath(); c.arc(x, y, s.r * .15, 0, 7); c.fillStyle = s.i === 7 ? `hsl(${j * 30} 100% 65%)` : GLOW[6]; c.fill(); } }
      else { disc(c, 0, 0, s.r * 1.16, on ? '#fff' : 'rgba(255,255,255,.38)'); this.blob(c, s.r, s.i); }
      c.restore();
    }
    if (this.stage === 2) {
      if (tall()) { c.fillStyle = SECT[sectOf(this.id)].side; c.fillRect(colB(), H - 118, W - colB(), 118); } else { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(colB(), 0, colW() - colB(), H); }
      const col = this.sel === null ? 6 : this.sel; for (const b of this.bs) { const on = !this.rub && this.br === b.i, k = back((T - this.t0) * 4 - b.i * .1) * (on ? 1.1 : this.pbr === b.i ? .9 : 1); if (k <= 0) continue; c.save(); c.translate(b.x, b.y); c.scale(k, k); if (on) { disc(c, 0, 0, b.r + 5, COLORS[col]); disc(c, 0, 0, b.r + 2, '#fff'); } disc(c, 0, 0, b.r, on ? '#ffffff' : 'rgba(255,255,255,.86)'); const q = b.r * 1.86; c.save(); disc(c, 0, 0, b.r); c.clip(); c.drawImage(brushIcon(b.i, col, Math.ceil(q * DPR)), -q / 2, -q / 2, q, q); c.restore(); c.restore(); }
    }
  },
  /* a round scribble, the way she drew the colours */
  blob(c, r, i) {
    disc(c, 0, 0, r * .9, COLORS[i]); c.strokeStyle = COLORS[i]; c.lineWidth = r * .14; c.lineCap = 'round'; c.beginPath(); for (let a = 0; a < 6.283 * 2.15; a += .25) { const q = r * (.93 + .06 * Math.sin(a * 1.9 + i * 2)), x = Math.cos(a + i) * q, y = Math.sin(a + i) * q * (.98 - .03 * Math.sin(a)); a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = r * .09; c.beginPath(); for (let a = 0; a < 9; a += .25) { const q = r * (.2 + a * .062), x = Math.cos(a + i * 1.3) * q, y = Math.sin(a + i * 1.3) * q; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  },
  buttons(c) {
    const b = W < 600 ? 48 : 58, j = W < 600 ? 84 : 104; this.btns = [{ x: W - b / 2 - 14, y: b / 2 + 14, r: b / 2 + 6, tap: () => { Snd.pop(0); go(Gallery); } }]; roundBtn(c, this.btns[0].x, this.btns[0].y, b, 'x', pressed === this.btns[0].x + ',' + this.btns[0].y);
    const ok = this.fin ? T > this.fin + .9 : this.stage === 2 && this.painted(); if (ok || (!this.sh.ops.length && this.rec.q)) { const y = this.btns[0].y + b + 26, x = this.btns[0].x; this.btns.push({ x, y, r: b / 2 + 5, tap: () => this.fresh() }); roundBtn(c, x, y, b, ok ? 'sheet' : 'undo', pressed === x + ',' + y); } if (!ok) { this.joyAt = 0; return; } if (!this.joyAt) { this.joyAt = T; Snd.pop(7); }
    const x = W - j / 2 - 16, y = this.P.y + this.P.h - j / 2 - 8, t = (T - this.joyAt) % 3, h = t < .5 ? Math.sin(t / .5 * Math.PI) * 16 : 0; const k = back((T - this.joyAt) * 3); c.save(); c.translate(x, y - h); c.scale(k, k); roundBtn(c, 0, 0, j, 'joy', pressed === x + ',' + y, '#ffc400'); c.restore(); this.btns.push({ x, y, r: j / 2, tap: () => playIt(this.id, true) });
    if (this.stage < 2) { const v = H < 480 ? [x, y - j - 10] : [x - j - 14, y], h2 = Math.max(0, Math.sin(T * 3.2)) * (this.small() ? 5 : 12), k2 = back((T - this.joyAt) * 3 - .5); if (k2 > 0) { c.save(); c.translate(v[0], v[1] - h2); c.scale(k2, k2); roundBtn(c, 0, 0, j, 'brush', pressed === v[0] + ',' + v[1], '#ff5fb0'); c.restore(); } this.btns.push({ x: v[0], y: v[1], r: j / 2, tap: () => this.colour() }); }
  },
  /* are there small lines still to go over? */
  small() { const g = this.sh; return !!g.dn && !g.pg && g.dg < g.dn * .93; },
  painted() { if (!this.sh.pg) return false; const g = this.sh.got, bg = regions(this.sh.pg).bg; let n = 0; for (let r = 1; r < g.length; r++) if (r !== bg) n += g[r]; return n > 60; },
  /* the hand that shows what to do when nothing happens */
  hand(c) {
    const idle = T - this.touched, s = W < 600 ? 58 : 78; this.goal = null; if (this.act) return;
    if (this.sel === null && !this.rub) { if (T - this.t0 < 1.5 || idle < 1.5) return; const t = (idle - 1.5) % 2.4, b = this.slots[2], q = t < .7 ? ease(t / .7) : 1; thing(c, 'hand', b.x + 60 - 38 * q + s * .1, b.y + 70 - 48 * q + s * .42 + (t > .9 && t < 1.1 ? -6 : 0), s, -.35); return; }
    let path = null; if (this.stage === 0) { const g = this.sh.st[this.cur] && this.sh.gaps(this.sh.st[this.cur]).sort((a, b) => b.n - a.n)[0]; if (g) path = g.r.p.slice(g.a, g.b); }
    else if (this.stage === 1) {
      if (idle > (this.small() ? 9 : 2.5) && this.btns.length > 1) { const b = this.btns[this.btns.length - 1], t = idle % 1.6; if (T < this.fin + 2) return; thing(c, 'hand', b.x + 14, b.y + s * .5 - (t < .3 ? t * 30 : 0), s, -.2); return; }
      const dc = this.sh.dc; if (!this.small()) return; if (!this.spot || !this.spot.length || dc[this.spot[0][2]] !== 1) { const f = dc.indexOf(1); this.spot = []; if (f >= 0) { const fx = f % GN, fy = Math.floor(f / GN); for (let y = fy; y < Math.min(GN, fy + 14); y++) for (let x = Math.max(0, fx - 14); x < Math.min(GN, fx + 14); x++) if (dc[y * GN + x] === 1) this.spot.push([x * 4 + 2, y * 4 + 2, y * GN + x]); } } path = this.spot;
    }
    else if (!this.painted()) { const b = this.big(); if (b) { path = []; for (let i = 0; i < 40; i++) path.push([b[0] + Math.sin(i * .5) * b[2] * .3, b[1] + (i / 40 - .5) * b[2] * .5]); } }
    if (!path || !path.length) return; if (idle > 2.2) this.goal = path[Math.floor(path.length / 3)];
    if (idle > 4.5 && this.showed < 3) { if (!this.h0) this.h0 = T; const t = (T - this.h0) / 1.9; if (t > 1.25) { this.h0 = 0; this.showed++; this.touched = T - 1.5; return; } const q = path[Math.min(path.length - 1, Math.floor(ease(t * .8) * path.length))]; thing(c, 'hand', this.ox + q[0] * this.u + s * .07, this.oy + q[1] * this.u + s * .44, s, 0, clamp((1.25 - t) * 5, 0, 1)); } else this.h0 = 0;
  },
  big() { const P = this.sh.pg; if (!P || !areaParts(P)) return null; const g = regions(P); let b = 0; for (let r = 1; r <= g.n; r++) if (r !== g.bg && (!b || P._at[r][2] > P._at[b][2])) b = r; return P._at[b]; },
  wid2() { return (this.stage === 2 ? 40 : W < 600 ? 34 : 42) / this.u; },
  /* --- finger --- */
  pick(i) { this.pslot = i; if (i === 8) { this.rub = true; if (this.sel === null) this.sel = 4; if (!this.shown) this.shown = T; } else { this.rub = false; this.sel = i; this.colAt = T; if (!this.shown) this.shown = T; } Snd.pop(i); this.touched = T; },
  down(p) {
    this.touched = T; if (p.x < colW() || (this.bs.length && tall() && p.y > H - 118)) { let b = this.slots[0], m = 1e9; for (const q of this.bs) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < m) { m = d; b = q; } } const br = m; for (const s of this.slots) { const d = Math.hypot(s.x - p.x, (s.y - p.y)); if (d < m) { m = d; b = s; } } if (m < br || !this.bs.length) this.pick(b.i); else { this.br = this.pbr = b.i; this.rub = false; if (this.sel === null) this.sel = 6; if (!this.shown) this.shown = T; Snd.pop(b.i % 8); } p.pal = 1; return; }
    if (!this.act) this.start(p);
  },
  start(p) {
    const col = this.stage === 2; if (this.sel === null) this.pick(this.mode === 'dark' && !col ? 0 : Math.floor(((T * 5 / .75) % 8.4)) % 8); this.act = p; p.len = 0; p.mv = T; this.pend = 0; this.pslot = -1; const [x, y] = this.U(p), o = {}; if (this.mode === 'dark' && !col) o.b = this.sel; else o.c = this.sel; o.w = Math.round(this.wid);
    if (this.rub) { this.jobs = this.jobs.filter(j => !j(1)); delete o.b; delete o.c; o.e = 1; o.w = Math.round(this.wid2()); if (col && this.mode !== 'paint') o.z = 1; p.area = col ? this.sh.area(x, y) : 0; }
    else if (col) { o.r = this.sh.area(x, y); if (this.br) o.t = this.br; o.w = Math.round(this.wid * BWIDE[this.br]); }
    else {
      let b = -1, m = 1e9; if (!this.fin) this.sh.st.forEach((s, i) => { if (!s.done) for (const r of s.runs) for (const q of r.p) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < s.tol * 1.2 && d < m) { m = d; b = i; } } });
      if (this.fin || ((b < 0 || m > 14 / this.u) && this.sh.nearSmall(x, y, (b < 0 ? 20 : 9) / this.u))) { o.m = 1; o.w = Math.round((this.fin ? 46 : 38) / this.u); } else if (b >= 0) { this.cur = b; o.s = b; }
    }
    p.ink = this.sh.begin(o); this.sh.fresh = 0; this.sh.add(p.ink, x, y); p.ux = x; p.uy = y; this.changed = true; if (this.mode === 'dark' && !this.rub) Snd.star(this.n = (this.n || 0) + 1);
  },
  move(p, pts) {
    if (p.pal && p.x > colW() + 14 && !this.act) { p.pal = 0; this.start(p); return; }
    if (this.act !== p) {                          // another finger: it takes over when the first one is gone, rests or only touched
      const a = this.act; if (p.pal || p.old || !p.far || (a && a.len >= 6 && T - a.mv < .6 && !(p.type === 'pen' && a.type !== 'pen'))) return;
      if (a) { a.old = 1; if (a.len < 6 && a.ink) { this.jobs.forEach(j => j(1)); this.jobs = this.jobs.filter(j => j.end); this.sh.ops = this.sh.ops.filter(o => o !== a.ink); a.ink = this.act = null; this.sh.redo(); } else this.lift(a); }
      this.start(p); return;
    }
    if (!p.ink) return; this.touched = p.mv = T;
    if (p.ink.r !== undefined && p.ink.r === regions(this.sh.pg).bg && p.len < 60) {   // started a little outside the line: the area she runs into is the one she means
      for (const q of pts || [p]) { const [x, y] = this.U(q), r = this.sh.area(x, y); if (r !== p.ink.r) { const o = p.ink; this.sh.ops = this.sh.ops.filter(a => a !== o); this.sh.redo(); p.ink = this.sh.begin({ c: o.c, w: o.w, r, ...(o.t ? { t: o.t } : {}) }); this.sh.add(p.ink, x, y); p.ux = x; p.uy = y; break; } }
    }
    for (const q of pts || [p]) { const [x, y] = this.U(q), d = Math.hypot(x - p.ux, y - p.uy); if (d * this.u < 1.6) continue; p.len += d * this.u; this.sh.add(p.ink, x, y); if (p.ink.m && Math.random() < .3) Fx.burst(q.x, q.y, 1, this.mode === 'dark' ? ['#ffffff', GLOW[p.ink.b]] : [COLORS[p.ink.c], '#ffd93b'], 60); p.ux = x; p.uy = y; }
    if (p.ink.e) Snd.rub(); else if (this.sh.fresh > 11) { this.sh.fresh = 0; Snd.tick(this.n = (this.n || 0) + 1); } else if ((this.mode === 'dark' || p.ink.t === 4 || p.ink.t === 6) && p.len > (p.sl || 0) + 60) { p.sl = p.len; Snd.star(this.n = (this.n || 0) + 1); }
    if (this.st() && !this.fin) { const s = this.st()[this.cur]; if (s && !s.done && this.sh.share(s) > .985) this.settle(); }
  },
  lift(p) {
    if (!p.ink) return; const o = p.ink; p.ink = null; this.act = null; this.sh.finish(o); this.lastLift = T; this.touched = T;
    if (o.e && this.stage === 2 && p.len < 8 && T - p.t > .6 && p.area !== regions(this.sh.pg).bg) { this.sh.wipe(p.area); this.sh.ops.push({ x: p.area }); }
    if (o.r !== undefined && !o.e) this.close(o);
    if (this.st()) {
      this.st().forEach(s => { if (s.done && (this.sh.share(s) < .6 || (o.e && this.fin && !this.sh.ready(s)))) s.done = false; });
      if (this.fin && !this.st().every(s => s.done)) { this.fin = 0; this.stage = 0; this.rec.d = 0; this.next(); }
      if (this.stage === 1 && o.m && !this.small() && !this.hinted) { this.hinted = 1; Snd.win(); const P = this.P; for (let i = 0; i < 4; i++) Fx.burst(P.x + P.w * (.2 + i * .2), P.y + P.h * .35, 12, null, 260); }
      if (!this.fin) this.pend = T + .4;
    }
    this.keep();
  },
  up(p) { this.pslot = this.pbr = -1; if (this.act === p) this.lift(p); },
  cancel(p) { this.pslot = this.pbr = -1; if (this.act === p) this.lift(p); },
  /* colouring: when nearly all of an area is painted, the last bits close by themselves; airy brushes keep their gaps */
  close(o) {
    const r = o.r, g = this.sh, bg = regions(g.pg).bg, side = Math.sqrt(g.all[r]) * 4 * this.u, k = o.t || 0; if (r === bg || g.got[r] >= g.all[r]) return; if (g.got[r] < g.all[r] * (side < 60 ? .3 : .88)) return;
    const at = [o.p[o.p.length - 2], o.p[o.p.length - 1]], t0 = T, c = o.c;
    if (k === 5 || k === 7 || k === 9) g.setArea(r, 1, k * 8 + c + 1);
    else { g.setArea(r, 1, k * 8 + c + 1); g.ops.push({ f: r, c, ...(k ? { t: k } : {}) }); let done = false; this.jobs.push(all => { if (this.sh !== g) return true; if (done) return true; const t = all ? 1 : (T - t0) / .32; if (t >= 1) { g.fillArea(r, c, null, k); done = true; } else g.fillArea(r, c, [at[0], at[1], 30 + t * 700], k); return done; }); }
    let rest = 0; for (let i = 1; i < g.all.length; i++) if (i !== bg && g.got[i] < g.all[i] * .75) rest++; if (!rest && !this.cheerAt) { this.cheerAt = T; this.rec.d = 1; this.changed = true; this.cheer(); return; }
    Snd.part(); Fx.burst(this.ox + at[0] * this.u, this.oy + at[1] * this.u, 12, [COLORS[c], '#ffffff', '#ffd93b']);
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
  resize() { if (this.act) this.lift(this.act); this.jobs.forEach(j => j(1)); this.jobs = []; this.settle(true); this.lay(); if (this.st()) { this.next(); if (!this.fin && this.st().every(s => s.done)) this.end(); } },
};
const voice = id => .8 + rand(id.length * 7 + id.charCodeAt(id.length - 1)) * .7;
