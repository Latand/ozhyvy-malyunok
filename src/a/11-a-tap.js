// The widest brush doubles as a stamp on small, enclosed shapes. Until
// pointerup it behaves exactly like a brush, including in the magnifier.
const tapTools = {
  smallSpan(r) {
    const g = this.sh, cells = g.all[r];
    if (!r || !cells || cells > 24*24 || r === regions(g.pg).bg) return 0;
    const [x,y,X,Y] = g.span(r); // span includes an eight-unit margin on each side
    const w = X-x-16, h = Y-y-16, extent = Math.max(w,h);
    if (extent > 96 || (extent > 64 && cells*16 < .22*(w*w+h*h))) return 0;
    return extent;
  },

  contact(p, o) {
    p.detailSpan = this.smallSpan(o.r);
    if (!p.detailSpan || this.size !== 2 || p.pal || p.far || p.alone === false) return;
    const nominal = this.wid * BWIDE[o.t || 0] * 1.75 / this.zoom;
    if (p.detailSpan > nominal) return;
    // Leave room for touch jitter, but even a short deliberate drag is a stroke.
    p.tapRadius = Math.min(p.type === 'touch' ? 4.5 : 2, p.detailSpan * this.u * .34);
  },

  finishTap(p) {
    if (!p.tapRadius || p.cancelled || p.alone === false || p.far || p.gesture || !p.ink ||
        (p.releasedAt ?? T) - p.t > .48 || !this.onPaper(p) ||
        Math.hypot(p.x-p.x0,p.y-p.y0) > p.tapRadius) return false;
    const g = this.sh, stroke = p.ink, r = stroke.r;
    if (g.ops[g.ops.length-1] !== stroke || g.area(...this.U(p)) !== r) return false;
    const view = this.lensView();
    // Restore the pixels from just before contact. Retain that same history
    // checkpoint, so Undo restores the old paint, even through a pattern.
    g.flush();
    if (!g.rewind(this.past[this.past.length-1], false)) return false;
    g.ops.pop();
    this.act = p.ink = null;
    const op = { f:r, c:stroke.c, bkg:1 };
    for (const key of ['t','pat','v2','v3']) if (stroke[key]) op[key] = stroke[key];
    if (op.t) op.stamp = 1;
    g.play([op]);
    this.lastLift = this.touched = T;
    this.changed = true; this.lvAt = 0;
    this.lightPatch(r, stroke.c, view);
    if (!this.cheerAt && this.allPainted()) this.reward(p.x, p.y, stroke.c);
    else Snd.part();
    this.keep();
    return true;
  },

  // Clip one soft glint to the exact region. It is rendered below the ink,
  // on both paper and loupe, and never becomes a saved brush operation.
  lightPatch(r, colour, view) {
    const g = this.sh, lab = regions(g.pg).lab;
    const [a,b,A,B] = g.span(r), mask = new Path2D();
    const left = Math.max(0, a/2), right = Math.min(RN, A/2);
    for (let y=Math.max(0,b/2); y<Math.min(RN,B/2); y++) {
      for (let x=left; x<right;) {
        if (lab[y*RN+x] !== r) { x++; continue; }
        const first=x;
        while (x<right && lab[y*RN+x]===r) x++;
        mask.rect(2*first,2*y,2*(x-first),2);
      }
    }
    const [red,green,blue] = rgb(CO(colour));
    const tone = .30*red+.59*green+.11*blue > 205 ? '#8060ee' : '#ffffff';
    const lens = view && { ...view, ink:null, pointer:null, confirm:true };
    this.glint = { mask, tone, lens, a, b, A, B, start:T };
  },

  shine(c) {
    const f = this.glint;
    if (!f) return;
    const t = clamp((T-f.start)/.4,0,1);
    if (t >= 1) return;
    const {a,b,A,B} = f, w=A-a, h=B-b;
    c.save(); c.clip(f.mask);
    c.globalAlpha *= .76 * Math.sin(Math.PI * Math.sqrt(t));
    c.fillStyle = f.tone; c.fillRect(a,b,w,h);
    const x = a + (1.65*t-.32)*w;
    c.beginPath(); c.moveTo(x,b); c.lineTo(x+w*.19,b);
    c.lineTo(x-w*.07,B); c.lineTo(x-w*.26,B); c.closePath(); c.fill();
    c.restore();
  },
  stopGlint() {
    if (this.glint) { this.glint = null; this.qkey = ''; }
  },
};
