/* Finger-friendly tools. Zoom changes only the view, never the saved paper.
   A second finger can move the paper without leaving a dot or a bucket fill. */
const toolHeight = () => H < 480 ? 44 : W < 600 ? 52 : 64;
const drawingTools = {
  view(z, x, y, a, b) {
    this.stopGlint();
    const P = this.P, midX = P.x + P.w / 2, midY = P.y + P.h / 2;
    this.zoom = clamp(z, 1, 4);
    if (this.zoom < 1.02) { this.zoom = 1; this.dragPaper = false; }
    this.u = this.baseU * this.zoom;
    const origin = (mid, target, at, span) => {
      const centre = mid - 500 * this.u;
      const room = this.zoom === 1 ? 0 : Math.max(0, 500 * this.u - span / 2 + 60);
      return clamp(target - at * this.u, centre - room, centre + room);
    };
    this.ox = origin(midX, x, a, P.w); this.oy = origin(midY, y, b, P.h);
    this.qkey = ''; this.touched = T;
  },
  zoomAt(z, x, y) { this.view(z, x, y, ...this.U({ x, y })); },
  onPaper(p) { const P = this.P; return p.x >= P.x && p.x <= P.x + P.w && p.y >= P.y && p.y <= P.y + P.h; },
  startPinch(p) {
    if (p.type !== 'touch' || this.pan || !this.onPaper(p)) return false;
    if (this.pinch) { p.dead = 1; return true; }
    const a = [...ptrs.values()].find(q => q !== p && !q.dead && !q.btn && !q.pal && q.type === 'touch' && this.onPaper(q));
    if (!a || (this.act && this.act !== a)) return false;
    if (a === this.act) {
      if (a.len > 10 || T - a.t > .45) this.lift(a);
      else {
        const at = this.past.pop(), sh = this.sh;
        a.ink = this.act = null; sh.ops = at.slice();
        if (!sh.rewind(at, true)) sh.redo();
        this.next2 = a.redos; this.rec.o = sh.ops; this.changed = a.changed;
        this.cur = a.cur; this.qkey = '';
      }
    }
    a.gesture = p.gesture = 1;
    const mid = { x: (a.x + p.x)/2, y: (a.y + p.y)/2 };
    this.pinch = { a, p, anchor: this.U(mid), distance: Math.max(12, Math.hypot(a.x-p.x, a.y-p.y)), z: this.zoom };
    return true;
  },
  movePinch() {
    if (!this.pinch) return;
    const { a, p, distance, z, anchor } = this.pinch;
    this.view(z * Math.hypot(a.x-p.x, a.y-p.y)/distance, (a.x+p.x)/2, (a.y+p.y)/2, ...anchor);
  },
  stopPinch() { this.pinch = null; },
  // A cold sheet can take several frames to restore. Retain strokes made
  // while it catches up, including a quick tap finished before the last frame.
  waitForInk(p) {
    const style = { sel: this.sel, rub: this.rub, size: this.size, detailSize: this.detailSize, br: this.br, pat: this.pat, cust: this.cust, bucket: this.bucket };
    const stroke = { p, style, path: [{x:p.x, y:p.y}] };
    this.waiting.push(stroke); p.waiting = stroke; this.hurry = 1;
  },
  resumeInk(force = false) {
    if (!this.waiting.length || this.late) return;
    if (force) this.sh.catchUp();
    if (this.sh.todo) return;
    for (const {p, style, path, lifted} of this.waiting.splice(0)) {
      delete p.waiting;
      if (p.gesture || this.act) continue;
      const now = { x:p.x, y:p.y };
      const active = { sel:this.sel, rub:this.rub, size:this.size, detailSize:this.detailSize, br:this.br, pat:this.pat, cust:this.cust, bucket:this.bucket };
      Object.assign(this, style); Object.assign(p, path[0]); this.start(p);
      Object.assign(p, now);
      if (path.length > 1) this.move(p, path.slice(1));
      if (lifted) this.up(p);
      if (lifted || active.sel !== null) Object.assign(this, active);
    }
  },
  // Close only the last few pixels between round caps. Never write a
  // generated point into the original stroke or award progress for a join.
  joinTip(o) {
    if (o.e || o.m || o.fine || o.g || o.r !== undefined || o.b !== undefined || o._l < o.w * 2) return;
    const p = o._path || o.p, x = p[p.length-2], y = p[p.length-1], sh = this.sh;
    let gap = Math.min(8, 5 / this.u), end;
    const check = (a, b, w) => {
      const d = Math.hypot(a-x, b-y) - (w+o.w)/2;
      if (d < gap) { gap = d; end = [a,b]; }
    };
    if (o._l > o.w * 4) check(p[0], p[1], o.w);
    for (let j = sh.ops.length - 2, n = 0; j >= 0 && n < 6; j--, n++) {
      const v = sh.ops[j];
      if (v.e) break;
      if (v.s !== o.s || v.g || v.m || v.fine || !v.p || v.p.length < 4) continue;
      const at = v.guide ? traceGuide(sh.st[v.s], v.guide, v.a, v.fit) : (a, b) => [a,b];
      for (const i of [0, v.p.length-2]) check(...at(v.p[i], v.p[i+1]), v.w);
    }
    if (end && gap > .5) return [x, y, ...end];
  },
  // Explicitly skip only the missing pieces of the current outline. Their
  // colour is neutral, and Undo treats them as one assisted action.
  completeStep(s, single) {
    const sh = this.sh;
    if (s.done) return;
    // A generated stroke updates nearby coverage, including other runs of
    // this step. Keep the original gaps and finger anchors for every run.
    const paths = sh.gaps(s).map(({ r, a, b }) => {
      const p = [];
      const at = i => { const v = r.cov[i]; return v ? [v.x, v.y] : r.p[i]; };
      for (let j = Math.max(0, a-1); j <= Math.min(b, r.p.length-1); j++) p.push(...at(j));
      return p;
    });
    let first = true;
    for (const p of paths) {
      const o = sh.begin({ c: this.mode === 'dark' ? '#ede6ff' : DARKLINE, s: s.si, w: 13, g: 1, skip: single ? (first ? 1 : 3) : 2 });
      for (let j = 0; j < p.length; j += 2) sh.add(o, p[j], p[j+1]);
      sh.finish(o); first = false;
    }
    s.done = true;
  },
  skipStep() {
    if (this.stage !== 0 || this.act || this.late || this.sh.todo) return;
    this.step();
    this.completeStep(this.sh.st[this.cur], true); this.next();
    this.shown = -9; this.touched = T; this.changed = true; this.pend = 0;
    if (this.sh.st.every(s => s.done)) this.end(true);
    this.keep(); Snd.pop(3);
  },
  // Keep the raw drawing. Anything missing is completed only on explicit request.
  colour() {
    if (this.stage === 2 || this.late) return;
    this.resumeInk(true);
    if (this.act) this.lift(this.act);
    this.step(); this.jobs = []; this.pend = 0;
    const sh = this.sh, finished = !!this.fin, empty = !sh.ops.length;
    if (!empty && !this.personal()) for (const s of sh.st) this.completeStep(s, false);
    if (this.personal() && !empty) sh.prepare({ k: 4, v3: 1, learn:this.lesson });
    else { if (empty) this.lesson = 0; sh.prepare({ k: empty ? 2 : 3, skip: finished ? 0 : 2, v3: 1, ...(sh.ops.some(o => o.fine) ? { hand: 1 } : {}) }); }
    this.stage = 2; this.changed = true; this.rub = this.bucket = false;
    if (this.sel === null) this.sel = 6;
    this.lay(); this.t0 = this.touched = T; this.keep(); Snd.pop(9);
  },
  pour(p) {
    if (!this.onPaper(p) || this.stage !== 2 || this.sh.todo || this.late) return;
    const g = this.sh, [x, y] = this.U(p), c = this.hue(), r = g.area(x, y);
    if (!r || x < 0 || y < 0 || x >= 1000 || y >= 1000 || r === regions(g.pg).bg) {
      if (this.warnOpening(x,y)) { Snd.pop(1); return; }
      // A tap on the paper must never flood the background.
      Fx.burst(p.x, p.y, 5, ['#aca3d1', '#c9baff'], 52); Snd.pop(0); return;
    }
    this.step();
    const op = { f: r, c, bkg: 1 };
    if (this.pat) op.pat = this.pat;
    if (g.pg.modern) op.v2 = 1;
    if (g.pg.least === 25) op.v3 = 1;
    g.play([op]); this.changed = true; this.touched = T; this.lvAt = 0;
    this.reward(p.x, p.y, c); this.keep();
  },
  allPainted() {
    const g = this.sh, { bg, size } = regions(g.pg);
    if (g.all.length < 3) return false;
    // Tiny details are optional. Give the same finish signal as on older pages.
    let count = 0, painted = 0;
    for (let i = 1; i < g.all.length; i++) if (i !== bg) {
      if (g.got[i] >= g.all[i] * .75) painted++;
      else if (size[i] >= 40) return false;
      if (size[i] >= 40) count++;
    }
    return count > 0 || painted > 0;
  },
  reward(x, y, c) {
    if (this.allPainted() && !this.cheerAt) { this.cheerAt = T; this.rec.d = 1; this.changed = true; this.cheer(); return; }
    Snd.part(); Fx.burst(x, y, 10, [CO(c), '#ffffff', '#ffd93b'], 100);
  },
  // A separate row keeps tools off the picture, even when the paper is enlarged.
  toolbar(c, ok) {
    const P = this.P, height = toolHeight(), y = P.y - height / 2, gap = 5;
    const left = [], right = [], item = (id, tap, enabled = true, on = false) => ({ id, tap, enabled, on });
    left.push(item('undo', () => !this.sh.ops.length && this.rec.q ? this.fresh() : this.undo(), this.sh.ops.length || this.rec.q),
              item('redo', () => this.redo(), this.next2.length));
    left.push(item(this.zoom >= 3.95 ? 'less' : 'zoom', () => {
      this.zoomAt(this.zoom < 1.95 ? 2 : this.zoom < 3.95 ? 4 : 1, P.x + P.w/2, P.y + P.h/2); Snd.pop(4);
    }, true, this.zoom > 1));
    if (this.zoom > 1) left.push(item('hand', () => { this.dragPaper = !this.dragPaper; this.touched = T; }, true, this.dragPaper));
    if (this.stage === 0) {
      left.push(item('lessons', () => { this.menu = true; this.qkey = ''; Snd.pop(5); },true,this.lesson>0));
      if (this.personal() && !MuseumPlay.works[this.id]) left.push(item('peek', () => { this.peek = T<this.peek ? 0 : T+4; this.qkey=''; },true,T<this.peek));
    }
    if (MuseumPlay.works[this.id]) left.push(item('peek', () => { this.menu = 'museum'; this.qkey = ''; Snd.pop(4); }));
    if (this.stage === 2) left.push(item('bucket', () => {
      this.bucket = !this.bucket; this.dragPaper = this.rub = false;
      if (this.sel === null) this.sel = 6;
      this.touched = T; Snd.pop(5);
    }, true, this.bucket));
    if (this.stage === 2) left.push(item('patterns', () => {
      this.menu = 'patterns'; this.qkey = ''; this.stopWarning(); Snd.pop(5);
    }));
    if (this.stage === 2 && this.sh.ops.length === 1 && this.sh.ops[0].k === 2)
      left.push(item('lessons', () => { this.menu = true; this.qkey = ''; Snd.pop(5); }));
    right.push(item('x', () => { Snd.pop(0); go(Gallery); }));
    if (ok) right.push(item('sheet', () => this.fresh()));
    const count = left.length + right.length, q = Math.min(height - 7, (P.w - (count-1)*gap)/count);
    const row = (a, edge, dir) => a.forEach(({ id, tap, enabled, on }, i) => {
      const x = edge + dir * (q/2 + i*(q+gap)), down = pressed === x + ',' + y;
      c.save(); if (!enabled) c.globalAlpha = .43;
      if (id === 'patterns') this.patternButton(c,x,y,q,down);
      else roundBtn(c, x, y, q, id, down, on ? '#6138ce' : null);
      if (id === 'bucket') {
        const v = q * (down ? .92 : 1);
        disc(c, x + v * .23, y + v * .20, v * .105, '#fff');
        disc(c, x + v * .23, y + v * .20, v * .085, CO(this.hue()));
      }
      c.restore();
      if (enabled) this.btns.push({ x, y, r: q/2 + 2, id, tap, q: 1 });
    });
    row(right, P.x + P.w, -1); row(left, P.x, 1);
  },
  buttons(c) {
    const P = this.P, paint = this.stage === 2, row = P.w < 560 || P.h < 380;
    const ok = this.personal() ? this.sh.ops.some(o=>o.p && !o.e && o.p.length>2) : paint ? this.painted() || !!(this.fin && this.rec.d) : this.fin && T > this.fin + .9;
    this.btns = []; this.toolbar(c, ok);
    if (this.sh.todo || this.late) {
      const x = P.x + P.w/2, y = P.y + 20;
      for (let i = 0; i < 3; i++) disc(c, x+16*(i-1), y-5*Math.max(0, Math.sin(T*7-i)), 5, ['#ff5b9d','#ffc531','#2f9bff'][i]);
      this.btns = this.btns.filter(b => b.id === 'x');
      return;
    }
    this.showExample(c);
    if (paint || this.stage === 1) {
      const detail = !paint, horizontal = detail ? P.w >= 332 : row;
      const z = detail ? Math.min(40, Math.max(30, (P.h-41)/3)) : W < 600 || H < 480 ? 38 : 46;
      const selected = detail ? this.detailSize : this.size;
      for (let i = 0; i < 3; i++) {
        const x = P.x + 8 + z/2 + (horizontal ? (z+7)*i : 0), y = P.y + P.h - 9 - z/2 - (horizontal ? 0 : (z+7)*(2-i));
        const on = !this.bucket && !this.dragPaper && selected === i;
        disc(c, x, y + 2, z/2 + 2, 'rgba(40,20,60,.2)'); disc(c, x, y, z/2 + 2, on ? this.seen() : '#fff');
        disc(c, x, y, z/2 - 1, '#fff'); disc(c, x, y, [3, 8.5, 14][i] * z/44, on ? this.seen() : '#9a8fc0');
        this.btns.push({ x, y, id: (detail ? 'detail' : 'size') + i, r: z/2 + 3, q: 1, tap: () => {
          if (detail) this.detailSize = i; else this.size = i;
          this.bucket = this.dragPaper = false; this.touched = T; Snd.pop(i*2); this.prefs();
        } });
      }
    }
    const j = Math.min(row ? 64 : 86, P.w * .25, P.h * .23), y = P.y + P.h - j/2 - 12;
    const action = (id, x, tap, ring) => {
      roundBtn(c, x, y, j, id, pressed === x + ',' + y, ring);
      this.btns.push({ x, y, r: j/2 + 2, id, tap, q: 1 });
    };
    const x = P.x + P.w - j/2 - 12;
    if (ok) action('joy', x, () => playIt(this.id, true), '#ffc400');
    if (!paint) {
      if (this.stage === 0 && !this.personal()) action('skip', P.x + 12 + j/2, () => this.skipStep(), '#baa6ff');
      action('brush', ok ? x-j-14 : x, () => this.colour(), '#ff5fb0');
    }
  },
};
