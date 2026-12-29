/* Nine swatches, including a plain marker, shared by the brush and bucket. */
const patternTools = {
  selectPattern(id) {
    this.menu = false;
    this.pat = id; this.br = 0; this.rub = this.dragPaper = false;
    if (this.sel === null) this.sel = 6;
    this.qkey = ''; this.touched = T;
    this.prefs(); Snd.pop(id);
  },
  // The unselected icon shows a few examples. Once selected, show the
  // actual repeat and hue so a child can tell what the next touch will do.
  patternButton(c,x,y,q,down) {
    const s = q*(down ? .92 : 1);
    c.save(); c.translate(x,y);
    disc(c,0,s*.045,s/2,'rgba(40,20,60,.28)');
    disc(c,0,0,s/2,'#fff');
    if (this.pat) {
      disc(c,0,0,s*.47);
      c.strokeStyle='#6138ce'; c.lineWidth=s*.06; c.stroke();
      disc(c,0,0,s*.39); c.clip();
      c.drawImage(patternTile(this.pat,this.hue()),-s*.39,-s*.39,s*.78,s*.78);
    } else {
      c.scale(s/100,s/100);
      c.translate(-15,-14); heartPath(c,13); c.fillStyle='#ee438c'; c.fill();
      c.translate(30,0); starPath(c,15); c.fillStyle='#ffac16'; c.fill();
      c.translate(-30,29); c.fillStyle='#7150ce';
      for(const i of [-1,1])for(const j of [-1,1])disc(c,6*i,6*j,4.8,'#7150ce');
      c.translate(30,0); c.rotate(-.72);
      for (const v of [-1,0,1]) {rbox(c,v*8-3,-10,6,20,3);c.fillStyle='#17b5bc';c.fill();}
    }
    c.restore();
  },
  swatches(c) {
    const swatchNames = tr(
      ['Без узору','Горошок','Смужки','Сердечка','Зірочки','Квіти','Хвилі','Клітинка','Ромбики'],
      ['Plain','Dots','Stripes','Hearts','Stars','Flowers','Waves','Checks','Diamonds']
    );
    const tight=H<420, gap=tight ? 7 : 10, head=tight ? 44 : 57;
    const w=Math.min(540,W-20,H*1.35), h=Math.min(H-16,w*.89+head);
    const x=(W-w)/2,y=(H-h)/2, cw=(w-28-2*gap)/3, ch=(h-head-14-2*gap)/3;
    const label=Math.min(19,ch*.22), hue=this.hue();
    c.save(); c.fillStyle='rgba(40,23,72,.66)';c.fillRect(0,0,W,H);
    rbox(c,x,y,w,h,24);c.fillStyle='#fffdf8';c.fill();
    word(c,tr('Візерунки','Patterns'),W/2,y+head/2,tight?21:26,'#482681','center',w-100);
    const close={id:'x',x:x+w-27,y:y+head/2,r:21,q:1,tap:()=>{this.menu=false;this.qkey='';}};
    roundBtn(c,close.x,close.y,35,'x',false);
    this.btns=[close];
    for(let i=0;i<=PATTERNS.length;i++) {
      const a=x+14+i%3*(cw+gap),b=y+head+Math.floor(i/3)*(ch+gap);
      const on=i===this.pat, sw=cw-12, sh=ch-15-label;
      rbox(c,a,b,cw,ch,15);c.fillStyle=on?'#e6daff':'#f1edfa';c.fill();
      if(on){c.strokeStyle='#7042cd';c.lineWidth=3;c.stroke();}
      c.save();rbox(c,a+6,b+6,sw,sh,10);c.clip();
      if(i) {
        const scale=Math.min(sw/119,sh/90);
        c.translate(a+cw/2,b+6+sh/2);c.scale(scale,scale);
        c.fillStyle=patternPaint(c,i,hue);
        c.fillRect(-sw/scale/2,-sh/scale/2,sw/scale,sh/scale);
      } else {c.fillStyle=CO(hue);c.fillRect(a+6,b+6,sw,sh);}
      c.restore();
      if(on){
        const X=a+cw-15,Y=b+15;
        disc(c,X,Y,11,'#fff');disc(c,X,Y,9,'#7042cd');
        c.strokeStyle='#fff';c.lineWidth=2.6;c.lineCap=c.lineJoin='round';
        c.beginPath();c.moveTo(X-4,Y);c.lineTo(X-1,Y+3);c.lineTo(X+5,Y-3);c.stroke();
      }
      word(c,swatchNames[i],a+cw/2,b+ch-4-label/2,label,'#482681','center',cw-8);
      this.btns.push({id:'pattern'+i,x:a+cw/2,y:b+ch/2,r:Math.hypot(cw,ch)/2,w:cw,h:ch,q:1,tap:()=>this.selectPattern(i)});
    }
    c.restore();
  },
};
