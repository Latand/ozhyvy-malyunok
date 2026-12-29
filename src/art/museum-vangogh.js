/* Two studies after Vincent van Gogh. The broad silhouettes make the pages.
   Short loaded strokes and seeds are separate from the boundaries of the fills. */
{
  const {cos, sin, PI, atan2} = Math, tau = PI*2;
  let seed = 1889;
  const r = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function study(id,name,x0,y0,x1,y1,w,h) {
    const parts=[], m=(1000-w)/2, n=(1000-h)/2;
    const X = x => Math.min(m+w,Math.max(m,m+(x-x0)*w/(x1-x0)));
    const Y = y => Math.min(n+h,Math.max(n,n+(y-y0)*h/(y1-y0)));
    const shape=(fn,pts)=>fn(...pts.map(([x,y,c])=>[X(x),Y(y),c]));
    const s=(...pts)=>shape(S,pts), g=(...pts)=>shape(G,pts);
    const e=(x,y,a,b=a,rot=0)=>E(X(x),Y(y),a*w/(x1-x0),b*h/(y1-y0),rot);
    const add=(d,f,ln,step,w=3)=>parts.push({d,f,flat:1,ln,w,paintWidth:6,...(step?{s:step}:{})});
    const art=(d,f)=>parts.push({d,f,no:1});
    // Curved dabs share one fill operation per pigment.
    let dabs={};
    function dab(x,y,angle,len,width,col) {
      const u=cos(angle), v=sin(angle), bend=(r()-.5)*width*1.25;
      const pt=(a,b)=>[X(x+u*a*len-v*b),Y(y+v*a*len+u*b)];
      (dabs[col] ||= []).push({z:true,p:[pt(-.5,0),pt(-.12,-width*.55+bend),pt(.5,0),pt(.06,width*.53+bend)]});
    }
    function dry(){for (const c in dabs) art(dabs[c],c);dabs={};}
    function sign(){dry();ART(id,{name,play:'museum',eyes:[],parts});}
    return {s,g,e,add,art,dab,dry,sign};
  }
  {
    // Saint-Rémy, June 1889. Tall flame-shaped cypress in front of the village.
    const {s,g,e,add,art,dab,dry,sign}=study('a_starry','Зоряна ніч',19,17,1054,844,920,736);
    const ink='#101b35', navy='#152e5a', blue='#3766a4', mist='#92bcce', foam='#c9e5ca';
    add(g([19,17],[1054,17],[1054,844],[19,844]),'#234781',ink);
    const flecks=['#173066','#536db2','#3769a5','#162656','#3365a3','#4682b1'];
    for(let i=0;i<510;i++){
      const x=21+r()*1032,y=19+r()*594, a=.29*cos(x/94-y/93)-.38*sin(x/90+y/67);
      dab(x,y,a,12+45*r(),2+7*r(),flecks[i%6]);
    }
    dry();
    // A rolling ribbon, then its echo curling in the opposite direction.
    add(s([19,116,1],[129,216],[231,230],[436,139],[606,175],[676,258],[639,340],[568,344],[525,300],[546,249,1],[558,296],[598,304],[602,245],[502,212],[411,238],[213,358],[105,348],[19,295,1]),'#5682b2','#214278',2);
    add(s([482,253,1],[528,344],[601,374],[710,327],[780,343],[813,409],[764,456],[697,441],[690,405],[729,388,1],[714,418],[752,423],[761,388],[715,364],[550,445],[449,414],[403,338]),'#4973a8','#233f77');
    function wake(pts,width,colors) {
      const p=L(...pts).p, stop=p.length-1;
      for(let i=1;i<stop;i+=2){
        const [x,y]=p[i], [u,v]=p[i+1], a=atan2(v-y,u-x);
        for(let j=0;j<5;j++){
          const q=(r()-.5)*width;
          dab(x-sin(a)*q,y+cos(a)*q,a,15+27*r(),3+5*r(),colors[~~(r()*colors.length)]);
        }
      }
    }
    const wisps=['#9ac1c4','#b0cdd1','#5d85b3','#708fc3','#c3d4d6','#345e92'];
    wake([[19,139,1],[102,226],[230,267],[444,173],[566,186],[649,264],[618,329],[557,309],[554,266,1]],54,wisps);
    wake([[19,272,1],[187,328],[306,289],[398,222],[496,211],[560,247],[580,303,1]],40,wisps);
    wake([[481,266,1],[440,305],[461,379],[569,419],[725,350],[788,394],[766,435],[707,435],[702,411],[732,396,1]],47,wisps);
    wake([[72,117],[220,128],[363,111],[518,116],[677,49],[738,27]],62,['#163068','#485994','#2c5799']);
    dry();
    const stars=[[126,63,46],[261,54,31],[375,56,43],[456,74,28],[653,94,52],[283,159,45],[753,211,43],[369,300,32],[68,393,28],[142,405,36],[391,452,68],[958,161,108]];
    stars.forEach(([x,y,z],i)=>{
      const moon=i===11, venus=i===10;
      const gold=moon?'#ffec93':venus?'#f4f2cb':'#cfdb91';
      art(e(x,y,z*.95,z*.9),'#5481a4');
      if (z<41) art(e(x,y,z*.71,z*.68),gold);
      else add(e(x,y,z*(moon?.79:.75),z*(moon?.78:.73)),gold,'#7fa398',moon?3:venus?4:0,3);
      for(let k=0;k<(moon||venus?95:41);k++){
        const a=k*2.4,q=(.48+.65*r())*z;
        dab(x+cos(a)*q,y+sin(a)*q,a+PI/2,8+z*.27*r(),2+z*.066*r(),r()<.4?'#b1d2bd':r()<.5?(q>z*.82?'#345e9b':'#7faa9c'):'#f9f5cd');
      }
      dry();
      if(moon) add(s([986,109,1],[955,134],[959,167],[987,185],[1013,165,1],[997,201],[962,219],[922,198],[909,156],[932,118]),'#e3a72a','#ac7019');
      else {
        art(e(x,y,z*.37,z*.35),'#f9e987'); art(e(x+1,y+1,z*.18,z*.205),i%3?'#e8b43f':'#fded9d');
        dab(x-1,y+3,1.1,z*.22,z*.11,'#bc781f'); dry();
      }
    });
    // Night mist and the Alpilles.
    art(s([19,526,1],[90,499],[178,550],[320,558],[605,497],[803,456],[942,363],[1054,315,1],[1054,550,1],[748,592],[367,656],[19,635,1]),'#678eae');
    wake([[19,530,1],[82,517],[224,584],[440,551],[716,498],[821,471],[970,364],[1054,338,1]],57,['#abcabb','#829fa5','#d5e5b0','#6ca5b2','#7d99ab']);
    dry();
    add(s([19,643,1],[194,613],[340,650],[466,582],[550,596],[719,534],[795,560],[927,507],[975,465],[1054,430,1],[1054,844,1],[19,844,1]),'#264080',ink);
    add(s([19,719,1],[187,660],[348,662],[474,626],[638,645],[835,567],[933,548],[1054,515,1],[1054,844,1],[19,844,1]),'#366194',ink);
    for(let i=0;i<130;i++){
      const x=25+r()*1020,y=685+(r()-.5)*60-Math.max(0,x-601)*.26;
      dab(x,y,.18*cos(x/54)-.22,24+36*r(),4+6*r(),[blue,navy,'#7799b4','#283966'][i%4]);
    }
    dry();
    add(s([19,772,1],[156,719],[434,680],[561,703],[706,668],[807,648],[910,662],[1054,610,1],[1054,844,1],[19,844,1]),'#34556a',navy);
    for(let i=0;i<135;i++){
      const x=19+r()*1035,y=721+r()*122;
      dab(x,y,-.1+.23*sin(x/41),15+38*r(),2+6*r(),[ink,navy,'#798a79',blue][i%4]);
    }
    dry();
    for (const [x,y,w] of [[480,727,62],[674,752,80],[773,762,70],[900,736,87],[556,812,90],[700,836,109],[811,837,92]]) {
      const roof=g([x-w*.48,y-25],[x-w*.3,y-50],[x+w*.38,y-48],[x+w*.51,y-29]);
      art(g([x-w*.48,y-28],[x+w*.46,y-31],[x+w*.46,y],[x-w*.5,y+2]),'#1a2d4d');
      art(roof,r()<.5?'#748289':'#546996');
      art(g([x-14,y-22],[x-3,y-22],[x-3,y-9],[x-14,y-8]),'#facb57');
    }
    add(g([540,745],[540,704],[564,676],[593,696],[603,669],[608,553],[629,666],[634,680],[648,699],[645,744],[598,750]),'#9caeb4',ink,5,5);
    art(g([561,676],[570,681],[598,707],[619,681],[634,679],[612,718],[590,718]),navy);
    art(g([608,559],[616,660],[629,666]),blue);
    art(g([558,744],[558,718],[565,707],[571,716],[571,744]),ink);
    add(s([169,844,1],[150,784],[184,603],[165,536],[184,437],[172,287,1],[211,391,1],[203,305],[226,261],[209,167],[223,59,1],[234,173],[251,270],[251,333],[276,427],[273,515],[303,601,1],[310,540],[335,493,1],[359,565],[409,633],[404,711],[446,666,1],[434,725],[496,795],[472,844,1]),'#14282e','#101c28',1,5);
    for (let j=0;j<24;j++){
      const base=176+j*12.4,h=j<9?314+Math.abs(j-6)*27:j<14?475:560+15*(j-14);
      for(let y=h;y<825;y+=18){
        const q=(y-h)/(844-h);
        const x=(j<9?211:j<14?258:329)+(base-(j<9?211:j<14?258:329))*q+11*sin(y*.038+j*.51);
        dab(x,y,PI/2-.4*cos(y*.038+j*.51),19+25*r(),2+6*r(),['#0c1a2a','#314944','#1c344a','#172f3b','#3e5142','#0d2027'][~~(r()*6)]);
      }
    }
    for(const [x,y] of [[918,792],[764,716],[533,787],[83,796],[979,668],[873,629],[771,639]]) {
      for(let j=0;j<37;j++){
        const a = -PI*(j%12)/12, z=12+(j%3)*5;
        dab(x-28+19*(j%4)+cos(a)*z,y+sin(a)*z,a+PI*.5,14,6,[navy,'#3f7086','#819995','#212d56'][j%4]);
      }
    }
    dry(); sign();
  }
  {
    // Arles, August 1888. The London composition has fifteen heads at different ages.
    const {s,g,e,add,art,dab,dry,sign}=study('a_sunflowers','Соняшники',34,0,418,487,730,921);
    const brown='#915720',green='#527041', ochre='#d19325', soil='#754622';
    add(g([34,0],[418,0],[418,487],[34,487]),'#f0dc86','#aa8430',0,2);
    for(let i=0;i<430;i++){
      const x=34+384*r(),y=487*r();
      dab(x,y,x<198?1.39+r()*.25:r()*.16,6+30*r(),1+4*r(),['#e8d077','#f8e69c','#eccd68','#f9e395'][i%4]);
    }
    dry();
    add(g([34,389],[418,397],[418,487],[34,487]),'#cf9e31','#725a2a',0,2);
    art(g([34,388],[418,396],[418,399],[34,391]),'#446e64');
    for(let i=0;i<105;i++)dab(36+376*r(),395+90*r(),-.1+r()*.17,5+32*r(),2+4*r(),i%2?'#ca912b':'#dfb03b');
    dry();
    art(e(245,463,63,7),'#c09330');
    // Two glazes on the pot, the slanted shoulder and the narrow foot.
    add(s([181,332,1],[274,333,1],[302,376],[290,416],[258,463],[205,461],[181,430],[166,382]),'#f4d68c','#88672e',1);
    add(s([181,332,1],[274,333,1],[302,376],[291,395],[253,409],[212,405],[173,390],[166,375]),'#de9725','#836027',0,2);
    for(let i=0;i<120;i++){
      const x=184+94*r(),y=361+83*r(), q=y-408+.004*(x-235)**2;
      dab(x,y,-.22+.005*(x-178),5+8*r(),1.2+3*r(),q<0?(i%2?'#d38822':'#edb63c'):(i%2?'#e6c481':'#f6e0a8'));
    }
    dry();
    art(e(241,383,5,8),'#fae3b1');
    art(e(231,333,53,9),'#6e5719');
    // The hollow stems form a fan behind the flowers.
    for(const [x,y,k] of [[170,120,0],[101,136,3],[256,71,2],[298,152,3],[386,162,5],[221,174,2]]){
      const d=x-231;
      const stem=s([x,y,1],[x+7,y,1],[227+.62*d+k,223],[242+k,334,1],[235+k,334,1],[218+.62*d+k,219]);
      if(k===0||x===221||x===298) art(stem,'#718536');
      else add(stem,k%2?'#64813d':'#869342','#627131',0,1.4);
    }
    function leaf(x,y,u,v,col=green){
      const m=(x+u)*.5,n=(y+v)*.5;
      art(s([x,y,1],[m-(v-y)*.18,n+(u-x)*.15],[u,v,1],[m+(v-y)*.1,n-(u-x)*.08]),col);
      dab(m,n,atan2(v-y,u-x),Math.hypot(x-u,y-v)*.82,1.8,'#929b3d');
    }
    leaf(171,241,115,204);leaf(232,210,264,172);leaf(286,232,319,174);
    leaf(205,288,150,343);leaf(185,307,182,347);leaf(185,310,147,303);
    leaf(295,161,323,108);leaf(371,163,393,202,'#a2a048');leaf(190,170,203,206);
    dry();
    function head(x,y,rx,ry,rot,kind,step=0) {
      const droop=kind===2, seed=kind===0;
      const a=rot*PI/180;
      function pt(t,w){
        const b=rx*w*cos(t),h=ry*w*sin(t);
        return [x+b*cos(a)-h*sin(a),y+b*sin(a)+h*cos(a)];
      }
      const petals=[], k=seed?13:12;
      for(let i=0;i<k;i++){
        const q=i*tau/k;
        petals.push(pt(q,seed?.98+.04*r():.74+.12*r()),pt(q+.24,seed?1+.07*r():.89+.12*r()));
      }
      const base=seed?(y<90?'#945018':'#bb7321'):droop?'#ae8326':'#ffbf22';
      add(s(...petals),base,seed?'#98601d':'#ba771c',step,2);
      if(!seed){
        for(let j=0;j<35;j++){
          const t=tau*j/35;
          const q=pt(t,.59), [u,v]=pt(t-.32,1+.14*r());
          const len=Math.hypot(q[0]-u,q[1]-v), angle=atan2(v-q[1],u-q[0]);
          const tone=droop&&sin(t)<0?(j%2?'#375d40':'#738338'):(j%3===0?'#df8a16':j%3===1?'#f7c729':'#eaa624');
          dab((q[0]+u)*.5,(q[1]+v)*.5,angle,len*1.6,rx*.13,tone);
          if(!(j%3))dab(u,v,angle-.68,len*.5,rx*.07,tone);
        }
        dry();
      }
      const size=seed?.78:droop?.55:.52;
      const fill=kind===1?'#99521e':droop?'#617334':y<145?'#96571f':'#b87a24';
      if(!seed && !droop && rx>30)add(e(x,y,rx*size,ry*size,rot),fill,brown,0,1.5);
      else art(e(x,y,rx*size,ry*size,rot),fill);
      art(e(x+rx*.06,y+ry*.04,rx*size*.39,ry*size*.41,rot),droop?'#425836':seed?'#887231':'#6b371d');
      const colors=droop?['#98a33a','#947c29','#427345','#ddd148']:seed?['#a45b16','#8d561e','#de9f21','#af6a1a','#cb8420']:['#62341b','#a86727','#dac430','#c8791a'];
      for(let j=0;j<69;j++){
        const angle=2.4*j, q=Math.sqrt(j/69)*size*1.13;
        const [u,v]=pt(angle,q);
        dab(u,v,a+angle+1.4+(r()-.5),rx*(.06+.14*r()),rx*(.023+.06*r()),colors[(r()*colors.length)|0]);
      }
      if(seed)for(let j=0;j<29;j++){
        const t=j*2.4, [u,v]=pt(t,.84+.14*r());
        dab(u,v,t+a-.24,rx*(.15+.25*r()),rx*.06,j%2?'#b3741c':'#9a651b');
      }
      dry();
    }
    head(258,51,40,45,-9,0,3);
    head(167,85,42,44,17,0,2);
    head(195,134,42,39,-15,0);
    head(308,130,33,48,-12,2);
    head(380,146,33,31,-22,0);
    head(88,136,43,42,12,1,4);
    head(256,171,41,36,7,1);
    head(340,227,37,39,-14,1);
    head(267,257,46,47,9,0,5);
    add(s([143,234],[146,280],[136,340],[113,349,1],[115,342,1],[129,334],[137,279],[132,237,1]),'#789041','#687931',0,1.6);
    leaf(139,306,119,276);leaf(138,303,160,274,'#658743');
    head(116,348,25,29,-38,2);
    head(180,216,35,39,32,1);
    head(138,227,45,36,35,2);
    head(220,314,46,37,6,0);
    head(221,278,43,46,12,0,6);
    head(309,345,52,33,-16,2,7);
    sign();
  }
}
