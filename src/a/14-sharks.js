/* Dreams in the reef. Pop the six bubbles in any order, or sweep a finger
   through several. Nothing times out. Each charm flies up onto the garland. */
const SharkPlay = (() => {
  const { sin, cos, PI, min, max, hypot } = Math;
  const hues = ['#ffb325','#ff5c9a','#80eee2','#b58bff','#ff8b7c','#ffda64'];
  const tint = ['#fff992','#ffd4e7','#d9ffff','#fce2ff','#ffecd0','#fffcac'];
  const sat = x => clamp(x,0,1);
  function glow(c,x,y,r,colour) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,colour+'9f'); g.addColorStop(.5,colour+'46'); g.addColorStop(1,colour+'00');
    disc(c,x,y,r,g);
  }
  function shine(c,x,y,r) {
    c.save(); c.translate(x,y); c.scale(.77,1);
    starPath(c,r,4,.23); c.fillStyle='#fffde5'; c.fill(); c.restore();
  }
  function charm(c,i,x,y,r,rot) {
    c.save(); c.translate(x,y); c.rotate(rot);
    if (i%3===0) starPath(c,r,5,.59);
    else if (i%3===1) heartPath(c,r*.86);
    else {
      // Crescent with a small companion star, like the embroidery on a cap.
      c.beginPath(); c.moveTo(.16*r,-r);
      c.bezierCurveTo(-1.41*r,-.82*r,-1.08*r,1.34*r,.35*r,.84*r);
      c.quadraticCurveTo(.75*r,.68*r,.9*r,.23*r);
      c.bezierCurveTo(.12*r,.58*r,-.49*r,-.45*r,.16*r,-r);
    }
    c.lineJoin='round'; c.lineWidth=r*.18; c.strokeStyle='#372b6973'; c.stroke();
    c.lineWidth=r*.11; c.strokeStyle='#fffefa'; c.stroke();
    const g=c.createLinearGradient(0,-r,0,r*.75);
    g.addColorStop(0,tint[i]); g.addColorStop(.73,hues[i]); g.addColorStop(1,mix(hues[i],'#bb2d73',.26));
    c.fillStyle=g; c.fill();
    if(i%3===2) shine(c,.55*r,-.46*r,r*.34);
    else if (r>12) {
      // A sleepy smile on the floating stars and hearts.
      for (const d of [-1,1]) {
        disc(c,d*r*.23,-r*.055,r*.074,'#473156');
        disc(c,d*r*.37,r*.11,r*.09,'#ef457f82');
      }
      c.lineCap='round'; c.lineWidth=r*.065; c.strokeStyle='#473156';
      c.beginPath(); c.arc(0,r*.07,r*.115,.12*PI,.88*PI); c.stroke();
    }
    c.restore();
  }
  function bubble(c,x,y,r,i,t) {
    if (r<.5) return;
    c.save(); c.translate(x,y);
    const k=1+.025*sin(t*3+i);
    c.scale(k,1/k); glow(c,0,0,r*1.55,hues[i]);
    const g=c.createRadialGradient(-.04*r,-.06*r,r*.29,0,0,r);
    g.addColorStop(0,'#19388986'); g.addColorStop(.58,'#3287c976');
    g.addColorStop(.86,'#a1daffd0'); g.addColorStop(1,'#ffdaf5e0');
    disc(c,0,0,r,g); c.strokeStyle='#fffef3'; c.lineWidth=max(1.3,r*.04); c.stroke();
    c.lineCap='round'; c.strokeStyle='#fff'; c.lineWidth=r*.105;
    c.beginPath(); c.arc(0,0,.82*r,3.77,4.28); c.stroke();
    c.strokeStyle='#ffbada'; c.lineWidth=r*.085;
    c.beginPath(); c.arc(0,0,.88*r,.7,1.38); c.stroke();
    disc(c,-.77*r,-.26*r,.058*r,'#fff');
    charm(c,i,0,0,r*.61,.15*cos(2.6*t+i));
    shine(c,r*.68,-r*.72,r*(.18+.075*cos(t*4+i)));
    c.restore();
  }
  // A little pair of clownfish cross behind the drawing.
  function clown(c,x,y,r,turn,t) {
    c.save(); c.translate(x,y); c.scale(r*turn,r); c.rotate(.08*cos(4*t));
    c.lineJoin='round'; c.lineWidth=.06; c.strokeStyle='#813366'; c.fillStyle='#ff8641';
    const tail=1.18+.13*sin(10*t);
    c.beginPath(); c.moveTo(-.54,0); c.quadraticCurveTo(-tail,-.72,-tail,.04);
    c.quadraticCurveTo(-tail,.65,-.54,0); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0,0,.86,.52,0,0,7); c.fill(); c.stroke(); c.clip();
    c.strokeStyle='#fff0c6'; c.lineWidth=.21;
    for (const x of [-.43,.16]) { c.beginPath(); c.moveTo(x,-.56); c.quadraticCurveTo(x-.18,0,x,.56); c.stroke(); }
    disc(c,.53,-.09,.13,'#fff'); disc(c,.56,-.085,.084,'#4b2758');
    c.restore();
  }
  function ropes(c) {
    for (const [x,d] of [[77,-1],[923,1]]) {
      c.beginPath(); c.moveTo(x,103); c.lineTo(x+d*208,-550);
      c.lineCap='round'; c.strokeStyle='#8f4853'; c.lineWidth=31; c.stroke();
      c.strokeStyle='#ffd888'; c.lineWidth=21; c.stroke();
      c.setLineDash([4,21]); c.lineCap='butt'; c.strokeStyle='#d88b5e'; c.stroke(); c.setLineDash([]);
    }
  }
  return {
    enter() {
      this.family=this.id==='sh_family';
      this.sp=sprite(this.id,clamp(min(W,H)*DPR/820,.48,1.55),mineOf(this.id),null,0);
      if(self.Image && typeof SHARK_REEF==='string') {
        this.reef=new self.Image(); this.reef.src=SHARK_REEF;
      }
      this.gaze=null; this.lamp=-10; this.turn=0; this.pet=-10; this.next(); this.resize();
    },
    leave() {
      free(this.sp.cv,this.bg); this.bg=this.sp=this.reef=this.touch=this.bubbles=this.sparks=null;
    },
    next() {
      this.started=this.last=T; this.won=0; this.n=0; this.sparks=[];
      this.bubbles=Array.from({length:6},(_,i)=>({i:(i+this.turn)%6,slot:-1}));
      this.turn++;
    },
    resize() {
      free(this.bg);this.bg=null;
      this.touch=null;
      this.tall=W<H*.88;
      this.top=clamp(H*.115,49,86);
      const h=H-this.top, {sp,tall,top}=this;
      this.r=min(clamp(min(W,H)*.086,24,60),h/(tall?8.5:8),W/7.9);
      const reserve=this.r*5.6;
      this.z=min((W-(tall?W*.1:reserve))/sp.w,(h-(tall?reserve:h*.1))/sp.h);
      this.y=top+h*.51;
      this.step=min(W<450?(W-103)/6:53,top*.7);
      this.hub=max(this.step*2.86,min(W/2,W-77-this.step*2.7));
      this.positions();
    },
    positions() {
      const {top,r,z,tall,sp}=this, h=H-top;
      const side=clamp((W-sp.w*z)*.27,r*1.49,W*.24);
      const pad=clamp((h-sp.h*z)*.28,r*1.57,h*.24);
      this.bubbles.forEach((b,i)=>{
        if (b.slot>=0) return;
        const a=i%3, phase=T*1.26+2.4*i;
        b.x=(tall ? W*(.18+.32*a) : i<3 ? side : W-side)+r*.28*sin(phase*.67);
        b.y=top+(tall ? i<3 ? pad : h-pad : h*(.18+.32*a))+r*.26*cos(phase);
        // Leave space for the exit on compact landscape phones.
        if (!tall && i>=3) {
          const y0=(W<600?71:81)+1.1*r, y1=H-1.23*r;
          if(y0<top+h*.18-r*.24)return;
          b.y=max(b.y,y0+(y1-y0)*a/2+.08*r*cos(phase));
        }
      });
    },
    pop(b) {
      b.slot=this.n++; b.t=T; b.u=b.x/W; b.v=b.y/H;
      this.last=this.pet=T;
      Fx.burst(b.x,b.y,10,['#fff',hues[b.i],tint[b.i]],105);
      if (this.n===6) { this.won=T; Snd.win(); }
      else Snd.star(this.n);
    },
    down(p) {
      if (this.touch) return;
      this.touch=p; this.last=T;
      this.move(p);
      if (!p.collected) {
        this.pet=T;
        if (this.family && hypot(p.x-W/2-390*this.z,p.y-this.y+273*this.z)<max(44,100*this.z)) {
          this.lamp=T; Snd.part();
        } else Snd.pop(this.n);
        for (let j=0;j<4;j++) this.sparks.push({x:p.x,y:p.y,t:T,i:j});
        if (this.sparks.length>32) this.sparks.splice(0,4);
      }
    },
    move(p) {
      if (this.touch!==p) return;
      const x=p.px??p.x, y=p.py??p.y, dx=p.x-x, dy=p.y-y;
      for(const b of this.bubbles) {
        if (b.slot>=0) continue;
        // A fast swipe can pass through a charm between two touch samples.
        const u=sat(((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy||1));
        if (hypot(b.x-x-dx*u,b.y-y-dy*u)<this.r*1.32) { this.pop(b); p.collected=true; }
      }
      this.gaze={x:clamp((p.x-W/2)/(this.z*this.sp.w*.45),-1,1),y:clamp((p.y-this.y)/(this.z*this.sp.h*.45),-1,1),t:T};
      p.px=p.x; p.py=p.y;
    },
    cancel(p) { if(p===this.touch)this.touch=null; },
    up(p) { this.move(p); this.cancel(p); },
    // In portrait orientation a centred cover crop would cut away both
    // coral gardens. Blend the whole reef floor into the deeper water once.
    floor(im) {
      const k=min(DPR,Math.sqrt(1200000/(W*H)));
      const cv=this.bg=newCanvas(Math.ceil(W*k),Math.ceil(H*k));
      const c=cv.getContext('2d'), width=W*1.1, h=width*im.height/im.width;
      c.scale(cv.width/W,cv.height/H);
      c.drawImage(im,(W-width)/2,H-h,width,h);
      const g=c.createLinearGradient(0,H-.8*h,0,H-.4*h);
      g.addColorStop(0,'#0000'); g.addColorStop(1,'#000');
      c.globalCompositeOperation='destination-in'; c.fillStyle=g; c.fillRect(0,0,W,H);
      c.globalCompositeOperation='destination-over';
      const w=H*1.24*im.width/im.height;
      c.drawImage(im,(W-w)/2,0,w,H*1.24);
      return cv;
    },
    sea(c) {
      const im=this.reef;
      if(im && im.complete && im.width) {
        if(W/H<1.12) c.drawImage(this.bg||this.floor(im),0,0,W,H);
        else {
          const w=max(W,1.3*H),h=max(H,min(W/1.5,H*1.24));
          c.drawImage(im,(W-w)/2,(H-h)*.62,w,h);
        }
      } else {
        const g=c.createLinearGradient(0,0,0,H);
        g.addColorStop(0,'#26c5dc'); g.addColorStop(.52,'#2061a3'); g.addColorStop(1,'#2b1958');
        c.fillStyle=g; c.fillRect(0,0,W,H);
      }
      const shade=c.createLinearGradient(0,0,0,this.top*1.65);
      shade.addColorStop(0,'#12255886'); shade.addColorStop(1,'#14246300');
      c.fillStyle=shade; c.fillRect(0,0,W,this.top*1.65);
      if(this.won) { c.fillStyle='rgba(28,15,83,'+(.45*sin(PI*sat((T-this.won)/4)))+')'; c.fillRect(0,0,W,H); }
      for(let i=0;i<46;i++) {
        const u=(T*(.029+.034*rand(i*7))+rand(i+40))%1;
        const x=rand(i+76)*W+9*sin(9*u+i), y=H*(1-u), r=1+rand(i+7)*4;
        if(i%3) disc(c,x,y,r*.47,'#d1fff495');
        else {
          disc(c,x,y,r,'#bafffa18'); c.lineWidth=.9; c.strokeStyle='#d8ffff73'; c.stroke();
          disc(c,x-.25*r,y-.5*r,.24*r,'#ffffffd8');
        }
      }
      for(let i=0;i<2;i++) {
        const k=this.r*(i ? .32 : .46), u=(.18+T*.045)%1, a=u*PI*2;
        clown(c,-90+u*(W+180)-k*i*2.4,this.top+(H-this.top)*(.6+.16*sin(a+i*.27)),k,1,T+i);
      }
    },
    shark(c) {
      const {sp,z,family}=this;
      const t=T-this.pet, wobble=sin(PI*sat(t/.72));
      const drift=sin(T*1.16), wave=cos(T*1.74);
      const x=W/2+drift*this.r*.32, y=this.y+(wave*.22-wobble*.4)*this.r;
      const rot=drift*(family ? .046 : .058)+wobble*.037;
      const doze=this.won ? sat((T-this.won-.52)*3)*sat((this.won+3.7-T)*3) : 0;
      const blink=max(doze,sat(1-Math.abs((T%4.2)-4)/.12));
      const sx=1-.012*wave+.035*wobble, sy=1+.012*wave-.03*wobble;
      c.save(); c.translate(x,y); c.rotate(rot); c.scale(sx*z,sy*z);
      c.translate(-(sp.box.x0+sp.box.x1)/2,-(sp.box.y0+sp.box.y1)/2);
      if (family) ropes(c);
      cut(c,sp);
      if(sp.live)drawLive(c,sp.live);
      if (family) {
        const a=sat(1.6-T+this.lamp);
        c.save(); c.globalAlpha=.48+.17*sin(3*T)+a*.31;
        glow(c,890,227,100+130*a,'#ffcc58'); c.restore();
        if(a>0)shine(c,890,223,a*34);
      }
      if (sp.eyes.length) {
        const q=this.gaze, a=q ? this.touch ? 1 : sat(1.4-(T-q.t)) : 0;
        drawEyes(c,sp.pic,{x:a*(q?.x||0)+(1-a)*drift*.74,y:a*(q?.y||0)+(1-a)*wave*.34,blink});
      }
      c.restore();
    },
    garland(c) {
      const {step,hub,top,r}=this;
      const dot=(i)=>[hub+step*(i-2.5),top*(.64-.035*(i-2.5)**2)];
      c.lineWidth=2; c.strokeStyle='#ffedb8c4';
      c.beginPath(); c.moveTo(hub-step*3.5,-3);
      for(let j=0;j<6;j++)c.lineTo(...dot(j));
      c.lineTo(hub+step*3.5,-3); c.stroke();
      for(let j=0;j<6;j++) {
        const [x,y]=dot(j); disc(c,x,y,step*.21,'#2c42798c');
        c.strokeStyle='#fffad9'; c.lineWidth=1.6;c.stroke();
      }
      for(const b of this.bubbles) {
        if (b.slot<0) continue;
        const [tx,ty]=dot(b.slot), u=ease((T-b.t)/.66);
        const x=b.u*W*(1-u)+tx*u+sin(PI*u)*r*.76*(b.u<.5?-1:1);
        const y=b.v*H*(1-u)+ty*u;
        const s=r*.62*(1-u)+step*.38*u;
        glow(c,x,y,s*2.15,tint[b.i]); charm(c,b.i,x,y,s,(1-u)*PI*2);
      }
    },
    draw(c,dt) {
      if(this.won && T-this.won>4) this.next();
      this.positions(); this.sea(c); this.shark(c);
      this.sparks=this.sparks.filter(p=>{
        const u=(T-p.t)/1.03;
        if (u>=1)return false;
        const r=this.r*(.24-.13*u), x=p.x+(p.i-1.5)*u*42, y=p.y-u*(75+p.i*14);
        c.save(); c.translate(x,y); c.globalAlpha=1-u; heartPath(c,r);c.fillStyle='#ffd1eb';c.fill();c.restore();
        return true;
      });
      let first=null;
      this.bubbles.forEach((b,i)=>{
        if (b.slot>=0) return;
        first=first||b;
        const s=this.r*back((T-this.started)*4.5-i*.105);
        bubble(c,b.x,b.y,s,b.i,T);
      });
      if(first && !this.touch && T-this.last>3.2) {
        const t=(T-this.last-3.2)%3.8, d=this.r, above=first.y>H-2.1*d;
        if(t<1.65)thing(c,'hand',first.x+d*.32,first.y+d*(above?-1:1)*(1.08+.23*sin(6*t)),d*2.15,above?3.37:-.23,sat(t*6)*sat((1.65-t)*6));
      }
      if(this.won) {
        const u=sat((T-this.won)/4);
        // A little mobile of dream lights orbits the shark as it settles.
        for(let i=0;i<22;i++) {
          const a=2*PI*i/22+u*1.45;
          const x=W/2+min(W*.45,this.z*this.sp.w*.58+this.r*.78)*sin(a);
          const y=this.y+min((H-this.top)*.47,this.z*this.sp.h*.58+this.r*.78)*cos(a);
          const s=this.r*(.12+.23*cos(i+T*2)**2)*sin(PI*u);
          glow(c,x,y,s*2.4,tint[i%6]); shine(c,x,y,s);
        }
      }
      this.garland(c); Fx.draw(c,dt); this.btns=[xBtn()]; drawX(c,this.btns[0]);
    }
  };
})();
