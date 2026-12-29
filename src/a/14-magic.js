/* The horn paints a rainbow. Catch the colours in order, then light up the sky. */
const MagicPlay = {
  dyes: ['#ff4469','#ff8f35','#ffda21','#58dd81','#16d4e8','#4c85ff','#b169ff'],
  enter() {
    this.sp = sprite(this.id, clamp(Math.min(W,H*1.5)*DPR/930,.4,1.5), mineOf(this.id), null, 0);
    this.n = 0; this.last = T; this.end = this.flash = -10; this.resize();
  },
  leave() { free(this.sp.cv); this.sp = this.touch = this.trail = this.fish = null; },
  resize() {
    this.touch = this.tip = null; this.trail = []; this.fish = [];
    this.k = Math.min(W/1500,H/1000);
    this.x = W/2 - 750*this.k; this.y = (H - 1000*this.k)*.55;
    this.ax = this.x + 521*this.k; this.ay = this.y + 24*this.k;
    this.r = clamp(Math.min(W,H)*.055,21,39); this.next();
  },
  next() {
    const [u,v] = [[.16,.32],[.6,.15],[.82,.8],[.34,.71],[.12,.51],[.86,.37],[.42,.46]][this.n%7];
    this.tx = u*W; this.ty = clamp(v*H,75,H-42); this.born = T;
  },
  down(p) { if (this.touch) return; this.touch = p; this.move(p); },
  move(p) {
    if (this.touch !== p) return;
    const {x,y} = p, q = this.tip;
    this.last = T; this.tip = {x,y};
    if (!q || Math.hypot(x-q.x,y-q.y)>2) {
      this.trail.push({x,y,t:T,h:Math.floor(T*18)%7}); if (this.trail.length>68) this.trail.shift();
    }
    if (this.n<7 && Math.hypot(this.tx-x,this.ty-y)<this.r*1.62) {
      p.caught = true; Fx.burst(this.tx,this.ty,21,[this.dyes[this.n],'#fff','#ffda21']);
      if (++this.n===7) { this.end = T; Fx.rain(W); Snd.win(); }
      else { Snd.star(this.n); this.next(); }
    }
  },
  up(p) {
    if (this.touch!==p) return;
    this.move(p); this.touch = null;
    if (p.far || p.caught) return;
    const x = (p.x-this.x)/this.k, y = (p.y-this.y)/this.k;
    if (y>1000 || y>650 && (x<700 || x>1500)) {
      if (this.fish.length<6) this.fish.push({x:p.x,y:p.y,t:T});
      Snd.splash();
    } else if (Math.hypot(x-356,y-584)<170) {
      this.flash = T; Fx.burst(p.x,p.y,27,['#fff8b2','#ff9427']); Snd.part();
    }
  },
  cancel(p) { if (this.touch === p) this.touch = null; },
  beam(c,x,y,a) {
    c.save(); c.translate(this.ax,this.ay); c.globalAlpha = a;
    const dx = x-this.ax, dy = y-this.ay, d = Math.hypot(dx,dy);
    c.rotate(Math.atan2(dy,dx));
    const bend = Math.min(d*.46,Math.max(10,this.ay+.48*dy),W*.32)*(dx>0?-1:1), w = this.r*.21;
    c.lineCap='round'; c.lineWidth = w+1;
    this.dyes.forEach((f,i)=>{
      c.strokeStyle = f; c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(d*.48,bend+(i-3)*w*1.9,d,(i-3)*w*.66); c.stroke();
    });
    c.restore();
  },
  draw(c,dt) {
    const {x,y,k,r,sp} = this, win = T-this.end, blink = T%3.7;
    const bg = c.createLinearGradient(0,0,0,H);
    const horizon = y+652*k;
    bg.addColorStop(0,y>60?'#7351ad':'#ffcead'); if (y>60) bg.addColorStop(y/H,'#ffdfad'); bg.addColorStop(horizon/H,'#ffdfad');
    bg.addColorStop((horizon+1)/H,'#144698'); bg.addColorStop(.82,'#13aead'); bg.addColorStop(1,'#132d63');
    c.fillStyle=bg; c.fillRect(0,0,W,H);
    for(let i=0;i<58;i++){
      const yy=H*rand(i+3);
      if (x===0 && yy>y && yy<y+1000*k) continue;
      const a=.57+.38*Math.sin(T*2+i), xx=W*rand(i+9);
      if (yy<horizon) disc(c,xx,yy,1.4+a,'rgba(255,255,235,'+a+')');
      else { c.fillStyle='rgba(255,251,218,'+a*.45+')'; c.fillRect(xx+a*10,yy,8+24*a,2); }
    }
    for(let i=0;i<3;i++){
      c.beginPath(); c.moveTo(0,H); const Y=horizon+(H-horizon)*(.28+i*.22);
      for(let j=0;j<=W+16;j+=16) c.lineTo(j,Y+8*Math.sin(j*.026+T+i*1.35));
      c.lineTo(W,H); c.fillStyle=['#d6fff021','#04618844','#0b1d5044'][i]; c.fill();
    }
    c.save(); c.translate(x,y); c.scale(k,k);
    c.beginPath(); c.rect(0,0,1500,1000); c.clip();
    c.save(); c.scale(1/.62,1/.62); c.translate(-35,-190);
    cut(c,sp); if (sp.live) drawLive(c,sp.live); c.restore();
    if (blink<.26) {
      c.save(); c.beginPath(); c.moveTo(944,348); c.quadraticCurveTo(996,302,1040,303);
      c.quadraticCurveTo(1105,295,1119,283); c.quadraticCurveTo(1060,354,1004,345);
      c.quadraticCurveTo(970,337,944,348); c.clip(); c.translate(1005,324); c.rotate(-.28);
      c.fillStyle='#ffb317'; c.fillRect(-100,-62,230,92*Math.sin(12*blink)); c.restore();
    }
    for(let i=0;i<16;i++){
      const d = (T*.32+rand(i))%1;
      c.fillStyle='rgba(255,240,173,'+(.72*Math.sin(Math.PI*d))+')';
      c.fillRect(276+rand(i+7)*146+Math.sin(T*2+i)*22,660+330*d,18+d*41,4);
    }
    if (T-this.flash<1) disc(c,356,584,140+190*(T-this.flash),'rgba(255,223,122,'+(.65*(1-T+this.flash))+')');
    c.restore();
    this.fish = this.fish.filter(f=>{
      const t = T-f.t; if(t>1)return false;
      thing(c,'fish',f.x+80*(t-.5),f.y-Math.sin(t*Math.PI)*75,48,(t-.5)*2); return true;
    });
    if (win<2.7) {
      const a = clamp(2.7-win,0,1);
      this.beam(c,W*.09,H*.65,a);
      this.beam(c,W*.92,H*.69,a*.76);
    }
    else if (this.n===7) { this.n=0; this.next(); this.last=T; }
    if (this.tip && (this.touch || T-this.last<.62)) this.beam(c,this.tip.x,this.tip.y,this.touch ? .9 : clamp(1-(T-this.last)/.62,0,1));
    this.trail=this.trail.filter((v,i)=>{
      const a=1-(T-v.t)/.72; if (a<=0) return false;
      disc(c,v.x,v.y-26*(1-a),a*(i%3?3:5),this.dyes[v.h]); return true;
    });
    c.save(); c.translate(this.ax,this.ay); c.rotate(T); starPath(c,r*(.67+.18*Math.sin(5*T)),4,.24);
    c.fillStyle='#fff9c1'; c.fill(); c.restore();
    const dx = Math.min(31,(W-90)/7,this.ay<54?(this.ax-24)/7:31);
    rbox(c,10,12,dx*7,dx+6,dx); c.fillStyle='#39295da8'; c.fill();
    this.dyes.forEach((f,i)=>disc(c,10+dx*(i+.5),15+dx*.5,dx*.32,i<this.n?f:'#ffffff73'));
    if(this.n<7){
      c.save(); c.translate(this.tx,this.ty+5*Math.sin(T*3)); c.rotate(Math.sin(T*2)*.19);
      starPath(c,r*(1+.1*Math.sin(T*5))*back((T-this.born)*4),5,.57);
      c.lineJoin='round'; c.strokeStyle='#553568'; c.lineWidth=7; c.stroke();
      c.strokeStyle='#fff'; c.lineWidth=4; c.stroke(); c.fillStyle=this.dyes[this.n]; c.fill();
      c.restore();
      if(!this.touch && T-this.last>3)thing(c,'hand',this.tx+9,this.ty+r+9+7*Math.sin(T*5),r*2.6,-.2);
    }
    Fx.draw(c,dt); this.btns=[xBtn()]; drawX(c,this.btns[0]);
  }
};
