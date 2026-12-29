// The hand follows one curve in drawing order. The coverage grid tells us
// where to lift the finger when a line is hidden or already traced.
function detailHint(sh) {
  if (!sh.dc || !sh.dc.includes(1)) return [];
  let best = [], score = 0;
  const eyes = sh.pic.eyes || [];
  const visible = (x,y) => {
    if (x<0 || x>=1000 || y<0 || y>=1000 || sh.dc[Math.floor(y/4)*GN + Math.floor(x/4)] !== 1) return false;
    for (const e of eyes) {
      if (e.shut || e.t==='joy') continue;
      if ((x-e.x)**2 + ((y-e.y)/(e.k || 1.18))**2 < e.r**2) return false;
    }
    return true;
  };

  for (const part of sh.pic.parts) {
    if (!part.d || part.s || part.no || part.ornament) continue;
    for (const {p,z} of part.d) {
      if (p.length<2) continue;
      const runs = [];
      let run = null;
      const add = (x,y) => {
        if (!visible(x,y)) { run = null; return; }
        if (!run) runs.push(run=[]);
        run.push([x,y]);
      };
      add(p[0][0], p[0][1]);
      const first = run;
      const end = z ? p.length+1 : p.length;
      for (let i=1; i<end; i++) {
        const [x,y] = p[i-1], [a,b] = p[i%p.length];
        // At most half a grid cell between samples, even on a straight edge.
        const n = Math.ceil(Math.hypot(a-x,b-y)/2);
        for (let j=1; j<n; j++) add(x+(a-x)*j/n, y+(b-y)*j/n);
        add(a,b);
      }
      // A closed curve can start in the middle of its longest visible arc.
      if (z && first && run && run!==first) runs[0] = runs.pop().concat(first.slice(1));
      for (const path of runs) {
        let size = 0;
        for (let i=1; i<path.length; i++) size += Math.hypot(path[i][0]-path[i-1][0], path[i][1]-path[i-1][1]);
        // Prefer a complete, comfortably paced gesture to racing round a
        // picture frame in the same time as a leaf or a whisker.
        const value = size <= 500 ? size : 500*500/size;
        if (value>score) { best=path; score=value; }
      }
    }
  }
  return best;
}
