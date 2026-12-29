/* A cooperative rally. The four players take turns. A tap sends the ball over
   the net and collects one colour of the rainbow. The receiver waits as long
   as needed, but the next shot can also be requested while the ball descends. */
const VolleyPlay = {
  colours: ['#fa4256','#ff8622','#ffcc13','#68c94a','#00c8ca','#3570eb','#a14ce8'],
  order: ['left','right','runnerL','runnerR','left','runnerR','runnerL','right'],
  // Tips of the four horns, in the original 1500 by 1000 painting.
  tips: {left:[775,93],right:[924,131],runnerL:[588,495],runnerR:[1092,585]},
  enter() {
    if(this.order[0]!=='left') this.order.reverse();
    this.n = 0; this.hit = this.win = this.arrived = -10;
    this.since = this.last = T; this.flight = this.queued = this.got = false;
    this.parts = {};
    this.cuts();
    this.resize();
  },
  leave() {
    free(this.beach, ...Object.values(this.parts).map(a => a.cv));
    this.beach = null;
    this.parts = {};
  },
  /* Read her work once. Separating it by visible silhouettes retains brush
     textures, even when a single stroke touches more than one player. Store
     tight crops instead of seven full sheets. No replay while playing. */
  cuts() {
    const id = this.id, pic = PICS[id], src = mineOf(id);
    const k = clamp(Math.min(W / 930, H / 620) * DPR, .55, 1.4);
    const own = src && sprite(id, k, src, null, 0);
    const coloured = own && src.o.some(o => o.f !== undefined || o.r !== undefined);
    const layers = ['ball','net','left','right','runnerL','runnerR','back'];
    const sub = p => /^vb-shadow-(thread|cross)/.test(p.tag) ? (coloured ? null : 'net') : (p.layer || 'back');
    const vis = own && own.cv.getContext('2d');
    const offset = 1000 + 2 * PAD;
    // Paint under a player with the beach and sky colours from her picture.
    const paint = (x, y) => {
      const a = pixel(own.cv, Math.round((PAD + 35 + x * .62) * k), Math.round((PAD + 190 + y * .62) * k));
      return a[3] > 230 ? hex(Array.from(a.slice(0,3))) : null;
    };
    const field = coloured && [paint(370,31),paint(76,413),paint(714,416),paint(1290,395),
      paint(282,578),paint(850,945),paint(1345,637)];
    for (const layer of layers) {
      const ground = layer === 'back';
      const ps = pic.parts.filter(p => sub(p) === layer && p.d);
      if (!ps.length) continue;
      let [x, y, X, Y] = ground ? [35,190,965,810] : bounds(ps.flatMap(p => p.d));
      if (!ground) { x -= 13; y -= 13; X += 13; Y += 13; }
      const w = X - x, h = Y - y, cv = newCanvas(Math.ceil(w*k),Math.ceil(h*k));
      const c = cv.getContext('2d');
      c.setTransform(cv.width/w,0,0,cv.height/h,-x*cv.width/w,-y*cv.height/h);
      if (ground && field) {
        this.underpaint(c,field);
        // Keep brushwork and faraway players. Let the fresh paint show
        // through along the old borders formed by tails and hooves.
        c.translate(35,190); c.scale(.62,.62);
        c.beginPath();
        c.rect(0,0,1500,300);
        c.rect(0,295,254,50); c.rect(0,340,225,293); c.rect(218,531,37,66);
        c.rect(1250,300,250,320); c.rect(1226,522,32,73);
        c.moveTo(225,441); c.lineTo(261,433); c.lineTo(241,456); c.lineTo(254,459);
        c.lineTo(254,470); c.lineTo(225,486); c.closePath();
        c.moveTo(1250,400); c.lineTo(1250,541); c.lineTo(1242,537); c.lineTo(1245,483);
        c.lineTo(1210,461); c.lineTo(1210,449); c.lineTo(1226,445); c.lineTo(1192,413); c.closePath();
        c.rect(558,347,301,152); c.rect(405,581,619,170);
        c.rect(0,738,1500,262); c.clip();
        c.drawImage(own.cv, -(PAD+35)/.62, -(PAD+190)/.62, offset/.62, offset/.62);
      }
      else drawPic(c, pic, 'ready', {only: p => sub(p) === layer});
      if (own && !(ground && field)) {
        c.globalCompositeOperation = 'source-atop';
        c.drawImage(own.cv, -PAD, -PAD, offset, offset);
        if (!ground) {
          vis.save();
          vis.setTransform(k,0,0,k,k*PAD,k*PAD);
          vis.globalCompositeOperation = 'destination-out';
          vis.lineCap = vis.lineJoin = 'round';
          vis.fillStyle = vis.strokeStyle = '#000';
          for (const p of ps) {
            if (p.on) continue;
            trail(vis, p.d);
            if (!isLine(p)) vis.fill();
            vis.lineWidth = Math.max(14, (p.w || 9) + 5);
            vis.stroke();
          }
          vis.restore();
        }
      }
      this.parts[layer] = {cv,x:(x-35)/.62,y:(y-190)/.62,w:w/.62,h:h/.62};
    }
    if (own) free(own.cv);
  },
  // Continue the sky, sea and beach behind the lifted players. The large
  // coloured regions on the two sides can be different, even within one band.
  underpaint(c, [sky,seaL,sea,seaR,sandL,sand,sandR]) {
    c.save(); c.translate(35,190); c.scale(.62,.62);
    c.fillStyle = sky || '#fff'; c.fillRect(0,0,1500,1000);
    c.fillStyle = sea || '#fff'; c.fillRect(0,338,1500,172);
    c.fillStyle = sand || '#fff'; c.fillRect(0,509,1500,500);
    function patch(f,x1,y1,x2,y2,edge) {
      c.fillStyle = f || '#fff'; c.beginPath(); c.moveTo(edge,y1); c.lineTo(x1,y1);
      c.lineTo(x2,y2); c.lineTo(edge,y2); c.closePath(); c.fill();
    }
    patch(seaL,538,338,352,509,0); patch(seaR,1072,338,1174,509,1500);
    patch(sandL,558,509,0,754,0); patch(sandR,914,509,1500,754,1500);
    c.fillStyle = DARKLINE;
    for (const y of [338,509]) c.fillRect(0,y-2.8,1500,5.6);
    c.restore();
  },
  resize() {
    const u = this.u = Math.min(W / 1500, H / 1070);
    const cw = this.cw = Math.min(W, H * 1.95);
    this.sea = H * .44 - 100 * u;
    this.r = clamp(60*u, Math.min(19,H*.055), H*.073);
    this.jumpHeight = Math.min(73*u + H*.018, H*.065);
    this.goal = this.r + Math.max(7, H*.024);
    const tall = clamp((H/W - .74)*1.15,0,1);
    this.goal += .069*H*tall;
    const low = H * (.943 - .047*tall);
    this.floor = Math.min(H,low+70*u);
    this.at = {
      left: [W/2 - cw*.102,this.sea - 124*u - .124*H*tall,.76 + .18*tall],
      right: [W/2 + cw*.141,this.sea - 106*u - .061*H*tall,.77 + .18*tall],
      runnerL: [W/2 - cw*.129,low - 391*u,.88],
      runnerR: [W/2 + cw*.192,low - 321*u,.87]
    };
    if (this.parts?.back) this.layout();
  },
  // Preserve the horizon instead of stretching the whole picture to phone height.
  layout() {
    free(this.beach);
    const k = Math.min(DPR, Math.sqrt(1200000/(W*H)));
    this.beach = newCanvas(Math.ceil(W*k),Math.ceil(H*k));
    const c = this.beach.getContext('2d'), s = this.parts.back.cv, y = this.sea, u = this.u;
    c.scale(this.beach.width/W,this.beach.height/H);
    const sy = y - 313*u, by = y + 400*u;
    const strip = (start,end,t,b) => c.drawImage(s,s.width*.006,start*.001*s.height,s.width*.988,(end-start)*.001*s.height,0,t,W,b-t+.6);
    strip(10,25,0,sy); strip(25,738,sy,by);
    // Add space between the footprints on narrow screens.
    const gap = (this.floor - by - 262*u)/4;
    let cursor=738, v=by;
    for (const end of [766,799,836,868]) {
      const dest=v+(end-cursor)*u;
      strip(cursor,end,v,dest); strip(end,end+2,dest,dest+gap+2*u);
      cursor=end+2; v=dest+gap+2*u;
    }
    strip(cursor,990,v,this.floor);
    if (this.floor < H) strip(989,994,this.floor,H);
  },
  backdrop(c) {
    const y = this.sea, u = this.u;
    c.drawImage(this.beach,0,0,W,H);
    if (this.win > 0) {
      const t = T - this.win;
      c.save(); c.lineCap = 'round'; c.lineWidth = this.cw*.013;
      c.globalAlpha = Math.min(.9,t*3);
      this.colours.forEach((col,i) => {
        const rad = (.439 - .012*i)*this.cw;
        c.beginPath(); c.ellipse(W/2,y,rad,(y-11)*(1-i*.041),0,Math.PI,Math.PI*(1+clamp(t*1.4,0,1)));
        c.strokeStyle = col; c.stroke();
      });
      c.restore();
    }
    const net = this.parts.net;
    if (net) {
      const z = (this.floor - 35*u - y) / (975-338);
      c.drawImage(net.cv, W/2 + (net.x-750)*u,y+(net.y-338)*z,net.w*u,net.h*z);
    }
  },
  player(c, role, leap) {
    const a = this.parts[role], [x,y,k] = this.at[role], [tx,ty] = this.tips[role];
    const dir = role === 'left' || role === 'runnerL' ? 1 : -1;
    const q = k * this.u, beat = T*4.8 + tx;
    const jump = this.win > 0 ? .45*Math.abs(Math.sin(beat)) : leap;
    const xx = x + dir * this.jumpHeight * .27 * jump, yy = y - this.jumpHeight*jump + 6*this.u*Math.sin(beat)*(1-jump);
    if (a) {
      c.save(); c.translate(xx,yy); c.rotate(dir*(.034*jump + .014*Math.sin(beat)));
      c.drawImage(a.cv,(a.x-tx)*q,(a.y-ty)*q,a.w*q,a.h*q); c.restore();
    }
    return [xx+dir*this.r*.68, yy-this.r*.73];
  },
  down(p) {
    this.last = T;
    if (this.win > 0) {
      if (T - this.win < 1.1) return;
      this.n = 0; this.win = -10; this.order.reverse();
    }
    if (!this.flight) this.serve();
    else if (!this.queued && T - this.hit > .32) {
      this.queued = true;
      Fx.burst(p.x,p.y,5,['#fff','#ffe170'],80);
      Snd.pop(1);
    }
  },
  move() {}, up() {}, cancel() {},
  serve() {
    this.flight = true;
    this.hit = T;
    this.queued = this.got = false;
    this.time = 1.34 - this.n*.061;
    Snd.hop(1+this.n*.058);
  },
  draw(c,dt) {
    this.backdrop(c);
    const role = this.order[this.n], next = this.order[this.n+1];
    const t = T - this.hit, a = this.flight ? clamp((t-.16)/this.time,0,1) : 0;
    const initialLift = 1 - ease((this.hit-this.arrived)/.43);
    const up = this.flight ? (initialLift+(1-initialLift)*ease(t/.16)) * (1 - ease(a/.52)) : 1-ease((T-this.arrived)/.43);
    const lift = this.flight ? ease((a-.71)/.29) : 0;
    const tip = {};
    for (const side of ['left','right','runnerL','runnerR']) tip[side] = this.player(c,side,side===role?up:side===next?lift:0);
    const [x0,y0] = tip[role];
    const r = this.r, goal = this.goal;
    let x = x0, y = y0;
    if (this.flight) {
      // Keep the apex in the same place on every screen, including tall phones.
      const from = this.at[role], to = this.at[next], d = this.jumpHeight;
      const bx = i => i[0] + Math.sign(W/2-i[0])*(d*.27 + r*.68);
      if (t >= .16) {
        x = bx(from)*(1-a)+bx(to)*a;
        y = goal+((a<.5?from:to)[1]-d-r*.73-goal)*(2*a-1)**2;
      }
      if (a>=.5 && !this.got) {
        this.got = true;
        Fx.burst(x, y, 14, [this.colours[this.n],'#fff','#ffdc59'], 150);
        Snd.star(this.n);
      }
    } else y -= (.5-.5*Math.cos((T-this.arrived)*4.5))*r*.55;
    if (next && !this.got) {
      const sx = (this.at[role][0]+this.at[next][0])/2;
      thing(c,'star',sx,goal,Math.max(28,r*1.75)*(1+Math.sin(T*4)*.07),Math.sin(T*2)*.12);
    }
    if (this.flight && a > 0 && a<1) {
      for(let i=6;i>0;i--){
        const q = Math.max(0,a-i*.018), f=this.at[role], to=this.at[next];
        const xx = x + (q-a)*(to[0]-f[0]), yy=goal+((q<.5?f:to)[1]-this.jumpHeight-r*.73-goal)*(2*q-1)**2;
        c.globalAlpha = .67-i*.075; disc(c,xx,yy,r*(.86-i*.095),this.colours[i]); c.globalAlpha=1;
      }
    }
    // The ball has a quiet white rim so that her own colours remain visible.
    const b = this.parts.ball;
    c.save(); c.translate(x,y); c.rotate((T-this.since)*.75 + a*Math.PI*2);
    disc(c,0,0,r+2,'#fff');
    if (b) c.drawImage(b.cv, (b.x-833.5)*r/47.6,(b.y-88.1)*r/47.6,b.w*r/47.6,b.h*r/47.6);
    else disc(c,0,0,r,'#008adc');
    c.restore();
    if (a===1) {
      this.flight = this.got = false; this.n++; this.arrived = T;
      if (this.n===7) { this.win=T; this.queued=false; Snd.win(); Fx.rain(W); }
      else if(this.queued) this.serve();
      else Snd.pop(this.n);
    }
    const g=clamp(Math.min(W/11,H*.072),25,40), mid=H-g*.71-7;
    rbox(c,W/2-3.73*g,mid-.66*g,7.46*g,1.32*g,.66*g);
    c.fillStyle='rgba(25,29,68,.82)'; c.fill();
    for(let i=0;i<7;i++) {
      const xx=W/2+(i-3)*g;
      if(i<this.n+Number(!!this.got)) {
        disc(c,xx,mid,g*.45,this.colours[i]); thing(c,'star',xx,mid,g*.72);
      } else disc(c,xx,mid,g*.16,'#fff8');
    }
    if (!this.flight && T - Math.max(this.last,this.arrived) > 1.55) {
      const s=clamp(W*.14,48,70);
      thing(c,'hand',x+s*.16,y+s*(.65+.13*Math.sin(T*5)),s,-.26);
    }
    this.btns=[xBtn()]; drawX(c,this.btns[0]); Fx.draw(c,dt);
  }
};
