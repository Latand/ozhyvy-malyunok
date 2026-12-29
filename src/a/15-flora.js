/* Сад друзів. All sizes are in CSS pixels. The stem grows from the point
   on the ground; a seed and a butterfly use their centre as the anchor. */
const Flora = (() => {
  const tau = Math.PI * 2, ivory = '#fff9d8', leafEdge = '#165653';
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };

  // Outlines are fixed. Pigments come from the child's picture.
  const paths = new Map();
  function paint(c, d, fill, edge, width = 1.5) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(path); }
  }
  function wash(c, top, bottom, a, b, d) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, a);
    if (d) g.addColorStop(.49, b);
    g.addColorStop(1, d || b);
    return g;
  }
  function light(c, r, color, strength) {
    if (strength < .005) return;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, '#fff9c8');
    g.addColorStop(.39, color + 'af');
    g.addColorStop(1, color + '00');
    const alpha = c.globalAlpha;
    c.globalAlpha = alpha * strength;
    c.fillStyle = g; c.fillRect(-r,-r,2*r,2*r);
    c.globalAlpha = alpha;
  }
  function glint(c, x, y, size) {
    c.save(); c.translate(x,y); c.scale(size,size);
    paint(c, 'M0 -1 Q.09 -.12 .82 0 Q.09 .12 0 1 Q-.09 .12 -.82 0 Q-.09 -.12 0 -1', '#fffde7');
    c.restore();
  }
  function leaf(c, x, y, sx, sy, angle, tint) {
    c.save(); c.translate(x,y); c.scale(sx,sy); c.rotate(angle);
    paint(c, 'M0 0 C-2 -12 6 -24 30 -21 C24 -13 25 3 0 0Z', tint, leafEdge, 1.8);
    paint(c, 'M0 0 Q10 -13 27 -19 Q17 -7 0 0', '#166a6459');
    paint(c, 'M3 -5 Q10 -15 25 -19 Q10 -12 3 -5', '#effda3');
    paint(c, 'M6 -13 Q9 -18 17 -18 Q10 -16 6 -13', '#fffde4ad');
    c.restore();
  }

  // Petal rings are turned slightly out of register as the bud opens.
  function rays(c, count, shape, vein, fill, edge, radius, spread, spin) {
    c.save(); c.rotate(spin);
    for (let j=0; j<count; j++) {
      c.rotate(tau/count); c.save();
      c.scale(spread*radius, radius*(j%2 ? .95 : 1));
      paint(c, shape, fill, edge, 1.45);
      paint(c, vein, '#fffad590');
      c.restore();
    }
    c.restore();
  }
  function pollen(c, sunflower) {
    const r = sunflower ? 12 : 8;
    disc(c,0,0,r+1.5, sunflower ? '#883949' : '#9a423b');
    disc(c,0,0,r, wash(c,-r,r,'#fff792','#ffc539','#ed7627'));
    if (sunflower) {
      disc(c,0,0,8.8, wash(c,-9,9,'#b05433','#702c45'));
      for (let j=0; j<9; j++) disc(c, 6*Math.cos(j*tau/9), 6*Math.sin(j*tau/9), 1, '#ffbd59');
      disc(c,0,0,2.8,'#e8813d');
    } else {
      disc(c,-2.6,-3,2.3,ivory);
      disc(c,2,-4,1.2,ivory);
    }
  }
  function blossom(c, kind, color, opening) {
    const deep = mix(color,'#571840',.5), edge = mix(color,'#361641',.68);
    const face = mix(color,ivory,.05), rim = mix(face,ivory,.57);
    const petals = wash(c,-27,-1,rim,face,deep);
    const fan = .68 + opening*.32, spin = (1-opening)*.65;
    if (kind === 0) { // Sunflower
      const d = 'M0 -5 C-8 -12 -9 -22 0 -29 C9 -22 8 -12 0 -5Z';
      const v = 'M-3 -16 Q-5 -21 0 -26 Q-2 -21 -3 -16';
      rays(c,10,d,v,face,edge,.93,fan,spin+.31);
      rays(c,10,d,v,petals,edge,1,fan,-spin);
      pollen(c,true);
    } else if (kind === 1) { // Campanula, with a little golden clapper
      paint(c,'M-20 10 Q-3 30 20 10 Q0 -6 -20 10Z',deep,edge);
      paint(c,'M0 0 L0 18',null,'#ffdd77',3);
      disc(c,0,20,5.6,'#ab523d'); disc(c,0,19.5,4.5,'#ffcc52'); disc(c,-1.4,18,1.7,ivory);
      paint(c,'M-22 11 C-10 0 -22 -20 0 -21 C20 -21 10 0 22 11 Q18 18 11 12 Q6 9 3 14 Q0 19 -4 14 Q-8 8 -13 13 Q-19 17 -22 11Z',
        wash(c,-20,15,rim,face,mix(face,ivory,.24)),edge,2);
      paint(c,'M-12 11 Q-6 5 -5 -13 Q-2 2 -6 11 M12 11 Q7 3 5 -9 Q12 6 18 12',deep+'98');
      paint(c,'M-9 -5 Q-10 -15 0 -17 Q-6 -13 -9 -5 M-4 9 Q0 13 4 9 Q0 18 -4 9',ivory);
      paint(c,'M-12 -17 Q-2 -28 11 -18 Q5 -19 1 -13 Q-2 -18 -12 -17','#7acc63',leafEdge);
    } else if (kind === 2) { // Tulip
      paint(c,'M-16 2 Q-20 -11 -2 -27 Q14 -17 16 0 L0 23Z',wash(c,-27,10,rim,face,deep),edge,1.9);
      paint(c,'M0 23 C-22 20 -22 -4 -21 -20 Q7 -13 11 14Z', wash(c,-20,20,rim,face,deep),edge,1.9);
      paint(c,'M-11 19 Q-7 -9 21 -22 C25 14 11 29 -11 19Z',wash(c,-21,25,rim,face,deep),edge,1.9);
      paint(c,'M-16 -14 Q-16 4 -12 9 Q-18 4 -18 -15 M-7 15 Q-2 -3 16 -15 Q-1 1 -7 15', '#fffbd69c');
      paint(c,'M-13 18 Q-4 23 0 17 Q3 22 14 18 Q3 28 0 26 Q-6 26 -13 18','#9ede64',leafEdge);
    } else if (kind === 3) { // Cherry blossom
      rays(c,5,'M0 0 C-8 -2 -22 -21 -10 -26 Q-4 -29 0 -23 Q5 -30 11 -26 C22 -20 9 -2 0 0Z',
        'M-10 -16 Q-14 -26 -4 -23 Q-10 -22 -10 -16 M-3 -7 Q-6 -14 -5 -17 L-1 -8',petals,edge,1,fan,spin);
      pollen(c,false);
    } else if (kind === 4) { // Water lily
      const d = 'M0 3 Q-22 -4 0 -35 Q22 -4 0 3Z';
      const v = 'M-6 -7 Q-9 -13 0 -28 Q-5 -17 -6 -7';
      c.translate(0,16);
      for (let i=-2; i<=2; i++) {
        c.save(); c.rotate(i * .68 * fan);
        c.scale(.9,1.25-Math.abs(i)*.19);
        paint(c,d,petals,edge); paint(c,v,'#ffffe89f');
        c.restore();
      }
      disc(c,0,-6,7,'#ffe263'); disc(c,-2,-9,2,ivory);
      for (const sign of [-1,1]) {
        c.save(); c.scale(sign,1);
        paint(c,'M-4 2 Q0 -12 26 -15 Q19 13 -4 2Z',wash(c,-14,7,rim,face,deep),edge,1.8);
        c.restore();
      }
    } else { // Star lily
      rays(c,6,'M0 -3 C-14 -8 -8 -20 -3 -31 C1 -25 17 -14 0 -3Z',
        'M-4 -9 Q-9 -14 -3 -26 Q-4 -16 -4 -9 M1 -8 Q3 -15 1 -18 Q6 -15 1 -8',
        wash(c,-30,-3,rim,face,'#ffe782'),edge,1,fan,spin+.17);
      pollen(c,false);
    }
  }

  // Reuse only the stationary paint layers. Wind, opening petals and the
  // flicker at dusk are drawn independently, including during transitions.
  const layers = new Map();
  function layer(c,key,x,y,w,h,draw) {
    let cv = layers.get(key);
    if (!cv) {
      if (layers.size >= 18) {
        const oldest = layers.keys().next().value;
        free(layers.get(oldest)); layers.delete(oldest);
      }
      const resolution = 2;
      cv = newCanvas(w*resolution,h*resolution);
      const b = cv.getContext('2d');
      b.scale(resolution,resolution); b.translate(-x,-y);
      b.lineJoin=b.lineCap='round';
      draw(b); layers.set(key,cv);
    }
    c.drawImage(cv,x,y,w,h);
  }
  function foliage(c, bell) {
    const stem = bell ? 'M0 0 C-8 -56 -15 -111 11 -90' : 'M0 0 Q-7 -36 0 -72';
    paint(c,stem,null,leafEdge,6.4);
    paint(c,stem,null,wash(c,-85,0,'#e0ed78','#6dc661','#3f9860'),3.3);
    const greens = wash(c,-23,1,'#daf17c','#81d36a','#229f83');
    leaf(c,-2,-7,-.82,.8,-.14,greens);
    leaf(c,-3,-17,.97,.95,.09,greens);
    leaf(c,-4,-32,-.65,.67,-.04,greens);
  }

  function flower(c,x,y,height,kind,color,grow=1,night=0,phase=0) {
    if (grow<=0 || height<=0) return;
    const reach = 1-Math.pow(1-Math.min(1,grow*1.38),3);
    const opening = smooth((grow-.36)/.64);
    const wind = Math.sin(T*1.74+phase)*.065 + Math.sin(T*.83+phase*3)*.043;
    const bell = kind===1;
    const k = height*reach/100;
    c.save(); c.translate(x,y); c.scale(Math.cos(phase)<0 ? -k:k,k); c.rotate(wind);
    c.lineJoin = c.lineCap = 'round';
    c.imageSmoothingQuality = 'medium';
    layer(c,bell,-34,-104,68,110,b=>foliage(b,bell));
    if (bell) c.translate(11,-90);
    else c.translate(0,-72);
    c.rotate((bell ? -.28 : .15*Math.sin(phase))+wind*.84);
    const swell = Math.sin(opening*Math.PI)*.13;
    c.scale(.22+.78*opening+swell,.36+.64*opening+swell);
    if (bell) c.translate(0,21);
    if (night>0) light(c,57,mix(color,'#ffda77',.41),night*(.84+.09*Math.sin(T*3+phase)));
    if (opening===1) layer(c,kind+color,-34,-34,68,68,b=>blossom(b,kind,color,1));
    else blossom(c,kind,color,opening);
    if (opening<.72) {
      const greens = wash(c,-12,25,'#daf17c','#81d36a','#229f83');
      c.save(); c.globalAlpha *= 1-smooth(opening/.72);
      paint(c,'M0 25 Q-23 22 -19 -10 Q-6 5 -3 6 Q4 -2 17 -11 Q25 18 0 25',greens,leafEdge,2);
      c.restore();
    }
    light(c,34,'#fff185',night*.58);
    const twinkle = Math.sin(T*2.4+phase);
    if (night>.1 && twinkle>0) glint(c,17,-17,night*twinkle*7);
    c.restore();
  }

  function butterfly(c,x,y,size,color,angle=0,phase=0) {
    const beat = Math.sin(T*12+phase)+.14*Math.sin(T*21+phase);
    const k = size/100;
    c.save(); c.translate(x,y); c.rotate(angle+.06*Math.sin(T*3.2+phase)); c.scale(k,k);
    c.lineJoin=c.lineCap='round';
    light(c,67,mix(color,ivory,.5),.83);
    const edge = mix(color,'#241649',.75), rim = mix(color,ivory,.57);
    const top = wash(c,-40,8,ivory,color,mix(color,'#6d245e',.48));
    const bottom = wash(c,-2,35,color,rim,'#ffd264');
    for (const side of [-1,1]) {
      c.save(); c.scale(side*(.76+.23*beat),1); c.rotate(.085*beat);
      paint(c,'M2 0 C46 -10 49 11 34 19 C31 41 9 38 3 13Z',bottom,edge,3);
      paint(c,'M11 10 Q33 4 27 18 Q20 28 11 10',edge);
      disc(c,21,15,4.2,'#fff096');
      paint(c,'M3 3 C5 -11 19 -36 41 -38 C53 -39 49 -22 44 -16 C51 -5 32 6 5 5Z',top,edge,3);
      paint(c,'M9 -3 Q17 -24 39 -32 Q28 -16 9 -3 M16 -3 Q32 -15 39 -15 Q36 -6 16 -3', '#fffbd394');
      disc(c,34,-21,7,edge); disc(c,34,-21,4.2,ivory);
      disc(c,39,-10,2.3,ivory);
      c.restore();
      c.save(); c.scale(side,1);
      paint(c,'M0 -8 Q0 -19 9 -25',null,edge,2.2);
      disc(c,9,-25,3,edge); disc(c,9,-26,1.5,'#fff8a1');
      c.restore();
    }
    paint(c,'M0 -10 Q12 3 0 26 Q-12 3 0 -10', '#ffb851',edge,3);
    disc(c,0,-7,8,edge); disc(c,-2,-10,2,ivory);
    c.restore();
  }
  function seed(c,x,y,size,color,phase=0) {
    const k = size/100, shimmer = Math.sin(T*3+phase);
    c.save(); c.translate(x,y); c.scale(k,k); c.rotate(.09*shimmer);
    c.lineJoin=c.lineCap='round';
    light(c,66,'#ffe181',.78+.12*shimmer);
    const greens = wash(c,-22,0,'#d6ff98','#67e69c','#25ae92');
    leaf(c,1,-10,1.23,1.22,-.12,greens);
    leaf(c,-1,-9,-1.12,1.15,.18,greens);
    const body = 'M0 -15 C-1 -15 -30 1 -25 23 C-20 52 20 52 25 23 C30 1 1 -15 0 -15Z';
    paint(c,body,wash(c,-15,44,'#fffbe0','#ffd959','#ef8b2d'),'#fffdeb',8);
    paint(c,body,null,'#aa512f',3.3);
    disc(c,0,20,13.5,'#ffeeb2');
    disc(c,0,19,12,'#b05628'); disc(c,0,19,10,color);
    disc(c,-3.6,15.4,3,'#fffce9');
    paint(c,'M-19 17 Q-19 3 -2 -8 Q-15 6 -15 13Z',ivory);
    glint(c,23,-3,8+3*shimmer);
    glint(c,-32,18,5-3*shimmer);
    c.restore();
  }
  function release() {
    for (const cv of layers.values()) free(cv);
    layers.clear(); paths.clear();
  }
  return {flower,butterfly,seed,free:release};
})();
