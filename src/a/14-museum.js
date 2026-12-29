/* Find the painting from a detail. The choices are the originals. On success
   hang the child's own version beside the painting, at the same scale. */
const MuseumPlay = (() => {
  const blue='#302655', gold='#ffce53';
  const works = {
    a_starry: {
      get title() { return tr('Зоряна ніч','The Starry Night'); },
      get by() { return tr('Вінсент ван Гог','Vincent van Gogh'); },
      year:'1889',
      get tip() { return tr('Бачиш, як небо закручується у хвилі?','See how the sky swirls like waves?'); },
      palette:[[.92,.17],[.65,.27],[.5,.3],[.2,.52],[.72,.65]], details:[[.51,.33],[.84,.19],[.22,.58]]
    },
    a_sunflowers: {
      get title() { return tr('Соняшники','Sunflowers'); },
      get by() { return tr('Вінсент ван Гог','Vincent van Gogh'); },
      year:'1888',
      get tip() { return tr('Скільки відтінків жовтого ти бачиш?','How many shades of yellow can you see?'); },
      palette:[[.09,.08],[.65,.44],[.36,.88],[.52,.28],[.28,.56]], details:[[.54,.41],[.5,.81],[.26,.28]]
    },
    a_pearl: {
      get title() { return tr('Дівчина з перловою сережкою','Girl with a Pearl Earring'); },
      get by() { return tr('Ян Вермер','Johannes Vermeer'); },
      get year() { return tr('близько 1665','about 1665'); },
      get tip() { return tr('Знайди білий відблиск на сережці.','Find the white glint on the pearl.'); },
      palette:[[.07,.65],[.58,.29],[.38,.45],[.75,.25],[.58,.55]], details:[[.58,.54],[.55,.27],[.42,.4]]
    },
    a_mona: {
      get title() { return tr('Мона Ліза','Mona Lisa'); },
      get by() { return tr('Леонардо да Вінчі','Leonardo da Vinci'); },
      get year() { return tr('бл. 1503–1519','about 1503–1519'); },
      get tip() { return tr('Знайди звивисту дорогу ліворуч.','Find the winding road on the left.'); },
      palette:[[.65,.06],[.28,.37],[.45,.23],[.57,.33],[.78,.84]], details:[[.46,.29],[.49,.79],[.28,.42]]
    }
  };
  const ids = Object.keys(works);
  // Decode only on demand. The vector also serves as a fallback while decoding.
  function original(id) {
    const a = works[id];
    if (!a.im && self.Image) { a.im=new self.Image(); a.im.src=museumJPEG[id]; }
    if (a.im && a.im.complete && a.im.width>0) return a.im;
    return a.fallback || (a.fallback=painting(id,null));
  }
  function painting(id,own) {
    const sp=sprite(id,.61,own,null,0), {x0,y0}=sp.box;
    const cv=newCanvas(Math.ceil(sp.w*sp.k),Math.ceil(sp.h*sp.k)), c=cv.getContext('2d');
    c.fillStyle=PAPER; c.fillRect(0,0,cv.width,cv.height);
    c.drawImage(sp.cv,-(x0+PAD)*sp.k,-(y0+PAD)*sp.k);
    free(sp.cv); return cv;
  }
  function frame(c,im,x,y,w,h,mark='#ffca64',detail) {
    const s=detail ? Math.min(im.width,im.height)*detail[2] : 0;
    const sx=detail ? clamp(detail[0]*im.width-s/2,0,im.width-s) : 0;
    const sy=detail ? clamp(detail[1]*im.height-s/2,0,im.height-s) : 0;
    const sw=s||im.width, sh=s||im.height, k=Math.min(w/sw,h/sh);
    w=k*sw; h=k*sh; x-=w/2; y-=h/2;
    c.fillStyle='#170d3636'; c.fillRect(x-6,y-1,w+12,h+11);
    c.fillStyle=mark; c.fillRect(x-6,y-6,w+12,h+12);
    c.fillStyle='#fff3d0'; c.fillRect(x-2,y-2,w+4,h+4);
    c.drawImage(im,sx,sy,sw,sh,x,y,w,h);
    return {im,x,y,w,h};
  }
  function artist(c,a,y,size,maxWidth) {
    // The embedded handwriting font has no digits.
    c.save(); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#fff';
    c.font='bold '+size+'px "Arial","DejaVu Sans",sans-serif';
    c.fillText(a.by+' · '+a.year,W/2,y,maxWidth); c.restore();
  }
  function pigment(im,u,v) {
    const px=pixel(im,clamp(Math.floor(u*im.width),0,im.width-1),clamp(Math.floor(v*im.height),0,im.height-1));
    return hex([px[0],px[1],px[2]]);
  }
  function label(c,a,y) {
    word(c,a.title,W/2,y,clamp(W*.06,22,34),'#ffdc73','center',W-36);
    artist(c,a,y+(W<520?29:35),W<520?16:19,W-30);
  }
  function shuffle(ar) {
    for (let j=ar.length-1;j>0;j--) { const i=Math.floor(Math.random()*(j+1)); [ar[i],ar[j]]=[ar[j],ar[i]]; }
    return ar;
  }
  return {
    works,
    sample(draw,p) {
      const q=draw.reference;
      if (!q) return;
      const u=(p.x-q.x)/q.w,v=(p.y-q.y)/q.h;
      if (u>=0 && u<=1 && v>=0 && v<=1) draw.choose(pigment(q.im,u,v));
    },
    show(c,draw) {
      const a=works[draw.id], im=original(draw.id), wide=H<490 && W>H*1.25;
      c.fillStyle='rgba(31,20,63,.96)'; c.fillRect(0,0,W,H);
      const side=wide?W*.55:0, x=wide?side/2:W/2, y=wide?H/2:H/2-65;
      const q=draw.reference=frame(c,im,x,y,(wide?side:W)-55,wide?H-52:H-245);
      const yy=wide?H/2-52:q.y+q.h+44, mid=wide?(side+W)/2:W/2;
      c.save(); c.translate(mid-W/2,0);
      if (wide) {
        word(c,a.title,W/2,yy,25,'#ffdc73','center',W-side-30);
        artist(c,a,yy+31,16,W-side-25);
      } else label(c,a,yy);
      word(c,tr('Торкнися кольору на картині','Tap a colour in the painting'),W/2,yy+73,17,'#e4dbff','center',W-side-37);
      c.restore();
      const close=xBtn(); close.tap=()=>{draw.menu=false; draw.qkey='';};
      draw.btns=[close]; drawX(c,close);
      const gap=Math.min((W-side-32)/5,59);
      if (a.sampled!==im) { a.samples=a.palette.map(([u,v])=>pigment(im,u,v)); a.sampled=im; }
      a.samples.forEach((colour,i)=>{
        const x=mid+gap*(i-2), y=yy+116, r=Math.min(gap*.4,21);
        disc(c,x,y,r+2,'#fff');disc(c,x,y,r,colour);
        draw.btns.push({id:'pigment'+i,x,y,r:gap*.49,tap:()=>{draw.choose(colour);close.tap();}});
      });
    },
    enter() {
      this.order=[this.id,...shuffle(ids.filter(k=>k!==this.id))]; this.turn=0;
      this.startRound();
    },
    startRound() {
      this.target=this.order[this.turn%this.order.length];
      this.options=shuffle([this.target,...shuffle(ids.filter(k=>k!==this.target)).slice(0,3)]); this.options.forEach(original);
      const pts=works[this.target].details;
      this.focus=pts[Math.floor(Math.random()*pts.length)];
      this.misses=new Set(); this.answered=false; this.begin=T; this.shake=-2;
      free(this.mine); this.mine=null;
    },
    leave() { free(this.mine); this.mine=null; },
    choose(id,x,y) {
      if (this.answered || this.misses.has(id)) return;
      if (id!==this.target) {
        this.misses.add(id); this.shake=T; this.wrong=id; Snd.pop(1); return;
      }
      this.answered=true; this.won=T;
      const own=mineOf(id); this.own=!!own;
      this.mine=painting(id,own); Snd.win();
      Fx.burst(x,y,24); if (this.turn%this.order.length===this.order.length-1) Fx.rain(W);
    },
    down(){},move(){},up(){},cancel(){},
    draw(c,dt) {
      const small=W<580, side=H<510 && W>H*1.22, narrow=W<H*.86;
      const grad=c.createLinearGradient(0,0,0,H);
      grad.addColorStop(0,'#38296b');grad.addColorStop(1,'#1d1a40'); c.fillStyle=grad; c.fillRect(0,0,W,H);
      this.btns=[xBtn()];
      const a=works[this.target], im=original(this.target);
      const head=side?58:78, available=H-head;
      if (!this.answered) {
        const cols=side||narrow||W<545 ? 2 : 4;
        const split=side ? Math.min(W*.45,H*1.3) : 0, left=side?split/2:W/2;
        const bottom=side ? H : head+available*(cols===2 ? .40 : .57);
        const d=Math.min(bottom-head-33,(side?split:W)*.72,370);
        word(c,tr('З якої це картини?','Which painting?'),left,head*.52,small?22:28,'#fff','center',side?split-24:W-140);
        frame(c,im,left,(head+bottom)/2-4,d,d,gold,[...this.focus,.35+.13*this.misses.size]);
        const x0=split+8, y0=side?36:bottom+6;
        const cw=(W-x0-(side?72:8))/cols, ch=(H-y0-12)/(4/cols);
        this.options.forEach((id,i) => {
          const x=x0+cw*(i%cols+.5), y=y0+ch*(Math.floor(i/cols)+.5);
          const missed=this.misses.has(id), t=T-this.shake;
          const shake=this.wrong===id && t<.35 ? 5*Math.sin(50*t) : 0;
          const k=pressed===x+','+y ? .94 : 1;
          c.save(); c.translate(x+shake,y); c.scale(k,k); if(missed)c.globalAlpha=.33;
          rbox(c,6-cw/2,6-ch/2,cw-12,ch-12,18);
          c.fillStyle=PAPER; c.fill();
          frame(c,original(id),0,0,Math.max(20,cw-42),Math.max(20,ch-42),'#d9914b');
          c.restore();
          if (!missed) this.btns.push({id,x,y,w:cw-7,h:ch-7,r:Math.max(cw,ch)/2,tap:()=>this.choose(id,x,y)});
        });
      } else {
        const short=H<470, topLabel=short?22:45;
        const bottom=H-(short?87:122), start=topLabel+(short?62:84), h=bottom-start;
        c.save(); c.translate(0,(1-ease((T-this.won)*3))*16);
        const cw=Math.min(W*.46,480,Math.max(155,(h-54)*im.width/im.height+85));
        const stacked=narrow && H>630;
        for(let j=0;j<2;j++) {
          const x=stacked?W/2:W/2+(j-.5)*cw, y=stacked?start+h*(.25+j*.5):start+h/2;
          const height=stacked?h/2:h;
          frame(c,j?this.mine:im,x,y-18,(stacked?W:cw)-30,height-54,j?'#b8a0ff':gold);
          const caption=j ? (this.own ? tr('Твоя картина','Your painting') : tr('Розмальовка','Colouring page')) : tr('Оригінал','Original');
          word(c,caption,x,y+height/2-14,small?16:19,'#fff','center',cw-6);
        }
        c.restore();
        // A long title can use the space on the left of the close button.
        const close=this.btns[0], right=close.x-close.r-4, size=small?23:30;
        c.font='700 '+size+'px '+FONT;
        const width=Math.min(right-10,c.measureText(a.title).width);
        word(c,a.title,Math.min(W/2,right-width/2),topLabel,size,'#ffdb6f','center',right-10);
        artist(c,a,topLabel+32,small?16:19,W-(small?44:120));
        word(c,a.tip,W/2,bottom+(short?10:22),small?17:21,'#fff','center',W-26);
        const x=W/2,y=H-(short?36:46), b=short?47:58;
        disc(c,x,y+3,b*.51,'#160f30'); disc(c,x,y,b*.5,gold);
        c.strokeStyle=blue;c.lineCap=c.lineJoin='round';c.lineWidth=5;
        c.beginPath();c.moveTo(x-11,y);c.lineTo(x+11,y);c.moveTo(x+2,y-10);c.lineTo(x+12,y);c.lineTo(x+2,y+10);c.stroke();
        this.btns.push({id:'next',x,y,r:b*.6,tap:()=>{Snd.pop(6);this.turn++;this.startRound();}});
      }
      Fx.draw(c,dt); drawX(c,this.btns[0]);
    }
  };
})();
