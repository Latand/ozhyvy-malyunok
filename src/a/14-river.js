/* The wandering sunbeam. Work in the painting's own coordinates. Keep the child's
   drawing as the canvas, including brushwork on the travelling earring. */
const RiverPlay = (() => {
  const { sin, cos, PI, min, max, abs, hypot } = Math, unit = 23 / 30, ink = '#20191c';
  const fade = x => { x = clamp(x, 0, 1); return x*x*(3-2*x); };
  function line(c, x, y, X, Y, w, col) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
  function shape(c, path, colour, w = 0, pen = ink) {
    if (colour) { c.fillStyle = colour; c.fill(path); }
    if (w) { c.strokeStyle = pen; c.lineWidth = w; c.stroke(path); }
  }
  function light(c, x, y, r, opacity) {
    if (opacity <= .001) return;
    const h = c.createRadialGradient(x, y, 0, x, y, r);
    h.addColorStop(0, '#fff6b7'); h.addColorStop(.36, '#ffdb66c0'); h.addColorStop(1, '#ffad2500');
    c.save(); c.globalAlpha *= opacity; c.fillStyle = h; c.fillRect(x-r, y-r, 2*r, 2*r); c.restore();
  }
  function sparkle(c, x, y, r, active) {
    c.save(); c.translate(x,y); c.scale(r,r); c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = PI*i/5, R = i%2 ? .53 : 1;
      c.lineTo(R*sin(a), -R*cos(a));
    }
    c.closePath(); c.fillStyle = active ? '#ffcb35' : '#284d51'; c.fill();
    c.lineWidth = .115; c.strokeStyle = active ? '#fff8cf' : '#82a8a3'; c.stroke();
    if (active) { c.scale(.63,.63); c.beginPath(); c.moveTo(0,-.89); c.lineTo(.18,-.19); c.lineTo(.83,0); c.lineTo(.18,.14); c.lineTo(0,.81); c.lineTo(-.16,.15); c.lineTo(-.82,0); c.lineTo(-.15,-.17); c.fillStyle = '#fffad9'; c.fill(); }
    c.restore();
  }
  // Join irregular cross sections of the S-shaped lock. Distances run down
  // each streamline, so the flecks keep their speed even on the tight bends.
  function stream() {
    const main = [[194,740,193,761],[164,785,190,789],[160,831,202,831],[178,886,228,872],[217,919,250,885],[300,923,300,891],[368,937,386,891],[418,977,469,924],[432,1030,536,1016],[403,1071,531,1094],[333,1119,441,1136],[273,1178,385,1190],[263,1224,360,1233]];
    const branch = [[363,956,409,954],[386,990,425,991],[372,1034,416,1058],[289,1074,345,1104],[217,1127,284,1163],[175,1229,260,1227]];
    return Array.from({ length: 23 }, (_,i) => {
      const side = i >= 16, banks = side ? branch : main, pts = [], f = (i-(side?16:0)+.5)/(side?7:16);
      const knots = banks.map(([x,y,X,Y]) => [x+(X-x)*f, y+(Y-y)*f]);
      let d = 0, ex, ey;
      for (let j = 0; j < knots.length-1; j++) {
        const a = knots[max(0,j-1)], b = knots[j], p = knots[j+1], q = knots[min(j+2,knots.length-1)];
        for (let k = 0; k < 24; k++) {
          const v = k/24;
          const [x,y] = b.map((z,m) => z + .5*v*(p[m]-a[m]+v*(2*a[m]-5*z+4*p[m]-q[m]+v*(3*z-3*p[m]+q[m]-a[m]))));
          d += ex === undefined ? 0 : hypot(x-ex,y-ey);
          while (pts.length*3 <= d) pts.push([x,y]);
          ex = x; ey = y;
        }
      }
      return { pts, speed: (side ? 27 : 34)*(1.3-.68*abs(f-.5)+.25*rand(i)), side };
    });
  }
  function water(c, t, rivers) {
    c.save();
    rivers.forEach(({pts, speed, side}, i) => {
      for (let k = 0; k < (side ? 3 : 6); k++) {
        const n = pts.length, f = (t*speed + rand(72*i+k)*n + k*n/6)%n;
        const head = Math.floor(f), span = 2 + (i*13+k*7)%21, end = max(0,head-span), glow = .5+.5*sin(i+k*11+t*3);
        if (head <= end) continue;
        c.beginPath();
        for (let j = end; j <= head; j++) c.lineTo(pts[j][0],pts[j][1]);
        c.lineWidth = k%3 ? 2.2 : 5; c.strokeStyle = k%3 ? (i%4 ? '#b3f8e0' : '#ffe894') : (i%2 ? '#5cddd9' : '#185555');
        c.globalAlpha = min(1, (n-f)/14, f/12)*(.16+.62*glow)*(side?.6:1);
        c.stroke();
      }
    });
    c.restore();
  }
  function eyes(c, dx, dy, blink, open, iris) {
    function eye(x,y,w,r,amount,left) {
      c.save(); c.translate(x,y); c.rotate(-.066); c.scale(w,1);
      if (left) {
        c.beginPath(); c.moveTo(-76,-3); c.quadraticCurveTo(7,-31,76,6); c.quadraticCurveTo(-8,33,-76,-3);
        c.fillStyle = '#e99a21'; c.fill();
      }
      const height = 21 - 51*amount;
      c.beginPath(); c.moveTo(-76,-3); c.quadraticCurveTo(7,height,76,6);
      c.quadraticCurveTo(7,21,-76,-3); c.fillStyle = '#fff9e9'; c.fill();
      c.save(); c.clip(); c.scale(1/w,1);
      disc(c, dx,dy,r,ink); disc(c,dx,dy,r-2.3,iris); disc(c,dx,dy,r*.5,ink);
      disc(c,dx+5,dy-4,3,'#fff2bc'); c.restore();
      c.beginPath(); c.moveTo(-76,-3); c.quadraticCurveTo(7,height,76,6);
      c.lineWidth = 4.5; c.strokeStyle = ink; c.stroke(); c.restore();
    }
    eye(323,293,1,19,1-blink,true);
    if (open > .005) eye(521,283,.815,18,open*(1-blink),false);
  }
  function boat(c, s, t, q) {
    const k = s.unfold, x = s.boatX, y = 576 + k*(10+3*sin(5*t)) - q*53;
    c.save(); c.translate(x, y); c.rotate(.065*k*sin(4.4*t)); c.translate(-596,-576);
    line(c,595,505-k*77,597,541,3.2,ink);
    if (k < .5) line(c,591,406+65*fade(k*2),594,471,3.2,ink);
    if (k>.3) {
      c.save(); c.globalAlpha = fade((k-.3)/.7);
      shape(c,s.jib,'#ffedbe',2.4);
      c.beginPath(); c.moveTo(595,429); c.quadraticCurveTo(578,425+sin(t*6)*6,562,430); c.lineTo(595,440);
      c.fillStyle = '#ffe385'; c.fill(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); c.restore();
    }
    function print(p, col) {
      shape(c,p,col); c.save(); c.clip(p);
      c.drawImage(s.print,530,450,132,130); c.restore(); shape(c,p,null,3.5);
    }
    c.save(); c.translate(591+1.7*k,506.5-25*k); c.rotate(-k*1.5378); c.translate(-591,-506.5);
    print(s.arch,'#f0b932'); c.restore();
    print(s.bowl,ink);
    c.globalAlpha = k;
    for (let i=0; i<3; i++) disc(c,581+i*15,554-i,3,'#ffd263');
    c.restore();
    c.save();
    if (k>0) for (let i=0; i<19; i++) {
      const X = x + sin(t*3.5+i*71)*(22+i), Y = 584-3*(x-590)/160+i*2.4;
      c.globalAlpha = (.5+.3*sin(i+t*6))*k;
      line(c,X-16,Y,X+10,Y-1,1.5+i%3,i%2 ? '#93e4d0' : '#ffde83');
    }
    c.restore();
  }
  function leap(c, s, u) {
    if (u < 0 || u >= 1.6) return;
    if (u < 1) {
      const x = 266+201*u, y = 905+59*u-4*u*(1-u)*s.jumpH;
      c.save(); c.translate(x,y); c.rotate(Math.atan2(59-4*s.jumpH*(1-2*u),201));
      const a = .64 + .61*sin(PI*u); c.scale(a,a);
      shape(c,s.tail,'#e25127',2.2); shape(c,s.fish,'#ffbc25',2.2);
      shape(c,s.fin,'#f16c22',1.8); disc(c,19,-4,5,ink); disc(c,21,-5,2,'#fff');
      line(c,-13,-6,2,-11,2.5,'#fff18a'); c.restore();
    }
    for (const [x,y,f] of [[266,905,u],[467,964,u-.92]]) if (f>0 && f<.68) {
      c.save(); c.globalAlpha = 1-f/.68;
      for(let i=0;i<13;i++) disc(c,x+sin(i*16)*f*108,y-720*f*(.68-f)*rand(12+i),2+i%3,i%3?'#def8f2':'#ffeb94');
      c.beginPath(); c.ellipse(x,y,6+f*75,4+f*11,0,0,PI*2); c.lineWidth=3; c.strokeStyle='#afeae2'; c.stroke(); c.restore();
    }
  }
  return {
    enter() {
      this.t0 = this.last = T; this.count = 0; this.next = T+.6; this.touch = null;
      this.unfold = this.travel = 0; this.boatX = 596; this.lift = this.jump = this.glow = this.wink = -20;
      this.jumpH = 160; this.auto = T+7; this.look = {x:410,y:290};
      this.flow = stream();
      this.arch = new Path2D('M546 508C542 477 572 468 596 470C628 470 637 482 636 505Z');
      this.bowl = new Path2D('M549 540Q594 536 644 535Q640 572 607 576Q555 582 549 540Z');
      this.jib = new Path2D('M601 529L601 453Q618 492 639 526Z');
      this.fish = new Path2D('M-27 0Q-12 -18 7 -15Q24 -14 36 0Q20 17 3 15Q-13 13 -27 0Z');
      this.fin = new Path2D('M5 0Q-7 0 -14 13Q-4 14 5 0Z');
      this.tail = new Path2D('M-23 0Q-37 -17 -50 -15L-44 -1L-50 16Q-34 13 -23 0Z');
      this.resize();
      const k = clamp(this.z * DPR / unit,.45,1.5), source = mineOf(this.id);
      const s = sprite(this.id, k, source, null, 0), X = x => (178+PAD+x*unit)*k, Y = y => (40+PAD+y*unit)*k;
      // Cut out a small copy of the earring before the wires are removed.
      this.print = newCanvas(198,195);
      this.print.getContext('2d').drawImage(s.cv,X(530),Y(450),132*unit*k,130*unit*k,0,0,198,195);
      const dot = pixel(s.cv,Math.round(X(308)),Math.round(Y(289)));
      this.iris = source && dot[3]>190 ? hex(Array.from(dot).slice(0,3)) : '#276549';
      this.paper = newCanvas(Math.round(840*unit*k),Math.round(1200*unit*k));
      const c = this.paper.getContext('2d'); c.scale(this.paper.width/840,this.paper.height/1200);
      c.fillStyle = '#fff9e9'; c.fillRect(0,0,840,1200);
      c.drawImage(s.cv,X(0),Y(0),644*k,920*k,0,0,840,1200);
      c.save(); c.beginPath(); c.moveTo(583,409); c.lineTo(602,409); c.lineTo(604,459);
      c.lineTo(646,459); c.lineTo(655,581); c.lineTo(538,582); c.lineTo(538,459); c.lineTo(582,459); c.clip();
      c.drawImage(s.cv,X(657),Y(409),12*unit*k,158*unit*k,525,409,140,173);
      // The pendant divides two independent bucket-fill regions.
      if (source) c.drawImage(s.cv,X(530),Y(482),7*unit*k,85*unit*k,525,409,70,173);
      c.restore();
      free(s.cv);
    },
    leave() { free(this.paper,this.print); this.print = this.paper = this.touch = this.flow = null; },
    resize() {
      this.z = max(.01,min((W-16)/840,(H-16)/1200));
      this.x = (W-840*this.z)/2; this.y = (H-1200*this.z)/2;
    },
    target() {
      return [[415,927],[this.boatX,500],[229,496],[378,124],[509,847]][this.count];
    },
    draw(c, dt) {
      const t = T-this.t0, z = this.z;
      const cruise = (t+1.4)%14, override = T-this.lift;
      const k = this.unfold = override<3.6 || (this.touch && this.drag) ? max(this.unfold,fade(override/.55))
        : this.unfold + (fade((cruise-2)/1.4)*fade((13-cruise)/1.4)-this.unfold)*min(1,dt*6);
      const hop = sin(PI*clamp(override/.68,0,1));
      this.travel += ((this.touch && this.drag ? clamp((this.look.x-596)/171,0,1) : .5-.5*cos(cruise*.89))-this.travel)*min(1,dt*5);
      this.boatX = 596+171*fade((k-.5)*2)*this.travel;
      if (T > this.auto) { this.auto=T+9; this.jump=T; this.jumpH=152; }
      const jump = (T-this.jump)/1.38, flash = max(0,1-(T-this.glow)/2.2);
      if (this.count===5 && T>this.next) this.count=0;
      const target = this.target(), aim = this.touch || T-this.last < 1.6 ? this.look :
        jump<1 ? {x:266+jump*201,y:805} : {x:this.boatX, y:515};
      const blink = max(0,1-abs(t%4.56-1.6)*7,1-abs(T-this.wink-.13)*5,1-abs(jump-1)*8);
      const bg = c.createLinearGradient(0,0,W,H); bg.addColorStop(0,'#1d4c46'); bg.addColorStop(1,'#081e2a');
      c.fillStyle = bg; c.fillRect(0,0,W,H);
      c.save(); c.translate(this.x,this.y); c.scale(z,z); c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#eac782'; c.lineWidth = 3/z; c.strokeRect(0,0,840,1200);
      c.beginPath(); c.rect(0,0,840,1200); c.clip();
      c.drawImage(this.paper,0,0,840,1200);
      light(c,509,847,155+flash*180,.23+.13*sin(3*t)+flash*.54);
      for (let i=0; i<17; i++) {
        const a = t*.53+2*i, r = 37+i*4.4;
        c.strokeStyle = i%2?'#ffec9e87':'#86362280'; c.lineWidth = 1.7+i%3;
        c.beginPath(); c.arc(509,847,r,a,a+.3+.42*sin(i*2.3)**2); c.stroke();
      }
      water(c,t,this.flow);
      boat(c,this,t,hop);
      eyes(c,clamp((aim.x-420)*.084,-27,27),clamp((aim.y-295)*.032,-10,9),blink,max(k,flash),this.iris);
      leap(c,this,jump);
      if (target && T>this.next) {
        const [x,y] = target, r = clamp(18/z,30,65)*(1+.09*sin(t*6))*back(min(1,(T-this.next)*3));
        light(c,x,y,r*2,.9); sparkle(c,x,y,r,true);
      }
      c.restore();
      const side = this.x>=42 && this.y<50, gap = min(34,W/8,H/8);
      for (let i=0; i<5; i++) {
        const x = side ? this.x/2 : W/2+(i-2)*gap, y = side ? H/2+(i-2)*gap : max(22,this.y/2);
        sparkle(c,x,y,gap*.35,i<this.count);
      }
      if (target && T>this.next+3 && T-this.last>3 && !this.touch) {
        const a=(T-this.next)%2.4;
        if (a<1.2) thing(c,'hand',this.x+target[0]*z+9,this.y+target[1]*z+34+6*cos(a*6),56,-.2,fade(a*6)*fade((1.2-a)*6));
      }
      this.btns=[xBtn()]; drawX(c,this.btns[0]); Fx.draw(c,dt);
    },
    down(p) {
      if (this.touch) return;
      this.touch=p; this.move(p);
      const {x,y}=this.look, target=this.target();
      const hit = target && T>=this.next && hypot(x-target[0],y-target[1]) < max(74,34/this.z);
      const onBoat = hit ? this.count===1 : x>527 && y>385 && y<650;
      this.drag=onBoat;
      if (onBoat) { this.lift=T; Snd.toot(); }
      else if (hit ? this.count===4 : hypot(x-509,y-847)<123) { this.glow=T; if (!hit) Snd.part(); }
      else if (y<680) { this.wink=T; if (!hit) Snd.laugh(); }
      else { this.jump=T; this.auto=T+8; this.jumpH=clamp(1170-y,102,245); Snd.splash(); }
      if (hit) {
        this.count++; this.next=T+.45;
        if (this.count===5) { this.next=T+2.8; Fx.rain(W,48); Snd.win(); this.glow=T; }
        else Snd.star(this.count);
      }
      Fx.burst(p.x,p.y,hit?18:8,y>900?['#93f3ed','#ffe9a9','#fefbf2']:['#ffd564','#fff5dc','#ff9c3d'],135);
    },
    move(p) {
      if (this.touch!==p) return;
      this.last=T; this.look={x:(p.x-this.x)/this.z, y:(p.y-this.y)/this.z};
    },
    cancel(p) { if (this.touch===p) this.touch=null; },
    up(p) { this.cancel(p); }
  };
})();
