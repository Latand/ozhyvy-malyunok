/* The width is chosen at contact, then saved in picture units. Keep an
   unpainted margin on a tiny shape even with the default brush. */
const lensTools = {
  paintWidth(r) {
    const w = this.wid * BWIDE[this.pat ? 0 : this.br] / this.zoom;
    let width = w * [.21, 1, 1.75][this.size];
    const area = regions(this.sh.pg);
    if (r && r !== area.bg) {
      const side = 4 * Math.sqrt(this.sh.all[r] || area.size[r] / 4);
      const room = clamp(side/w - .5, 0, 1);
      const fraction = [.21, .4 + .25*room, .64 + .36*room][this.size];
      width = Math.min(width, Math.max([1, 1.6, 2.5][this.size] / this.u, side * fraction));
    }
    return Math.max(2, Math.round(width));
  },

  lensView() {
    if (this.menu || this.pan || this.pinch || this.dragPaper) return null;
    const p = this.act || (ptrs.size === 1 && ptrs.values().next().value);
    if (!p && this.glint?.lens) return this.glint.lens;
    if (!p || p.dead || p.gesture || !this.onPaper(p) || !(p.ink || p.pour || p.waiting)) return null;
    const old = this.loupe?.pointer === p ? this.loupe : null;
    const P = this.P, px = p.x, py = p.y;
    // The example in a copying lesson and the tool buttons stay usable.
    const clear = (x,y,pad) => !this.btns.some(b => Math.hypot(b.x-x,b.y-y) < b.r+pad);
    if (old && old.px === px && old.py === py && old.ink === p.ink && old.paper === P &&
        clear(old.x,old.y,old.r+10)) return old;

    // Slide along the upper edge before changing sides. Favour the previous
    // position to keep a small wobble from flipping the lens left and right.
    const radius = Math.min(W < 600 ? 68 : 78, P.w*.22, P.h*.23);
    // Tall phones often have spare paper above the drawing. Use that strip
    // for the loupe so the whole animal stays visible, including its face.
    const artY = this.oy + (this.personal() ? 0 : PICS[this.id]._top || 0)*this.u;
    const room = (artY-P.y)/2-10;
    const dock = this.zoom === 1 && py >= artY && room >= radius*.86;
    for (let r = dock ? Math.min(radius,room) : radius; r >= 17; r *= .8) {
      const pad = r+10, left = P.x+pad, right = P.x+P.w-pad, top = P.y+pad, bottom = P.y+P.h-pad;
      const gap = Math.min(46, r*.8), d = r+gap;
      const desiredY = dock ? Math.min(py-d,artY-pad) : py-d, y0 = Math.max(top,desiredY);
      const dx = Math.sqrt(Math.max(0, d*d - (y0-py)**2));
      let best = Infinity, anchor;
      const tryAt = (a,b) => {
        const x = clamp(a,left,right), y = clamp(b,top,bottom);
        const travel = old ? Math.hypot(x-old.x,y-old.y) : Infinity;
        if (Math.hypot(x-px,y-py) < r + gap*(travel < gap ? .55 : .85)) return;
        const cost = Math.hypot(x-px, y-desiredY) + (old ? .92*travel : 0);
        if (cost < best && clear(x,y,pad)) { best = cost; anchor = {x,y}; }
      };
      const side = px < P.x+P.w/2 ? 1 : -1;
      tryAt(px+side*dx,y0);
      if (dx) tryAt(px-side*dx,y0);
      if (!anchor && dock) { tryAt(left,y0); tryAt(right,y0); }
      if (!anchor || dx) {
        if (old) tryAt(old.x,old.y);
        // On a narrow phone, there may be no room either side. Move in
        // an arc beneath the finger instead of switching from left to right.
        for (let i = 0; i < 24; i++) {
          const a = i*Math.PI/12, vx = d*Math.sin(a), vy = -d*Math.cos(a);
          tryAt(px+vx,py+vy);
          tryAt(px+vx*1.5,py+vy*1.5);
        }
      }
      if (!anchor) {
        for (const x of [left,right]) for (const y of [top,(top+bottom)/2,bottom]) tryAt(x,y);
        for (const y of [top,bottom]) tryAt((left+right)/2,y);
      }
      if (!anchor) continue;
      const {x,y} = anchor, width = (p.ink?.w || 0)*this.u;
      // Magnify hairlines more. Leave enough context around the wide brush.
      const target = p.detailSpan ? clamp(1.5*r/(p.detailSpan*this.u), 4, 6) : p.ink?.fine ? 4.6 : 4;
      const zoom = Math.max(1.35, Math.min(target / Math.sqrt(this.zoom),
        width ? r*1.12/width : 4));
      return { x,y,r,px,py,zoom,pointer:p,ink:p.ink,paper:P,rect:[x-pad,y-pad,x+pad,y+pad] };
    }
    return null;
  },

  // A stationary loupe can still see the ink or an eye beneath it change.
  lensDamage(add, dirty) {
    const old = this.loupe, next = this.loupe = this.lensView();
    this.refreshLens = old !== next || !!next?.confirm;
    if (!old) return;
    const [l,t,r,b] = old.rect, h = old.r / old.zoom + 12;
    if (this.refreshLens || dirty.some(q =>
      (q[0]<r && q[1]<b && q[2]>l && q[3]>t) ||
      (q[0]<old.px+h && q[1]<old.py+h && q[2]>old.px-h && q[3]>old.py-h))) {
      add(l,t,r,b); this.refreshLens = true;
    }
  },

  lens(c, quick = false) {
    if (quick && !this.refreshLens) return;
    if (!quick) this.loupe = this.lensView();
    if (!this.loupe) return;
    const {x,y,r,px,py,zoom,ink} = this.loupe, dark = this.mode === 'dark';
    const accent = this.rub ? '#7865b1' : ink?.b !== undefined ? GLOW[ink.b] : this.seen();
    c.save();
    if (this.loupe.confirm) c.globalAlpha *= clamp((this.glint.start+.58-T)/.14,0,1);
    disc(c, x, y+3, r+6, 'rgba(44,25,86,.22)');
    disc(c, x, y, r+6, '#fff');
    disc(c, x, y, r+3, '#7152d5');
    disc(c, x, y, r, dark ? NIGHT : PAPER); c.clip();

    // Reuse the original layers and their ordering. Crop before scaling to
    // avoid a second full-page raster, glare from the cursor or feedback.
    const path = ink?._path;
    const [a,b] = path?.length ? [path[path.length-2],path[path.length-1]] : this.U({x:px,y:py});
    const scale = this.u*zoom, half = r/scale + 2;
    c.save(); c.translate(x,y); c.scale(scale,scale); c.translate(-a,-b);
    if (this.personal()) {
      c.fillStyle = dark ? '#211740' : '#efe8fb'; c.fillRect(a-half,b-half,half*2,half*2);
      c.fillStyle = dark ? NIGHT : PAPER; c.fillRect(0,0,1000,1000);
    }
    this.sheet(c,this.mode,dark,[a-half,b-half,a+half,b+half],true);
    const pic = PICS[this.id];
    if (pic.eyes?.some(e=>Math.hypot(e.x-a,e.y-b)<2*(half+e.r))) this.face(c,pic,dark);
    c.restore();

    // Mark the footprint of a larger nib. The fine crosshair stays open
    // over the actual line so a child can follow it through a tight turn.
    const tip = (ink?.w || 0)*scale*.5;
    if (tip>14 && tip<r-2 && ink.b===undefined) {
      disc(c,x,y,tip);
      c.lineWidth=2.5; c.strokeStyle='#ffffffcb'; c.stroke();
      c.lineWidth=1; c.strokeStyle='#4536679a'; c.stroke();
    }
    if (this.loupe.confirm) { c.restore(); return; }
    c.lineCap='round'; c.beginPath();
    for (const i of [-1,1]) {
      c.moveTo(x+5*i,y); c.lineTo(x+10*i,y);
      c.moveTo(x,y+5*i); c.lineTo(x,y+10*i);
    }
    c.strokeStyle=dark?'#241a4d':'#fff'; c.lineWidth=4; c.stroke();
    c.strokeStyle=accent; c.lineWidth=2; c.stroke();
    c.restore();
  },
};
