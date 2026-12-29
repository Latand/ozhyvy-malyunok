/* Сад друзів • flip through little portrait stamps, tap one to invite its owner. */
const FriendBook = (() => {
  let ids = [], selected, flowers, select, close, anchor = 0, pageAge = 0, job, width, height, spread;
  const cache = new Map();
  function release() {
    free(spread?.cv); spread = null;
    if (job) { job.sh.free(); Box.release(job.id); job = null; }
    for (const {cv} of cache.values()) free(cv);
    cache.clear();
  }
  function open(list, current, grown, onSelect, onClose) {
    release();
    ids = list.slice(); selected = current; flowers = grown; select = onSelect; close = onClose;
    anchor = Math.max(0, ids.indexOf(selected)); pageAge = 0;
  }

  const fill = (c, f) => { c.fillStyle = f; c.fill(); };
  const line = (c, f, w) => { c.lineWidth = w; c.strokeStyle = f; c.stroke(); };
  const box = (c, x, y, w, h, r, f) => { rbox(c, x, y, w, h, r); fill(c, f); };
  const wash = (c, x, y, dx, dy, ...cols) => {
    const g = c.createLinearGradient(x, y, x + dx, y + dy);
    cols.forEach((f, i) => g.addColorStop(i / (cols.length - 1), f)); return g;
  };
  function heart(c, x, y, r) {
    c.save(); c.translate(x, y); c.rotate(-.15); heartPath(c, r);
    line(c, '#fff', r * .32); fill(c, wash(c, 0, -r, 0, 2*r, '#ff8fa7', '#fb336e'));
    disc(c, -.52*r, -.56*r, .135*r, '#fff8ee'); c.restore();
  }
  function icon(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s/100, s/100); c.lineJoin = c.lineCap = 'round';
    disc(c, 0, 4, 50, '#33204847'); disc(c, 0, 0, 50, '#fff');
    disc(c, 0, 0, 44, wash(c, 0, -40, 0, 80, '#f8eaff', '#e5d9ff'));
    c.rotate(-.14);
    box(c, -34, -19, 68, 45, 6, '#6140a7');
    for (const sign of [-1, 1]) {
      c.save(); c.scale(sign, 1); c.beginPath(); c.moveTo(0, -16);
      c.quadraticCurveTo(11, -26, 29, -22); c.lineTo(29, 17);
      c.quadraticCurveTo(16, 14, 0, 22); c.closePath(); line(c, '#8058c9', 5);
      fill(c, wash(c, 0, 0, 26, 0, '#f6d4a5', '#fffae8', '#fff'));
      c.beginPath(); c.moveTo(8, 11); c.lineTo(23, 8); line(c, '#d7a567', 2.5); c.restore();
    }
    heart(c, 0, -4, 15); c.restore();
  }

  // A five-petal pressed flower. The white contour keeps it legible on night pictures.
  function daisy(c, x, y, r) {
    c.save(); c.translate(x, y); c.scale(r, r); c.rotate(.23);
    for (const [size, colour] of [[.59, '#fff'], [.45, '#fa5b85'], [.38, '#ff82a2']]) {
      for (let i=0; i<5; i++) { disc(c, 0, -.56, size, colour); c.rotate(Math.PI * .4); }
    }
    disc(c, 0, 0, .42, '#e34a73'); disc(c, 0, -.04, .36, '#ffc83a');
    disc(c, -.08, -.15, .16, '#fff495'); c.restore();
  }
  function sprig(c, x, y, s) {
    c.save(); c.translate(x,y); c.scale(s, s); c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(21, 7, 45, -4); line(c, '#67b289', 2.7);
    for (const [dx,dy,a,f] of [[17,-4,.88,'#69bf92'],[27,7,.46,'#a0cf74'],[39,-7,-.92,'#56b296']]) {
      c.beginPath(); c.ellipse(dx, dy, 9, 4.4, a, 0, 7); fill(c,f);
    }
    daisy(c, 0, 0, 12); c.restore();
  }

  // Notches cut into the four sides of the paper, baked into the thumbnail only once.
  function stampEdge(c) {
    c.beginPath(); c.moveTo(-46,-53);
    for (let side=0; side<4; side++) {
      const a = side * Math.PI/2, dx = Math.cos(a), dy = Math.sin(a);
      for (let i=-40; i<=40; i+=10) c.arc(i*dx+53*dy, i*dy-53*dx, 2.3, a+Math.PI, a, true);
      c.lineTo(46*dx+53*dy, 46*dy-53*dx);
      c.quadraticCurveTo(53*(dx+dy), 53*(dy-dx), 53*dx+46*dy, 53*dy-46*dx);
    }
    c.closePath();
  }
  function stamp(id, index, px, im, hasWork) {
    const cv = newCanvas(px, px), c = cv.getContext('2d');
    const active = id === selected, dark = themeOf(id) === 'dark';
    const tint = ['#fce1bb','#d6f2e7','#e5dfff','#ffdae3','#d6effe'][index%5];
    const rim = active ? '#9c65ea' : '#d7bea3';
    c.translate(px/2, px/2); c.scale(px/132, px/132); c.lineJoin = 'round';
    c.save(); c.translate(1, 3); stampEdge(c); fill(c, '#5e344026'); c.restore();
    stampEdge(c); line(c, rim, active ? 6.4 : 1.6); fill(c, '#fffef9');
    const caption = px / DPR > 120;
    const top = -47, h = caption ? 80 : 94;
    box(c, -47, top, 94, h, 5, dark ? NIGHT : wash(c, 0, top, 0, h, tint, hasWork ? '#fff' : '#fff8e8'));
    c.save(); c.clip(); c.drawImage(im, -h/2, top, h, h); c.restore();
    if (active) heart(c, -44, -43, 12);
    if (flowers.has(id)) daisy(c, 43, -43, 15);
    return {cv, caption};
  }

  // Only the visible spread lives here. Fill one slot per frame. A long drawing
  // without cached layers gets its own small, interruptible replay, never a new
  // full-size entry in the editor's cache.
  function sample(id, px) {
    const im = newCanvas(px, px), c = im.getContext('2d'), k = px/1040;
    c.setTransform(k, 0, 0, k, 20*k, 20*k);
    drawPic(c, PICS[id], 'ready'); drawEyes(c, PICS[id], {glow: themeOf(id) === 'dark'});
    return im;
  }
  function loadOne(from, end, size) {
    const px = Math.min(512, Math.ceil(size * 1.25 * DPR)), n = Math.ceil(px * .8);
    let i = from;
    while (i < end && cache.has(ids[i])) i++;
    if (i >= end) return;
    const id = ids[i], d = drawnOf(id);
    if (job && (job.id !== id || job.ops !== d?.o)) { job.sh.free(); job = null; }
    let im;
    if (d) {
      const v = !job && Views.of(id, d.o);
      if (!job && !v && !Views.cheap(d.o)) {
        const sh = new Sheet(id, n / 1040, undefined, d.pt);
        job = {id, sh, ops:d.o}; sh.load(d.o); return;
      }
      if (job) {
        const sh = job.sh;
        if (!sh.work(5, 20)) return;
        sh.flush();
        im = sheetPic(id, n, false, false, {
          ink: sh.ink, pc: sh.pc, k: sh.k, box: sh.box,
          live: sh.pc && liveOf(sh.fx), coverage: Views.coverage(sh)
        });
        sh.free(); job = null;
      } else im = sheetPic(id, n, false, false, v);
    } else im = sample(id, n);
    cache.set(id, stamp(id, i, px, im, !!d)); free(im); Box.release(id);
  }

  function layout() {
    const u = clamp(Math.min(W, H)/485, .72, 1.26);
    const leaves = W >= 550 && W > H * .96 && ids.length > 1 ? 2 : 1;
    const pw = Math.min((W - 54*u)/leaves, 590, H * (leaves === 2 ? 1.09 : 1.18));
    const gridW = pw - 44*u, room = Math.min(H - 180*u, 755);
    const maxCols = leaves === 2 ? (gridW > room * 1.12 ? 3 : 2) : (gridW > 395 ? 3 : 2);
    const friends = Math.max(1, Math.ceil(ids.length/leaves));
    const cols = friends === 4 ? 2 : Math.min(friends, maxCols);
    const maxRows = clamp(Math.round(room / (gridW/cols)), 2, leaves === 2 ? 3 : 4);
    const rows = Math.min(maxRows, Math.ceil(friends/cols));
    const cell = Math.min(gridW/cols, room/rows, 217);
    const h = Math.min(room, cell*rows*1.16) + 112*u, w = leaves*Math.min(pw, cell*cols*1.25 + 44*u);
    return {u, w, h, y:(H-h)/2, leaves, rows, cols, cell, dx:(w/leaves-44*u)/cols, dy:(h-112*u)/rows};
  }
  function paper(c, L, title) {
    const {u,w,h,y,leaves} = L, x = (W-w)/2;
    box(c, x-14*u, y-8*u, w+28*u, h+33*u, 28*u, '#210f423f');
    box(c, x-13*u, y-12*u, w+26*u, h+31*u, 27*u, '#55378a');
    box(c, x-13*u, y-13*u, w+26*u, h+27*u, 27*u, wash(c, x, y, 0, h, '#b994ff','#7251c6'));
    c.save(); c.setLineDash([4*u, 5*u]);
    rbox(c, x-8*u, y-8*u, w+16*u, h+17*u, 22*u); line(c, '#e5d8ff', 1.5*u); c.restore();
    for (const offset of [6,3,0]) {
      box(c, x, y + offset*u, w, h, 18*u, wash(c, 0, y, 0, h, '#fff8d9', '#fffbee', '#ffedca'));
      line(c, offset ? '#daa87a' : '#f3d2a1', 1.3*u);
    }
    // The fold casts soft shadows on the two facing pages.
    if (leaves === 2) {
      const m = 32*u;
      c.fillStyle = wash(c, W/2-m,y,2*m,0,'#b5763400','#b5763414','#9d531d50','#b5763414','#b5763400');
      c.fillRect(W/2-m,y,2*m,h);
      c.fillStyle = '#c5996e'; c.fillRect(W/2-u, y, 1.5*u, h);
      for (const f of [.25,.5,.75]) {
        const b = y+h*f;
        for (const a of [-1,1]) disc(c, W/2+a*8*u, b, 3.3*u, '#aa8059');
        c.beginPath(); c.moveTo(W/2-8*u,b); c.quadraticCurveTo(W/2,b-6*u,W/2+8*u,b);
        line(c, '#ae6c36', 4*u); line(c, '#ffda78', 2.8*u);
      }
    }
    // Sewn satin bookmark across the top edge.
    const m = Math.min(122*u, (w-74*u)/2);
    c.save(); c.translate(W/2,y+18*u); c.scale(u,u);
    const a = m/u;
    for (const sign of [-1,1]) {
      c.save(); c.scale(sign,1); c.beginPath(); c.moveTo(a-6,-12);
      c.lineTo(a+25,-10); c.lineTo(a+15,9); c.lineTo(a+27,30); c.lineTo(a-10,26);
      c.closePath(); fill(c,'#ca477a'); c.restore();
    }
    box(c,-a,-27,2*a,55,12,'#aa3b68'); box(c,-a,-30,2*a,54,12,wash(c,0,-30,0,54,'#ff89a0','#f2578d'));
    c.save(); c.setLineDash([3,4]); rbox(c,-a+4,-26,2*a-8,46,9); line(c,'#ffc7cf',1.45); c.restore();
    word(c, title, 0, -2, 30, '#fff', 'center', 2*a-24);
    c.restore();
    if (w > 522*u) {
      sprig(c, W/2+m+47*u, y+27*u, u);
      sprig(c, W/2-m-47*u, y+27*u, -u);
    }
  }
  function nav(c, L, btns, page, count, per) {
    const {u,w,h,y} = L, bx = W/2+w/2-8*u, by = y+9*u;
    const pressedAt = (x,y) => pressed === x+','+y;
    roundBtn(c,bx,by,50*u,'x',pressedAt(bx,by));
    btns.push({id:'book:close',x:bx,y:by,r:Math.max(23,30*u),tap:close});
    const cy = y+h-25*u;
    if (count === 1) {
      for (const sign of [-1,1]) sprig(c,W/2+sign*22*u,cy,sign*u);
      return;
    }
    const span = Math.min(w*.5 - 33*u, 193*u);
    for (const dir of [-1,1]) {
      const x = W/2+dir*span, p = page+dir, ok = p >= 0 && p < count;
      const b = u*(ok && pressedAt(x,cy) ? .9 : 1);
      c.save(); c.translate(x,cy); c.scale(dir*b,b);
      if (!ok) c.globalAlpha = .34;
      disc(c,0,3,24,'#72407056'); disc(c,0,0,24,'#fff');
      disc(c,0,0,20.5,wash(c,0,-18,0,36,'#ae82ff','#7955d5'));
      c.beginPath(); c.moveTo(-5,-9); c.lineTo(5,0); c.lineTo(-5,9); line(c,'#fff',5);
      c.restore();
      if (ok) btns.push({id:dir<0?'book:prev':'book:next',x,y:cy,r:Math.max(24,30*u),tap:()=>{
        release(); anchor = p*per; pageAge = 0; Snd.pop(dir>0 ? 6 : 3);
      }});
    }
    const step = Math.min(20*u,(span-42*u)*2/Math.max(1,count-1));
    const n = Math.max(count-1,1);
    if (step > 9*u) {
      box(c,W/2-n*step/2-13*u,cy-12*u,n*step+26*u,24*u,12*u,'#fff9eb');
      for (let i=0; i<count; i++) {
        const cx = W/2 + (i-n/2)*step;
        if (i===page) heart(c,cx,cy,Math.min(8*u,step*.52));
        else disc(c,cx,cy,Math.min(4*u,step*.28),'#d5b799');
      }
    } else {
      box(c,W/2-47*u,cy-16*u,94*u,32*u,16*u,'#fff9eb');
      c.fillStyle = '#68469a'; c.font = 'bold '+19*u+'px sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((page+1)+' / '+count,W/2,cy);
    }
  }
  function paintSpread(c, L, title) {
    const {u,w,y,leaves,cols,rows,cell,dx,dy} = L;
    const each = rows*cols, per = each*leaves;
    const count = Math.max(1, Math.ceil(ids.length/per)), page = Math.floor(anchor/per);
    const from = page*per, end = Math.min(ids.length, from+per);
    const size = cell*.89, btns = [];
    c.save(); c.lineJoin = c.lineCap = 'round';
    paper(c, L, title); nav(c, L, btns, page, count, per);
    loadOne(from, end, size);
    const n = Math.ceil((end-from)/leaves);
    for (let i=from; i<end; i++) {
      const id = ids[i], index = i-from, leaf = Math.floor(index/n);
      const slots = Math.min(n,end-from-leaf*n), j = index%n;
      const row = Math.floor(j/cols), rowN = Math.min(cols, slots-row*cols);
      const x = W/2 + (leaf-(leaves-1)/2)*(w/leaves) + (j%cols-(rowN-1)/2)*dx;
      const cy = y+56*u + (row+.5+.5*(rows-Math.ceil(slots/cols)))*dy;
      const portrait = cache.get(id);
      if (!portrait) {
        const r = size*.042;
        for (let k=-1;k<=1;k++) disc(c,x+k*r*3,cy-r*Math.sin(T*6-k),r,['#f4a292','#efba4e','#83bec2'][1+k]);
        continue;
      }
      const k = pressed === x+','+cy ? .9 : 1;
      const bounce = back((pageAge-index*.009)/.21);
      const s = size*1.25*k*(.78+.22*bounce);
      c.save(); c.translate(x,cy); c.rotate((rand(i+337)-.5)*.105);
      c.drawImage(portrait.cv,-s/2,-s/2,s,s);
      // Keep names off the cached portraits so switching languages never replays a drawing.
      if (portrait.caption) {
        c.scale(s/132,s/132);
        word(c, pictureName(id), 0, 41, 11.8, '#644366', 'center', 90);
      }
      c.restore();
      btns.push({id:'book:'+id,x,y:cy,w:size*1.09,h:size*1.09,r:size*.54,tap:()=>select(id)});
    }
    c.restore(); return btns;
  }

  function draw(c, dt) {
    const title = tr('Мої друзі', 'My Friends');
    if (width !== W || height !== H) { release(); width=W; height=H; }
    if (spread && (spread.dpr !== DPR || spread.title !== title)) { free(spread.cv); spread = null; }
    pageAge += dt;
    c.save(); c.fillStyle = 'rgba(37,21,67,.52)'; c.fillRect(0,0,W,H); c.restore();

    // Once all stamps settle, reuse just the book, leaving the garden alive
    // behind it. Large tablets skip this extra canvas to limit memory use.
    if (!spread && !pressed && !job && pageAge > .4) {
      const L = layout(), per = L.cols*L.rows*L.leaves;
      const w = Math.ceil((L.w+34*L.u)*DPR), h = Math.ceil((L.h+44*L.u)*DPR);
      const ready = cache.size === Math.min(per, ids.length - Math.floor(anchor/per)*per);
      if (ready && w*h <= 3200000) {
        const x = Math.round((W*DPR-w)/2), y = Math.round((L.y-16*L.u)*DPR);
        const cv = newCanvas(w,h), ink = cv.getContext('2d');
        ink.setTransform(DPR,0,0,DPR,-x,-y);
        spread = {cv, x, y, dpr:DPR, title, btns:paintSpread(ink,L,title)};
      }
    }
    if (!spread || pressed) return paintSpread(c,layout(),title);
    lay1(c,spread.cv,spread.x,spread.y); return spread.btns.slice();
  }
  return {open, draw, icon, free:release};
})();
