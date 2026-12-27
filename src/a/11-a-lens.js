/* Fine work on a phone. Only the middle brush adapts to a small area.
   Save the actual width in the stroke so undo, play and reload agree. */
const lensTools = {
  paintWidth(r) {
    const w = this.wid * BWIDE[this.pat ? 0 : this.br] / this.zoom, n = this.sh.all[r];
    let width = w * [.21, 1, 1.75][this.size];
    if (this.size === 1 && n && r !== regions(this.sh.pg).bg) {
      // Each cell in the coverage grid measures four picture units.
      width = clamp(.65 * 4 * Math.sqrt(n), .26 * w, w);
    }
    return Math.max(2, Math.round(width));
  },

  lensView() {
    if (this.stage !== 2 || this.pan || this.pinch || this.dragPaper || ptrs.size !== 1) return null;
    const p = this.act || (this.bucket && ptrs.values().next().value);
    if (!p || !p.alone || p.type !== 'touch' || p.dead || p.gesture || !this.onPaper(p)) return null;
    const o = p.ink;
    if (p.pour ? p.far && !p.aim : !o || (!o.e && this.size === 2)) return null;
    // A tap or a broad sweep needs no overlay. Once open, follow this stroke.
    const old = this.loupe;
    if (old && old.start === p.t) {
      if ((old.px === p.x && old.py === p.y) || T - old.t < .031) return old;
    } else {
      if (T - p.t < .24) return null;
      if (!p.pour && !o.e && this.size === 1 && o.w * this.u > 22 && (T - p.t < .42 || (p.len > 14 && T - p.mv < .35))) return null;
    }

    const P = this.P, r = Math.min(62, P.w * .18, P.h * .21), pad = r + 10, d = r + 46;
    const left = P.x + pad, right = P.x + P.w - pad, top = P.y + pad, bottom = P.y + P.h - pad;
    if (r < 28) return null;
    // Prefer above the fingertip. Near a corner, find room without covering a tool.
    for (const [dx, dy] of [[0,-d], [0,d], [d,0], [-d,0]]) {
      const x = clamp(p.x + dx, left, right), y = clamp(p.y + dy, top, bottom);
      if (Math.hypot(x - p.x, y - p.y) < r + 32) continue;
      if (this.btns.some(b => Math.hypot(b.x - x, b.y - y) < b.r + pad)) continue;
      return { x, y, r, px:p.x, py:p.y, start:p.t, t:T, rect:[x-pad, y-pad, x+pad, y+pad] };
    }
    return null;
  },

  // The fast drawing path leaves most pixels alone. Erase only the old circle
  // and let a stationary lens stay put until its surroundings need repainting.
  lensDamage(add, dirty) {
    const old = this.loupe, next = this.loupe = this.lensView();
    this.refreshLens = old !== next;
    if (!old) return;
    const [l,t,r,b] = old.rect;
    if (this.refreshLens || dirty.some(q => q[0] < r && q[1] < b && q[2] > l && q[3] > t)) {
      add(l,t,r,b); this.refreshLens = true;
    }
  },

  lens(c, quick = false) {
    if (quick && !this.refreshLens) return;
    if (!quick) this.loupe = this.lensView();
    if (!this.loupe) return;
    const {x,y,r,px,py} = this.loupe, sh = this.sh, dark = this.mode === 'dark';
    const ink = this.rub ? '#7865b1' : this.seen();
    c.save();
    disc(c, x, y + 3, r + 6, 'rgba(44,25,86,.23)');
    disc(c, x, y, r + 6, '#fff');
    disc(c, x, y, r + 3, '#7152d5');
    disc(c, x, y, r, dark ? NIGHT : PAPER); c.clip();
    // Crop the high-resolution layers, never the screen or a second full sheet.
    const [a,b] = this.U({x:px, y:py}), scale = this.u * Math.max(2, 3.4 / Math.sqrt(this.zoom)), half = r / scale;
    const part = (im, box) => {
      if (!im) return;
      const u = im.width / box.w, v = im.height / box.h;
      c.drawImage(im, (a-half-box.x)*u, (b-half-box.y)*v, 2*half*u, 2*half*v, x-r, y-r, 2*r, 2*r);
    };
    part(sh.pc, sh.box); part(sh.ink, sh.box);
    if (this.top) part(this.top, {x:0, y:0, w:1000, h:1000});
    const pic = PICS[this.id];
    if (pic.eyes && pic.eyes.some(e => Math.hypot(e.x-a, e.y-b) < 2*(half+e.r))) {
      c.save(); c.translate(x,y); c.scale(scale,scale); c.translate(-a,-b); this.face(c, pic, dark); c.restore();
    }
    // A small open centre leaves the detail itself visible.
    disc(c, x, y, 6);
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = ink; c.lineWidth = 2; c.stroke();
    c.restore();
  },
};
