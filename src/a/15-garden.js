/* Сад друзів. The drawing is still owned by Box. Save only its id, one
   flower per friend, bonus apples from Catch and unplanted seeds. */
const Garden = (() => {
  const KEY = 'oz-garden-v1', starters = ['sh_bunny','u_kryla','m_kit','p_river'];
  const valid = id => typeof id === 'string' && Object.hasOwn(PICS,id);
  const list = a => Array.isArray(a) ? a.filter(valid) : [];
  const dye = c => /^#[a-f0-9]{6}$/i.test(c);
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const flowers = new Map(), seeds = new Set(list(data.seeds)), guests = new Set(list(data.guests));
  for (const f of Array.isArray(data.flowers) ? data.flowers : []) {
    if (valid(f?.id) && dye(f.color) && Number.isFinite(f.x) && Number.isFinite(f.y))
      flowers.set(f.id,{id:f.id,color:f.color,x:clamp(f.x,0,1),y:clamp(f.y,0,1)});
  }
  let last = valid(data.last) ? data.last : null, moon = !!data.moon;
  let apples = Number.isInteger(data.apples) ? clamp(data.apples,0,99) : 0;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({last,moon,apples,flowers:[...flowers.values()],guests:[...guests],seeds:[...seeds]})); } catch {}
  }
  const recent = () => Object.keys(Box.s).filter(id=>valid(id)&&Box.has(id)).sort((a,b)=>Box.s[b].t-Box.s[a].t);
  const palette = ['#fcaa31','#7c79ef','#f84972','#f868ae','#ab62ea','#37b6ed'];
  function kind(id) {
    if (id==='sh_bunny') return 3;
    return Object.keys(PICS).indexOf(id)%6;
  }
  function color(id,s) {
    if (s) for (let i=s.o.length-1; i>=0; i--) {
      const o=s.o[i];
      if (o.e || o.x!==undefined) continue;
      if (o.b!==undefined && dye(GLOW[o.b])) return GLOW[o.b];
      if (o.c!==undefined && dye(CO(o.c))) return CO(o.c);
    }
    return palette[kind(id)];
  }
  function glow(c,x,y,r,col,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col); g.addColorStop(1,col+'00');
    c.save(); c.globalAlpha*=alpha; disc(c,x,y,r,g); c.restore();
  }
  function ellipse(c,x,y,w,h,f) {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,7); c.fillStyle=f; c.fill();
  }
  function base(c,x,y,s,f) {
    disc(c,x,y+3,s*.5,'#35193a42'); disc(c,x,y,s*.5,'#fff'); disc(c,x,y,s*.45,f);
  }
  function flowerMark(c,x,y,s,col) {
    c.save(); c.translate(x,y); c.scale(s/100,s/100); c.rotate(.18);
    for(let i=0;i<6;i++) {
      disc(c,0,-28,21,'#fff'); c.rotate(Math.PI/3);
    }
    for(let i=0;i<6;i++) {
      disc(c,0,-28,17,col); disc(c,-4,-36,5,'#ffffff89'); c.rotate(Math.PI/3);
    }
    disc(c,0,0,21,'#ce5446'); disc(c,0,-1,17,'#ffc02f'); disc(c,-5,-7,6,'#fff7b0');
    c.restore();
  }
  const hit = (p,b) => Math.hypot(p.x-b.x,p.y-b.y)<=b.r;
  function skyButton(c,x,y,b,night) {
    base(c,x,y,b,night?'#444295':'#99ddf8');
    c.save(); c.translate(x,y); c.scale(b/100,b/100);
    if (night) {
      c.fillStyle='#fff4ab'; c.beginPath(); c.arc(-2,0,28,-1.35,1.15,true);
      c.quadraticCurveTo(-19,0,4,-27); c.fill();
      disc(c,19,-15,4,'#fff'); disc(c,24,6,3,'#fff'); disc(c,7,-4,3,'#fff');
    } else {
      c.rotate(T*.19);
      for(let i=0;i<9;i++) { ellipse(c,0,30,3.7,6,'#fff6b7'); c.rotate(Math.PI*2/9); }
      disc(c,0,0,21,'#fff3b5'); disc(c,0,0,18,'#ffbc21'); disc(c,-6,-6,6,'#ffef73');
    }
    c.restore();
  }
  return {
    flowers, seeds, get apples() { return apples; },
    reward(id) {
      if (!valid(id)) return;
      apples = Math.min(99,apples+1); guests.add(id); last=id; save();
    },
    mark:flowerMark,
    button(c,id,x,y,size) {
      const s=pressed===x+','+y ? size*.91 : size;
      base(c,x,y,s,'#dcf8d2'); flowerMark(c,x,y,s*.81,'#ff5986');
      if (apples) { disc(c,x+s*.35,y-s*.31,s*.235,'#fff'); thing(c,'apple',x+s*.35,y-s*.31,s*.46); }
      return {id:'garden',x,y,r:size*.54,tap:()=>{ Snd.pop(5); this.open(id); }};
    },
    open(id) {
      if (valid(id)) guests.add(id);
      this.id = valid(id) ? id : last || recent()[0] || starters[0];
      go(this);
    },
    ids() { return [...new Set([...recent(),...guests,...flowers.keys(),...seeds,...starters,this.id])]; },
    enter() {
      if (self.Image && !this.image) {
        this.image = new self.Image(); this.image.src = GARDEN_BG;
      }
      this.night=+moon; this.book=false; this.choose(this.id);
    },
    clear() {
      free(this.sp?.cv); this.sp=null; this.src=null;
      if (this.job) { this.job.free(); this.job=null; }
      if (this.actor) Box.release(this.actor);
      this.actor=null;
    },
    leave() { this.clear(); this.cancel(); FriendBook.free(); Flora.free(); this.book=false; },
    resize() { this.cancel(); this.fly=null; this.bugs=[]; this.hearts=[]; this.idle=T; },
    choose(id) {
      this.clear(); this.resize(); this.id=this.actor=last=id;
      this.pat=this.bloom=this.eat=-10; this.born=this.idle=T; this.book=false;
      this.fxTime=-9; this.version=Box.s[id]?.t; save();
      const k=clamp(Math.min(W*.78,H*.48)*DPR/770,.38,1);
      const src=mineOf(id); this.color=color(id,src);
      // Large sheets are replayed a little per frame. A preview stays interactive.
      this.sp=sprite(id,k,null);
      if (src) {
        this.job=new Sheet(id,k,undefined,src.pt).load(src.o,Views.of(id,src.o));
        this.src=src;
      }
      this.arrange();
    },
    prepare() {
      if (this.version!==Box.s[this.id]?.t && !this.drag && !this.book) this.choose(this.id);
      const sh=this.job;
      if (!sh || !sh.work(5,24)) return;
      sh.flush();
      const next=sprite(this.id,sh.k,this.src,null,1,sh);
      free(this.sp.cv); this.sp=next; sh.free(); this.job=null; this.src=null;
      Box.release(this.id);
    },
    album() {
      Snd.pop(4); this.book=true; this.cancel();
      FriendBook.open(this.ids(),this.id,new Set(flowers.keys()), id=>{
        FriendBook.free(); this.choose(id); Snd.hop(1);
      },()=>{ FriendBook.free(); this.book=false; this.idle=T; });
    },
    arrange() {
      const m=Math.min(W,H), small=H<460, b=clamp(m*.155,46,76);
      const s=b*1.23, y=H-s*.65-(small?2:12);
      this.b=b; this.tray={x:W*.5,y,r:s*.56,s};
      const sp=this.sp, width=Math.min(W*.69,H*.58,480);
      const h=Math.min(width*sp.h/sp.w,H*.43,Math.max(60,H*.65-75),450);
      const feet=Math.min(H*(small?.66:.615),y-s*.83);
      this.hero={x:W*.5,y:feet-h*.5,feet,w:h*sp.w/sp.h,h};
      this.spacing=Math.min(b*1.83,W*.325);
      this.fh=Math.min(m*.215,108);
      this.soil=[feet+this.fh*.44,Math.max(feet+this.fh*.44,y-s*.57)];
    },
    // Normalized flower positions survive rotation. Keep the selected flower
    // visible together with the eleven most recent others.
    beds() {
      const visible=[...flowers.values()].filter(f=>f.id!==this.id).slice(flowers.has(this.id)?-11:-12);
      if (flowers.has(this.id)) visible.push(flowers.get(this.id));
      const [lo,hi]=this.soil;
      return visible.map(f=>({...f,x:W*(.09+.82*f.x),y:lo+(hi-lo)*f.y,h:this.fh*(.74+.26*f.y)}))
        .sort((a,b)=>a.y-b.y);
    },
    spot(x,y) {
      const [lo,hi]=this.soil;
      const z=(x===undefined)? .22 : clamp((x/W-.09)/.82,0,1);
      const u=(y===undefined || hi===lo)? .75 : clamp((y-lo)/(hi-lo),0,1);
      const old=this.beds().filter(f=>f.id!==this.id);
      let best, score=-Infinity;
      for(let i=-1;i<32;i++) {
        const a=i<0?z:(i%8)/7, b=i<0?u:Math.floor(i/8)/3;
        const dx=(a-z)*W*.82,dy=(b-u)*(hi-lo);
        let room=this.fh*.88;
        for(const f of old) room=Math.min(room,Math.hypot(f.x-W*(.09+.82*a),f.y-(lo+(hi-lo)*b)));
        const q=room-.18*Math.hypot(dx,dy);
        if(q>score) {score=q; best={x:a,y:b};}
      }
      return best;
    },
    heartsAt(x,y,n) {
      for(let i=0;i<n;i++) this.hearts.push({x:x+(i-(n-1)/2)*13,y:y+Math.random()*20-10,t:T+i*.075,s:9+Math.random()*9,v:Math.random()*88-44});
      this.hearts=this.hearts.slice(-14);
    },
    pet(p) {
      if (T-this.pat>.36) Snd.laugh(.82+kind(this.id)*.07);
      this.pat=this.idle=T;
      if (T-this.fxTime>.09) {this.heartsAt(p.x,p.y,2); this.fxTime=T;}
    },
    flutter(f,n) {
      for(let i=0;i<n;i++) this.bugs.push({x:f.x,y:f.y-f.h*.72,t:T+.10*i,c:n>1?palette[i%6]:f.color,a:Math.random()*6});
      this.bugs=this.bugs.slice(-7);
      Snd.star(kind(f.id)+1);
    },
    use(p) {
      const id=this.id, from=p.far ? p : this.tray;
      if (seeds.has(id)) {
        seeds.delete(id);
        const pos=p.far ? this.spot(p.x,p.y) : this.spot();
        flowers.delete(id); flowers.set(id,{id,color:this.color,...pos});
        const f=this.beds().find(f=>f.id===id);
        this.bloom=T+.29; this.burst=false;
        this.fly={x:from.x,y:from.y,X:f.x,Y:f.y,t:T,seed:true};
        this.flutter(f,1); this.bugs.at(-1).t=this.bloom+.64;
        Snd.part();
      } else {
        const bonus=apples>0;
        if (bonus) apples--;
        seeds.add(id);
        const h=this.hero;
        this.fly={x:from.x,y:from.y,X:h.x,Y:h.y+h.h*.09,t:T};
        this.eat=T+.29; this.yum=false;
        if(bonus) this.flutter({x:h.x,y:h.y,h:0,id,color:this.color},6);
        Snd.yum(3);
      }
      this.idle=T; save();
    },
    down(p) {
      if(this.book || this.drag) return;
      this.idle=T; this.drag=p;
      const h=this.hero;
      if(hit(p,this.tray)) { p.care=true; return; }
      const flower=this.beds().reverse().find(f=>Math.hypot(f.x-p.x,f.y-f.h*.70-p.y)<Math.max(23,f.h*.45));
      if (flower) { p.flower=flower; return; }
      if (Math.abs(p.x-h.x)<Math.max(h.w*.58,40) && Math.abs(p.y-h.y)<Math.max(h.h*.58,42)) {
        p.pet=true; this.pet(p);
      }
    },
    move(p) { if (this.drag===p && p.pet) this.pet(p); },
    cancel() { this.drag=null; },
    up(p) {
      if (this.drag!==p) return;
      this.cancel();
      if (p.flower) {
        if (p.flower.id!==this.id && !p.far) this.choose(p.flower.id);
        this.flutter(p.flower,1);
      } else if (p.care || (!p.pet && p.y>=this.hero.feet && seeds.has(this.id))) {
        if (!p.care) p.far=true;
        this.use(p);
      } else if (!p.pet) {
        this.flutter({x:p.x,y:p.y,h:0,color:this.color,id:this.id},1);
      }
    },
    landscape(c) {
      const im=this.image, n=this.night;
      if(im?.complete && im.width && im.height) {
        const sw=Math.min(im.width,W/H*im.height), sh=Math.min(im.height,H/W*im.width);
        // Keep the cottage in view even in portrait.
        c.drawImage(im,Math.min(im.width-sw,Math.max(0,im.width*.189-sw*.13)),(im.height-sh)*.48,sw,sh,0,0,W,H);
      } else {
        const sky=c.createLinearGradient(0,0,0,H);
        sky.addColorStop(0,'#72d7ef'); sky.addColorStop(.5,'#ffefc1'); sky.addColorStop(.501,'#b5d66a'); sky.addColorStop(1,'#65b389');
        c.fillStyle=sky; c.fillRect(0,0,W,H);
      }
      if(n>.005) {
        const g=c.createLinearGradient(0,0,0,H);
        g.addColorStop(0,'#19114cf7'); g.addColorStop(.49,'#273071bc'); g.addColorStop(1,'#043467cc');
        c.save(); c.globalAlpha=n; c.fillStyle=g; c.fillRect(0,0,W,H);
        for(let i=0;i<45;i++) {
          const x=W*rand(i+321), y=H*rand(i+612)*.43;
          const r=1.2+.8*Math.sin(T*2+i);
          disc(c,x,y,r,'#fffad6'); if(i%7===0) glow(c,x,y,10,'#ffe783',.6);
        }
        for(let i=0;i<10;i++) {
          const x=W*rand(i+77)+18*Math.sin(T+i), y=H*(.49+rand(i+120)*.45)+21*Math.sin(T*1.5+i);
          glow(c,x,y,18,'#fff672',.67); disc(c,x,y,2.2,'#fffa93');
        }
        c.restore();
      }
    },
    character(c) {
      const h=this.hero, d=T-this.pat, eat=T-this.eat, p=this.drag;
      const happy= d<.42 || eat>=0 && eat<.36;
      const hop = Math.max(0,Math.sin(Math.PI*clamp(eat*1.8,0,1)));
      const float=(.5+.5*Math.sin(T*2.2))*.034;
      const k=.89+.11*back((T-this.born)*2.8);
      ellipse(c,h.x,h.feet+7,h.w*.42+4,Math.max(5,h.h*.045),'#234e4735');
      const look = p || this.fly || {x:h.x+Math.sin(T*1.2)*h.w*.23,y:h.y};
      putSprite(c,this.sp,h.x,h.feet-(hop*.14+float)*h.h,h.h*k,{
        sx:happy?1.05:1,sy:1+(happy?-.042:0)+.01*Math.sin(2.6*T),
        lx:clamp((look.x-h.x)/100,-1,1),ly:clamp((look.y-h.y)/110,-1,1),
        blink:happy || (T-this.born)%3.9>3.75?1:0,
        rot:Math.sin(T*1.68)*.022+Math.sin(14*d)*Math.exp(-4*d)*.15
      });
      if(eat>=0 && this.eat>0 && !this.yum) {
        this.yum=true; this.heartsAt(h.x,h.y-h.h*.15,5);
      }
    },
    effects(c) {
      const h=this.hero;
      this.hearts=this.hearts.filter(q=>T-q.t<1);
      for(const q of this.hearts) {
        const u=T-q.t; if (u<0) continue;
        c.save(); c.translate(q.x+q.v*u,q.y-115*u); c.globalAlpha=1-u*u;
        heartPath(c,q.s*back(6*u)); c.strokeStyle='#fff'; c.lineWidth=3; c.stroke();
        c.fillStyle=u>.4?'#ff84ad':'#ff467b'; c.fill(); c.restore();
      }
      this.bugs=this.bugs.filter(q=>T-q.t<3.8);
      for(const q of this.bugs) {
        const u=T-q.t; if (u<0) continue;
        const x=q.x+Math.sin(u*1.8+q.a)*u*this.b*.97, y=q.y-H*.22*u+15*Math.sin(u*4);
        Flora.butterfly(c,x,y,this.b*.85*back(5*u),q.c,.28*Math.cos(q.a+u),q.a);
      }
      if(T-this.bloom>=.64 && this.bloom>0 && !this.burst) {
        this.burst=true; const f=this.beds().find(q=>q.id===this.id);
        if(f) {Fx.burst(f.x,f.y-f.h*.72,17,[f.color,'#fff8c9','#ffb835'],125); Snd.star(5);}
      }
      const x=h.x+Math.min(W*.35, h.w*.6+48)*(.89+.09*Math.cos(T*1.43));
      const y=Math.max(98,h.y-h.h*.42)+Math.sin(T*1.8)*14;
      Flora.butterfly(c,x,y,this.b*.92,this.color,.2*Math.cos(T*1.7),0);
    },
    controls(c) {
      const exit=xBtn(), {x,y,s}=this.tray, b=this.b;
      this.btns=[exit]; drawX(c,exit);
      const add=(id,x,y,r,tap)=>this.btns.push({id,x,y,r,tap});
      skyButton(c,W-exit.x,exit.y,exit.b,moon);
      add('sky',W-exit.x,exit.y,exit.r,()=>{moon=!moon; save(); Snd.pop(moon?2:7);});
      const titleW=Math.min(236,W-2*(W-exit.x+exit.r)-12);
      if (titleW>117) {
        const title=tr('Сад друзів','Friends’ Garden'), size=Math.min(28,titleW*.145);
        c.save(); c.font='700 '+size+'px '+FONT; c.textAlign='center'; c.textBaseline='middle';
        c.strokeStyle='#fffff5'; c.lineWidth=6; c.lineJoin='round'; c.strokeText(title,x,exit.y,titleW);
        c.fillStyle='#285958'; c.fillText(title,x,exit.y,titleW); c.restore();
      }
      const left=x-this.spacing, right=x+this.spacing;
      FriendBook.icon(c,left,y,pressed===left+','+y?b*.93:b);
      add('book',left,y,b*.59,()=>this.album());
      roundBtn(c,right,y,b,'brush',pressed===right+','+y,'#ffa7ca');
      add('paint',right,y,b*.58,()=>{
        Gallery.sect=sectOf(this.id); Snd.pop(2);
        Draw.open(this.id,!Box.has(this.id));
      });
      const a=seeds.has(this.id), p=this.drag, moving=p?.care && p.far;
      const pulse=1+Math.sin(T*3)*.032;
      base(c,x,y,s*pulse,a?'#dcffcb':'#fff0b8');
      if(!moving && !this.fly) {
        if(a) Flora.seed(c,x,y,s*.87,this.color,0);
        else thing(c,'apple',x,y-2,s*.72,-.1);
      }
      if(apples>0) {
        disc(c,x+s*.36,y-s*.34,s*.215,'#fff'); disc(c,x+s*.36,y-s*.34,s*.18,'#ff4d72');
        thing(c,'star',x+s*.36,y-s*.34,s*.34);
      }
      const h=this.hero;
      if(moving || a && !this.fly) {
        const pos=a ? this.spot(moving?p.x:undefined,moving?p.y:undefined) : null;
        const tx=a ? W*(.09+.82*pos.x) : h.x, ty=a ? this.soil[0]+(this.soil[1]-this.soil[0])*pos.y : h.y;
        c.save(); c.setLineDash([6,6]); c.lineWidth=3; c.strokeStyle='#fff';
        ellipse(c,tx,ty,b*.59,b*(a?.22:.59),a?'#85552d78':'#fff2'); c.stroke(); c.restore();
        if(moving) {
          if(a) Flora.seed(c,p.x,p.y,s,this.color,0);
          else thing(c,'apple',p.x,p.y,s*.8);
        }
      }
      if(this.fly) {
        const f=this.fly,u=clamp((T-f.t)/.29,0,1);
        const fx=f.x+(f.X-f.x)*u, fy=f.y+(f.Y-f.y)*u-Math.sin(u*Math.PI)*s*.76, size=s*.82*(1-u*.81);
        if(f.seed) Flora.seed(c,fx,fy,size,this.color,0);
        else thing(c,'apple',fx,fy,size,u*.7);
        if(u>=1) this.fly=null;
      }
      if(!p && !this.fly && !this.book && T-this.idle>2.5) {
        const phase=(T-this.idle-2.5)%6, t=clamp((phase-.4)/1.24,0,1), u=t*t*(3-2*t);
        if (!a && flowers.has(this.id) && !apples) {
          // Once this friend's flower has bloomed, point to a new friend.
          if (phase<1.7 && T-this.idle<5) {
            const v=clamp(Math.min(phase,1.7-phase)*5,0,1);
            thing(c,'hand',left+b*.29,y+b*(.25+.11*Math.cos(phase*9)),b*.8,-.48,v);
          }
        } else if(phase<2.35) {
          const pos=a?this.spot():null;
          const tx=a ? W*(.09+.82*pos.x) : h.x, ty=a ? this.soil[0]+(this.soil[1]-this.soil[0])*pos.y : h.y+h.h*.08;
          const alpha=clamp(Math.min(phase,2.35-phase)*5,0,1);
          for(let i=1;i<11;i++) if(i/11<u) disc(c,x+(tx-x)*i/11,y+(ty-y)*i/11,3,'#fff');
          thing(c,'hand',x+(tx-x)*u+b*.18,y+(ty-y)*u+b*.37,b*.92,-.3,alpha);
        }
      }
    },
    draw(c,dt) {
      this.prepare(); this.arrange();
      this.night+=clamp(+moon-this.night,-dt*1.7,dt*1.7);
      this.landscape(c); this.character(c);
      for(const f of this.beds()) {
        const grow=f.id===this.id ? clamp((T-this.bloom)*1.35,0,1) : 1;
        ellipse(c,f.x,f.y+2,f.h*.27*grow,f.h*.054,'#1244204d');
        Flora.flower(c,f.x,f.y,f.h,kind(f.id),f.color,grow,this.night,f.x*.017);
      }
      this.effects(c); Fx.draw(c,dt);
      if (this.book) this.btns=FriendBook.draw(c,dt);
      else this.controls(c);
    },
  };
})();
