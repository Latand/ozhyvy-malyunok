/* Keep the draft separate from the palette until the green tick. Work in
   HSL so a small step changes just one channel, without rounding the others. */
function shadeChannels(colour) {
  const [r,g,b]=rgb(colour).map(v=>v/255), hi=Math.max(r,g,b), lo=Math.min(r,g,b);
  const d=hi-lo, l=(hi+lo)/2;
  if (!d) return { h:0, s:0, l };
  const h=hi===r ? (g-b)/d : hi===g ? 2+(b-r)/d : 4+(r-g)/d;
  return { h:(h+6)%6/6, s:clamp(d/(1-Math.abs(2*l-1)),0,1), l };
}
function shadeHex({h,s,l}) {
  const a=s*Math.min(l,1-l);
  return hex([0,8,4].map(n=>{
    const k=(n+h*12)%12;
    return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)));
  }));
}
const shadeRows=[
  { key:'l', label:['Яскравість','Lightness'], step:.02 },
  { key:'s', label:['Насиченість','Colour strength'], step:.03 },
  { key:'h', label:['Тон','Hue'], step:3/360 }
];
const shadeTools = {
  // A second tap is different from dragging the active colour onto the sheet.
  colourSlot(i) {
    if(this.rub || this.sel===null || this.mode==='dark' && this.stage<2) return false;
    return i>9 ? this.sel===9 && this.last[i-10]===this.cust : this.sel===i;
  },
  openColours(all) {
    const base=CO(this.hue()), draft=shadeChannels(base);
    this.pan={ t:T, all, base, draft, centre:draft.l, colour:base };
    this.touched=T; this.qkey=''; this.btns=[]; Snd.pop(3);
  },
  panel() {
    const w=Math.min(W-18,464), h=Math.min(H-16,484), wide=W>=w+300;
    const x=wide?14:(W-w)/2, y=(H-h)/2, cx=x+w/2;
    const small=h<405, head=clamp(h*.173,54,80), tab=small?40:48;
    const left=x+14,right=x+w-14,top=y+head+tab+6,mid=y+head/2;
    const room=y+h-top-10, lane=room/4, labels=lane>=46;
    const a=left+48,b=right-48;
    const step=(right-left)/7;
    const skinH=Math.min(lane,74), skinW=(right-left)/8;
    return {w,h,x,y,cx,wide,left,right,top,mid,head,tab,small,room,lane,a,b,step,
      labels, swatchY:top+lane/2, rowY:i=>top+lane*(i+1.5)+(labels?7:0),
      skinH,skinW,skinY:top+skinH*.58,fx:left,fy:top+skinH+4,fw:right-left,fh:room-skinH-6};
  },
  // Keep the row steady while trying neighbouring shades. Shift the row
  // towards the available range near black and white instead of clipping it.
  neighbours() {
    const p=this.pan, l=p.centre;
    const before=Math.min(3,Math.floor(l/.065)),after=Math.min(3,Math.floor((1-l)/.065));
    const at=before<3 ? before : 6-after;
    return Array.from({length:7},(_,i)=>({...p.draft,l:clamp(l+(i-at)*.065,0,1)}));
  },
  spectrum(u,v) {
    const l=.97-.93*clamp(v,0,1);
    return u>.90 ? shadeHex({h:0,s:0,l:1-clamp(v,0,1)}) : shadeHex({h:clamp(u/.90,0,1),s:.94,l});
  },
  colourTarget(x,y) {
    const q=this.panel(), p=this.pan;
    if (x<q.x || x>q.x+q.w || y<q.y || y>q.y+q.h) return 'cancel';
    if (y<q.y+q.head) {
      if (x<q.left+41) return 'cancel';
      if (x>q.right-48) return 'accept';
      if (Math.abs(x-(q.cx-44))<=35) return 'reset';
      return null;
    }
    if(y<q.top-3) return x<q.cx?'shades':'all';
    if(x<q.left-5 || x>q.right+5) return null;
    if(p.all) return y<q.fy?'skin':'spectrum';
    const row=Math.floor((y-q.top)/q.lane)-1;
    if (row<0) return 'neighbour';
    if (row>=3) return null;
    return (x<q.a-13?'minus':x>q.b+13?'plus':'slider')+row;
  },
  colourDown(p) {
    if(!p.alone){p.dead=1;return;}
    const pan=this.pan;
    p.editor=pan; p.target=this.colourTarget(p.x,p.y);
    p.before={...pan.draft}; p.mark=pan.mark;
    if(p.target?.startsWith('slider')){
      // A finger rarely lands on the exact centre of the thumb.
      const q=this.panel(), key=shadeRows[Number(p.target.slice(-1))].key;
      const offset=q.a+pan.draft[key]*(q.b-q.a)-p.x;
      p.offset=Math.abs(offset)<=13 ? offset : 0;
    }
    this.adjust(p);
  },
  adjust(p) {
    const pan=this.pan, id=p.target;
    if (!id || !pan || pan!==p.editor) return;
    const q=this.panel(), x=p.x, y=p.y;
    if (id==='neighbour') {
      pan.draft=this.neighbours()[clamp(Math.floor((x-q.left)/q.step),0,6)];
    } else if (id==='spectrum') {
      const u=clamp((x-q.fx)/q.fw,0,1),v=clamp((y-q.fy)/q.fh,0,1);
      pan.draft=shadeChannels(this.spectrum(u,v)); pan.mark={u,v};
    } else if (id==='skin') {
      pan.draft=shadeChannels(SKIN[clamp(Math.floor((x-q.left)/q.skinW),0,7)]);
    } else if (id.startsWith('slider')) {
      const row=shadeRows[Number(id.slice(-1))];
      pan.draft[row.key]=clamp((x+p.offset-q.a)/(q.b-q.a),0,1);
    } else return;
    if(id!=='spectrum')pan.mark=null;
    pan.colour=shadeHex(pan.draft); this.touched=T;
  },
  colourUp(p,cancel) {
    const pan=this.pan, id=p.target;
    if(!pan || pan!==p.editor)return;
    if(cancel || !p.alone) {
      pan.draft=p.before; pan.mark=p.mark; pan.colour=shadeHex(pan.draft);return;
    }
    this.adjust(p);
    if (id==='spectrum' || id==='skin' || id==='slider0') pan.centre=pan.draft.l;
    if(!id || id!==this.colourTarget(p.x,p.y))return;
    if (id==='cancel' || id==='accept') {
      this.qkey=''; this.touched=T;
      if(id==='accept' && (pan.colour!==pan.base || this.sel===null || this.rub)) this.choose(pan.colour);
      else this.pan=null;
      return;
    }
    if (id==='all' || id==='shades') pan.all=id==='all';
    if (id==='reset') { pan.draft=shadeChannels(pan.base);pan.centre=pan.draft.l;pan.mark=null; }
    if (id.startsWith('plus') || id.startsWith('minus')) {
      const {key,step}=shadeRows[Number(id.slice(-1))];
      const v=pan.draft[key]+(id.startsWith('plus')?step:-step);
      pan.draft[key]=key==='h' ? (v+1)%1 : clamp(v,0,1);
      if(key==='l') pan.centre=pan.draft.l;
      pan.mark=null;
    }
    pan.colour=shadeHex(pan.draft); this.touched=T;
  },
  drawPanel(c) {
    const q=this.panel(), p=this.pan, mid=q.cx, r=q.head*.35;
    c.save();
    // On a tablet the picture stays visible, with its actual paint colours.
    c.beginPath();c.rect(0,0,W,H);
    if(q.wide) c.rect(this.P.x,this.P.y,this.P.w,this.P.h);
    c.fillStyle='rgba(40,23,72,.46)';c.fill('evenodd');
    rbox(c,q.x-3,q.y-3,q.w+6,q.h+8,26);c.fillStyle='#32155e38';c.fill();
    rbox(c,q.x,q.y,q.w,q.h,23);c.fillStyle='#fffdf9';c.fill();
    const sample=(x,colour,now)=>{
      disc(c,x,q.mid,r+3,now?'#7951cf':'#d4cce9');disc(c,x,q.mid,r+1,'#fff');
      disc(c,x,q.mid,r-1,colour);
      if (this.stage===2 && this.pat) {
        c.save(); c.clip(); c.beginPath(); c.rect(x,q.mid-r,r,r*2);c.clip();
        const tile=patternTile(this.pat,colour);
        for(const dy of [-2.5,-.5]) c.drawImage(tile,x-r,q.mid+r*dy,r*2,r*2);
        c.restore();
      }
    };
    sample(mid-44,p.base,false);sample(mid+44,p.colour,true);
    c.lineJoin=c.lineCap='round';
    c.strokeStyle='#8b73bf';c.lineWidth=3.5;c.beginPath();c.moveTo(mid-9,q.mid);c.lineTo(mid+9,q.mid);
    c.moveTo(mid+3,q.mid-6);c.lineTo(mid+9,q.mid);c.lineTo(mid+3,q.mid+6);c.stroke();
    roundBtn(c,q.left+20,q.mid,38,'x',false,'#ede7fa');
    const ok=q.right-23;
    disc(c,ok,q.mid+2,22,'#128965');disc(c,ok,q.mid,22,'#1fbb83');
    c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(ok-10,q.mid);c.lineTo(ok-3,q.mid+7);c.lineTo(ok+11,q.mid-8);c.stroke();
    const top=q.y+q.head, w=(q.right-q.left)/2;
    rbox(c,q.left,top,2*w,q.tab,15);c.fillStyle='#eee9fb';c.fill();
    rbox(c,q.left+(p.all?w:0)+3,top+3,w-6,q.tab-6,12);c.fillStyle='#7250ca';c.fill();
    for(const [i,title] of tr(['Відтінки','Усі кольори'],['Shades','All colours']).entries())
      word(c,title,q.left+w*(i+.5),top+q.tab/2,q.small?16:19,!!i===p.all?'#fff':'#573e8c','center',w-12);
    if(p.all)this.drawSpectrum(c,q);else this.drawShades(c,q);
    c.restore();
  },
  shadeDisc(c,x,y,r,colour) {
    const on=this.pan.colour===colour;
    disc(c,x,y,r+(on?4:1),on?'#7045c7':'#ddd8e6');
    if(on)disc(c,x,y,r+1.5,'#fff');
    disc(c,x,y,r,colour);
  },
  drawShades(c,q) {
    const p=this.pan;
    this.neighbours().forEach((v,i)=>this.shadeDisc(c,q.left+(i+.5)*q.step,q.swatchY,Math.min(q.step*.39,q.lane*.34,23),shadeHex(v)));
    shadeRows.forEach(({key,label},i)=>{
      const y=q.rowY(i), h=Math.min(24,q.lane*.34);
      if(q.labels)word(c,tr(...label),q.cx,y-h/2-14,q.small?13:15,'#523785','center',q.b-q.a);
      const ramp=c.createLinearGradient(q.a,0,q.b,0);
      for(let j=0;j<=12;j++){
        const step=j/12;
        ramp.addColorStop(step,shadeHex(key==='h'?{h:step,s:.93,l:.58}:{...p.draft,[key]:step}));
      }
      rbox(c,q.a,y-h/2,q.b-q.a,h,h/2);c.fillStyle=ramp;c.fill();
      c.lineWidth=1;c.strokeStyle='#49366e40';c.stroke();
      const x=q.a+(q.b-q.a)*p.draft[key], r=h/2+4;
      disc(c,x,y,r+1,'#452478');disc(c,x,y,r,'#fff');disc(c,x,y,r-3,p.colour);
      for(const side of [-1,1]){
        const u=side<0?q.left+17:q.right-17;
        disc(c,u,y,Math.min(18,q.lane*.41),'#eee8fb');
        c.lineWidth=3.5;c.strokeStyle='#6942bc';c.beginPath();c.moveTo(u-7,y);c.lineTo(u+7,y);
        if(side>0){c.moveTo(u,y-7);c.lineTo(u,y+7);}c.stroke();
      }
    });
  },
  drawSpectrum(c,q) {
    const p=this.pan;
    const rad=Math.min(q.skinW*.39,q.skinH*.32);
    SKIN.forEach((v,i)=>this.shadeDisc(c,q.left+q.skinW*(i+.5),q.skinY,rad,v));
    // HSL is linear between the six primaries at L=.5. Tint the top
    // with white and the bottom with black to match spectrum(u,v).
    const {fx:x,fy:y,fw:w,fh:h}=q, divide=x+.9*w;
    const hues=c.createLinearGradient(x,0,divide,0);
    for(let i=0;i<=6;i++)hues.addColorStop(i/6,shadeHex({h:i/6,s:.94,l:.5}));
    const mid=y+h*.47/.93, light=c.createLinearGradient(0,y,0,mid), shadow=c.createLinearGradient(0,mid,0,y+h);
    light.addColorStop(0,'rgba(255,255,255,.94)');light.addColorStop(1,'rgba(255,255,255,0)');
    shadow.addColorStop(0,'rgba(0,0,0,0)');shadow.addColorStop(1,'rgba(0,0,0,.92)');
    const grey=c.createLinearGradient(0,y,0,y+h);
    grey.addColorStop(0,'#fff');grey.addColorStop(1,'#000');
    c.save();rbox(c,x,y,w,h,13);c.clip();
    c.fillStyle=hues;c.fillRect(x,y,w,h);
    c.fillStyle=light;c.fillRect(x,y,w,mid-y);
    c.fillStyle=shadow;c.fillRect(x,mid,w,y+h-mid);
    c.fillStyle=grey;c.fillRect(divide,y,.1*w,h);c.restore();
    if(p.mark) {
      const x=q.fx+p.mark.u*q.fw,y=q.fy+p.mark.v*q.fh;
      disc(c,x,y,12,'#4e2a83');disc(c,x,y,11,'#fff');disc(c,x,y,8,p.colour);
    }
  },
};
