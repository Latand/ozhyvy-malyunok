/* A failed bucket tap is a chance to show the opening. Only analyse hand
   outlines. Keep a small barrier grid; no canvas reads on the input path. */
function openingAt(pg,x,y) {
  const n=GN, len=n*n, wall=pg.barrier;
  if (!wall || x<0 || y<0 || x>=1000 || y>=1000) return null;
  const edge=i => i<n || i>=len-n || i%n===0 || i%n===n-1;
  const origin=Math.floor(y/4)*n+Math.floor(x/4);
  if (wall[origin] || edge(origin)) return null;
  // Distance from each free pixel to the nearest stroke.
  const d=new Uint16Array(len);
  for (let i=0;i<len;i++) if (!wall[i]) {
    d[i]=Math.min(255,i%n ? d[i-1]+1 : 255,i>=n ? d[i-n]+1 : 255);
  }
  for (let i=len-1;i>=0;i--) if (d[i]) d[i]=Math.min(d[i],i%n<n-1 ? d[i+1]+1 : 255,i<len-n ? d[i+n]+1 : 255);
  let start=origin;
  for(let k=0;k<6 && !edge(start);k++) {
    const p=start;
    for(const j of [p-1,p+1,p-n,p+n]) if (d[j]>d[start]) start=j;
    if(p===start)break;
  }
  if(edge(start) || d[start]<3) return null;
  const q=new Int32Array(len), parent=new Int32Array(len), seen=new Uint8Array(len);
  let size=0, exit=-1;
  function explore(limit) {
    let h=0; size=1; q[0]=start; seen.fill(0); seen[start]=1; parent[start]=-1;
    const visit=(j,i)=>{if(!seen[j] && d[j]>=limit){parent[j]=i;seen[j]=1;q[size++]=j;}};
    while(h<size) {
      const i=q[h++];
      if(edge(i))return i;
      visit(i-1,i);visit(i+1,i);visit(i-n,i);visit(i+n,i);
    }
    return -1;
  }
  // Find a narrow way out, not the nearest pair of endpoints elsewhere on
  // the picture. A tap on the open sheet should not suggest a bogus repair.
  let lo=1,hi=Math.min(d[start]-1,23);
  if (hi<2 || explore(hi)!==-1 || size<16) return null;
  while(hi-lo>1) {
    const mid=(lo+hi)>>1;
    if (explore(mid)<0) hi=mid; else lo=mid;
  }
  exit=explore(lo); if(exit<0)return null;
  const path=[];
  for(let i=exit;i>=0;i=parent[i])path.push(i);
  let j=path.length-1;
  while(j>=0 && d[path[j]]!==lo)j--;
  if(j<1 || j>=path.length-2)return null;
  const neck=path[j], cx=neck%n, cy=Math.floor(neck/n);
  // A valid opening has ink on opposite sides.
  const hit=(dx,dy)=>{
    for(let h=1;h<=lo*2+3;h++){
      const u=cx+Math.round(dx*h),v=cy+Math.round(dy*h);
      if(u<0||v<0||u>=n||v>=n)break;
      if(wall[v*n+u])return [u*4+2,v*4+2,h];
    }
  };
  let ends, width=Infinity;
  for(let k=0;k<24;k++){
    const a=k*Math.PI/24, u=Math.cos(a),v=Math.sin(a);
    const l=hit(u,v),r=hit(-u,-v);
    if(l&&r&&l[2]+r[2]<width){width=l[2]+r[2];ends=[l,r];}
  }
  if(!ends || width>46) return null;
  // Keep the preview close to the neck. Follow the escape path with a
  // soft, tapered brush narrow enough to stay between the nearest walls.
  const trail=[];
  if(width>12) for(let i=Math.max(0,j-25); i<Math.min(path.length,j+45); i++) {
    const p=path[i], radius=Math.min(16,d[p]*.64,(i-j+26)*.7,(j+46-i)*.65);
    trail.push([p%n+.5,Math.floor(p/n)+.5,radius]);
  }
  return { ends, large:width>12, trail };
}

// A broad U-shaped stroke can have no bottleneck. Consider the two actual
// tips only when closing them would enclose the tap. Bound work on big pages.
function openStrokeAt(sh,x,y) {
  const wall=sh.pg.barrier;
  if(!wall || x<0 || y<0 || x>=1000 || y>=1000) return null;
  const blocked=(u,v)=>wall[Math.floor(v/4)*GN+Math.floor(u/4)];
  if(blocked(x,y))return null;
  for(let i=sh.ops.length-1;i>=0 && i>=sh.ops.length-32;i--){
    const o=sh.ops[i], p=o.p;
    if(o.e && !o.z)break;
    if(!(o.learn>=3) || !p || p.length<8 || o.g || o.m)continue;
    const a=p[0],b=p[1],u=p[p.length-2],v=p[p.length-1];
    const dx=u-a,dy=v-b,w=Math.hypot(dx,dy),mx=(a+u)/2,my=(b+v)/2;
    if(w-o.w<8 || w>215 || !blocked(a,b) || !blocked(u,v))continue;
    if([.33,.5,.67].some(t=>blocked(a+dx*t,b+dy*t)))continue;
    const line=[], step=2*Math.ceil(p.length/512);
    for(let j=0;j<p.length-2;j+=step)line.push([p[j],p[j+1]]);
    line.push([u,v]);
    if(!inPoly([{z:1,p:line}],[x,y]))continue;
    const trail=[], r=Math.min(12,(w-o.w)/12);
    for(let k=-18;k<=18;k++){
      const X=mx/4-k*dy/w,Y=my/4+k*dx/w;
      if(blocked(X*4,Y*4))continue;
      trail.push([X,Y,Math.min(r,19-Math.abs(k))]);
    }
    return {ends:[[a,b],[u,v]],large:w-o.w>48,trail};
  }
}

const spillTools={
  warnOpening(x,y) {
    this.stopWarning();
    const sh=this.sh, hint=openingAt(sh.pg,x,y) || openStrokeAt(sh,x,y);
    if(!hint)return false;
    hint.until=T+4.2; hint.sheet=sh;
    if(hint.large) {
      // Preview only. Tint the connected paper near the escape route. Never
      // change a stroke, the paint layer or the undo stack.
      const cv=hint.tint=newCanvas(GN,GN), c=cv.getContext('2d');
      for(const [u,v,r] of hint.trail) disc(c,u,v,r,CO(this.hue()));
    }
    this.spill=hint;this.qkey='';this.touched=T; return true;
  },
  stopWarning(){
    if(this.spill){ free(this.spill.tint);this.spill=null;this.qkey=''; }
  },
  warning(c){
    const h=this.spill;if(!h)return;
    if(T>=h.until || h.sheet!==this.sh || this.pan || this.menu){this.stopWarning();return;}
    const p=this.P, u=this.u;
    c.save();c.beginPath();c.rect(p.x,p.y,p.w,p.h);c.clip();
    c.globalAlpha=clamp((h.until-T)*3,0,1);
    const pulse=(1+Math.sin(T*7))/2;
    if(h.tint){c.save();c.globalAlpha*=.16+pulse*.2;c.drawImage(h.tint,this.ox,this.oy,1000*u,1000*u);c.restore();}
    const [a,b]=h.ends;
    const at=t=>[this.ox+(a[0]+t*(b[0]-a[0]))*u,this.oy+(a[1]+t*(b[1]-a[1]))*u];
    for(const t of [0,1]){
      const [x,y]=at(t);
      disc(c,x,y,7+3*pulse,'#fff'); disc(c,x,y,5+3*pulse,'#ff5477');disc(c,x,y,2+pulse,'#ffe138');
    }
    disc(c,...at((T*1.3)%1),3.5,'#ffba24');
    c.restore();
    // Return to the actual outline in one tap when no paint is at risk.
    if(this.sh.ops.at(-1)?.k>=3) {
      const [mx,my]=at(.5), x=clamp(mx,p.x+28,p.x+p.w-28);
      const y=clamp(my+(my>p.y+p.h/2?-55:55),p.y+29,p.y+p.h-28);
      const pen={x,y,id:'mend',r:25,q:1,tap:()=>{
        const prev=this.spill; this.stopWarning(); this.undo();
        if(prev && !this.sh.pg) this.spill={ends:prev.ends,until:T+4,sheet:this.sh};
      }};
      roundBtn(c,x,y,44,'pen',false,'#ff637e');this.btns.unshift(pen);
    }
  }
};
