/* The lesson changes what is visible. Coverage and saved pen positions stay independent of hints. */
const ownLesson = ops => {
  for (let i = ops.length - 1; i >= 0; i--) {
    const o = ops[i];
    if (o.k) return o.k === 4 ? o.learn || 3 : 0;
    if (o.p && !o.e && !o.g && o.r === undefined) return o.learn || 0;
  }
  return 0;
};
const lessonTools = {
  personal() { return this.lesson === 3 || this.lesson === 4; },
  drawingPaper(c, dark, x, y, w, h) {
    if (!this.personal()) { c.fillStyle = dark ? NIGHT : PAPER; c.fillRect(x,y,w,h); return; }
    c.fillStyle = dark ? '#211740' : '#efe8fb'; c.fillRect(x,y,w,h);
    const side = this.u * 1000;
    c.fillStyle = dark ? NIGHT : PAPER; c.fillRect(this.ox,this.oy,side,side);
  },
  inSquare(p) {
    return p.x>=this.ox && p.y>=this.oy && p.x<=this.ox+1000*this.u && p.y<=this.oy+1000*this.u;
  },
  study(which) {
    this.menu = false; this.qkey = ''; this.touched = T;
    if (which === 5) { this.colour(); return; }
    // Only a blank, ready-made page can switch back through this picker.
    if (this.stage === 2) {
      if (this.sh.ops.length !== 1 || this.sh.ops[0].k !== 2) return;
      this.undo(); this.next2 = [];
    }
    this.lesson = which; this.exampleSide = false; this.shown = -9; this.pend = 0; this.h0 = this.showed = 0;
    this.peek = which === 4 ? T + 4 : 0;
    this.wayKey = ''; this.dragPaper = false;
    this.zoomAt(1, this.P.x+this.P.w/2, this.P.y+this.P.h/2);
    Snd.pop(which+3);
  },
  // The same paths drive the small examples in the menu and the guides on paper.
  pattern(c, points, style, px, accent, on) {
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = accent;
    c.lineWidth = px * (on ? 4 : 2.4);
    if (style === 2) {
      let run = 0;
      for (let j = 0; j < points.length; j++) {
        const p = points[j], old = points[j-1];
        if (j) run += Math.hypot(p[0]-old[0], p[1]-old[1]);
        if (j && run < 19*px && j !== points.length-1) continue;
        disc(c, p[0], p[1], (on ? 3.7 : 2.1)*px, accent); run = 0;
      }
    } else {
      if (style === 1) c.setLineDash([8*px, 8*px]);
      c.beginPath(); for (const [x,y] of points) c.lineTo(x,y); c.stroke();
      if (style === 1) c.setLineDash([]);
    }
  },
  guideChoices(c) {
    const lessonNames = tr(
      ['Обведи', 'За рисками', 'За точками', 'Змалюй', 'Пригадай', 'Розфарбуй'],
      ['Trace', 'Dashes', 'Join the dots', 'Copy', 'Memory', 'Colour in']
    );
    const wide = H < 390 && W > 490, cols = wide ? 3 : W < 530 ? 2 : 3;
    const rows = 6/cols, gap = 9, top = wide ? 41 : 57;
    const w = Math.min(600, W-22), cell = (w-28-gap*(cols-1))/cols;
    const h = Math.min(H-18, top + rows * (Math.min(cell*.85,154)+gap) + 8);
    const high = (h-top-8)/rows - gap, x = (W-w)/2, y = (H-h)/2;
    c.save(); c.fillStyle = 'rgba(40,23,72,.68)'; c.fillRect(0,0,W,H);
    rbox(c,x,y,w,h,23); c.fillStyle = '#fffdf8'; c.fill();
    word(c,tr('Як малюємо?','How shall we draw?'),W/2,y+top/2,wide ? 20 : 25,'#482681','center',w-106);
    const close = { x:x+w-27, y:y+top/2, r:21, id:'x', q:1, tap:()=>{ this.menu=false; this.qkey=''; } };
    roundBtn(c,close.x,close.y,35,'x',false); this.btns=[close];
    for (let i=0; i<6; i++) {
      const a = x+14+(i%cols)*(cell+gap), b = y+top+Math.floor(i/cols)*(high+gap);
      const X = a+cell/2, Y = b+(high-22)/2, on = i===(this.stage === 2 ? 5 : this.lesson);
      const size = Math.max(16,Math.min(high-39,cell*.67));
      rbox(c,a,b,cell,high,17); c.fillStyle = on?'#e9ddff':i===5?'#ffebf4':'#f1edfa'; c.fill();
      if (on) { c.lineWidth = 3; c.strokeStyle = '#7951db'; c.stroke(); }
      if (i<3) {
        const pts = [];
        for (let k=0;k<=90;k++) {
          const t=2*Math.PI*k/90;
          pts.push([X+size*.46*Math.sin(t)**3,Y+size*.025-size*.027*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))]);
        }
        this.pattern(c,pts,i,Math.min(1.18,size/82),'#7153ce',true);
        thing(c,'pen',X+size*.29,Y+size*.16,size*.47);
      } else if (i===3) {
        const u = Math.min(cell*.42,size*.75);
        thing(c,'flower',X-u*.48,Y,u*.92);
        rbox(c,X+2,Y-u*.5,u*.93,u,7); c.fillStyle='#fff'; c.fill();
        c.strokeStyle='#b2a1e0'; c.lineWidth=2; c.stroke();
        thing(c,'flower',X+u*.48,Y,u*.79,0,.53); thing(c,'pen',X+u*.79,Y+u*.29,u*.53);
      } else if (i===4) {
        thing(c,'peek',X-size*.1,Y,size*.82);
        c.save(); c.translate(X+size*.34,Y-size*.15); c.scale(size,size);
        c.beginPath(); c.moveTo(-.09,-.09); c.bezierCurveTo(-.08,-.24,.14,-.23,.09,-.08);
        c.bezierCurveTo(.06,-.01,0,-.04,0,.056); c.strokeStyle='#ff5395'; c.lineWidth=.064;c.lineCap='round';c.stroke();
        disc(c,0,.154,.036,'#ff5395');c.restore();
      } else thing(c,'brush',X,Y,size*.88);
      word(c,lessonNames[i],X,b+high-16,Math.min(19,high*.2),'#45287b','center',cell-9);
      this.btns.push({ x:X,y:b+high/2,w:cell,h:high,r:Math.max(cell,high)*.65,q:1,id:'study'+i,tap:()=>this.study(i) });
    }
    c.restore();
  },
  showExample(c) {
    if (!this.personal() || this.stage===2) return;
    const p = this.P, big = T < this.peek;
    if (!big && this.lesson !== 3) return;
    const dark = this.mode==='dark';
    if (!this.example) {
      const im = this.example = newCanvas(560,560), t=im.getContext('2d'); t.scale(.56,.56);
      drawPic(t, PICS[this.id], 'ready'); drawEyes(t, PICS[this.id], {x:0,y:0,blink:0,glow:dark});
    }
    const margin=Math.max(p.w,p.h)-Math.min(p.w,p.h);
    const small=Math.min(165,Math.max(74,margin/2-20),p.h*.32,p.w*.38);
    const w=big ? Math.min(465,p.w*.88,p.h*.82) : small;
    const x=big ? p.x+(p.w-w)/2 : this.exampleSide ? p.x+p.w-10-w : p.x+10, y=big ? p.y+(p.h-w)/2 : p.y+10;
    c.save();
    if(big) {c.fillStyle='rgba(53,31,99,.34)';c.fillRect(p.x,p.y,p.w,p.h);}
    rbox(c,x,y,w,w,16); c.fillStyle=dark?'#241956':'#fff'; c.fill(); c.lineWidth=3;c.strokeStyle='#c7a9ff';c.stroke();
    c.drawImage(this.example,x+4,y+4,w-8,w-8);
    if(big) {
      const n=clamp((this.peek-T)/4,0,1);
      rbox(c,x+w*.1,y+w-4,w*.8,8,4);c.fillStyle='#e6ddfa';c.fill();
      if (n>0) { rbox(c,x+w*.1,y+w-4,w*.8*n,8,4);c.fillStyle='#8555e1';c.fill(); }
    } else {
      this.btns.push({id:'sample',x:x+w/2,y:y+w/2,w,h:w,r:w*.72,q:1,tap:()=>{this.exampleSide=!this.exampleSide;this.peek=T+4;this.qkey='';}});
    }
    c.restore();
  },
};
