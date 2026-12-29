/* Cutting a drawing out of its sheet so that it can come alive. src: a drawing {o,d} or null for the ready-coloured version. */
function silhouette(ctx, parts, w) { for (const [d, line] of parts) { trail(ctx, d); if (!line) ctx.fill(); ctx.lineWidth = line ? w * 1.1 : w; ctx.stroke(); } }
function sprite(id, k, src, only, edge = 1, have) {
  const pic = PICS[id], mode = modeOf(id, src?.o), named = {}; pic.parts.forEach(p => { if (p.n) named[p.n] = p; }); const parts = pic.parts.filter(p => p.d && !named[p.on] && (!only || only(p))), bits = pic.parts.filter(p => p.d && named[p.on] && (!only || only(p)));   // bits lie inside their parent and never stick out
  const cv = newCanvas(Math.ceil((1000 + PAD * 2) * k), Math.ceil((1000 + PAD * 2) * k)), c = cv.getContext('2d'), unit = q => { q.setTransform(k, 0, 0, k, PAD * k, PAD * k); q.lineCap = q.lineJoin = 'round'; }; unit(c);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; parts.forEach(p => p.d.forEach(q => q.p.forEach(a => { x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); })));
  const box = { x0, y0, x1, y1 }, res = { cv, k, pic, mode, box, m: src ? 150 : 50, eyes: only ? [] : pic.eyes || [], h: y1 - y0, w: x1 - x0 };
  if (!src) {
    if (edge) { c.fillStyle = c.strokeStyle = mode === 'dark' ? 'rgba(255,255,255,.22)' : '#fff'; silhouette(c, parts.map(p => [p.d, isLine(p)]), mode === 'dark' ? 34 : 44); }
    drawPic(c, pic, 'ready', { only }); return res;
  }
  const sh = have || new Sheet(id, k, undefined, src.pt).load(src.o, Views.of(id, src.o)).catchUp(), done = () => { free(lay); if (!have) sh.free(); return res; };
  // Without a tracing guide, the actual ink defines the actor. No fixed eyes,
  // artificial outline or silhouette clip from the reference picture.
  if (ownLesson(src.o) >= 3) {
    if (sh.pc) c.drawImage(sh.pc, -PAD,-PAD,1000+2*PAD,1000+2*PAD);
    c.drawImage(sh.ink,-PAD,-PAD,1000+2*PAD,1000+2*PAD);
    const tiny = newCanvas(140,140), a = tiny.getContext('2d');
    a.drawImage(cv,0,0,140,140);
    const rgba = a.getImageData(0,0,140,140).data;
    let x=140,y=140,X=0,Y=0;
    for(let i=0;i<140*140;i++) if (rgba[i*4+3]>8) {
      const u=i%140,v=Math.floor(i/140); x=Math.min(x,u);y=Math.min(y,v);X=Math.max(X,u+1);Y=Math.max(Y,v+1);
    }
    free(tiny);
    if (X>x && Y>y) {
      const w=Math.max(70,8*(X-x)), h=Math.max(70,8*(Y-y)), cx=4*(x+X)-PAD, cy=4*(y+Y)-PAD;
      res.box={x0:cx-w/2,y0:cy-h/2,x1:cx+w/2,y1:cy+h/2}; res.w=w;res.h=h;
    }
    res.eyes=[];res.live=sh.fx ? liveOf(sh.fx, sh) : [];
    if (!have) sh.free();
    return res;
  }
  const lay = newCanvas(cv.width, cv.height), l = lay.getContext('2d'); unit(l);
  if (mode === 'paint') {
    const rg = regions(sh.pg), own = areaParts(sh.pg);
    if (!only) { l.fillStyle = '#fff'; l.fillRect(0, 0, 1000, 1000); l.drawImage(sh.ink, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); l.globalCompositeOperation = 'destination-in'; l.drawImage(sh.mask(rg.bg), 0, 0, 1000, 1000); l.globalCompositeOperation = 'source-over'; }
    else {
      const col = areaColours(sh); parts.forEach(p => { if (isLine(p)) return; const r = own.findIndex(q => q === p.i); trail(l, p.d); l.fillStyle = r > 0 && col[r] ? col[r] : '#ffffff'; l.fill(); bits.filter(q => q.on === p.n && !isLine(q) && !q.no).forEach(q => { const j = own.findIndex(v => v === q.i); if (j <= 0 || !col[j]) return; l.save(); trail(l, p.d); l.clip(); trail(l, q.d); l.fillStyle = col[j]; l.fill(); l.restore(); }); });
      const m = newCanvas(cv.width, cv.height), q = m.getContext('2d'); unit(q); own.forEach((pi, r) => { if (pi !== undefined && (parts.some(p => p.i === pi) || bits.some(p => p.i === pi))) q.drawImage(sh.mask(r), 0, 0, 1000, 1000); });
      q.globalCompositeOperation = 'source-in'; q.drawImage(sh.ink, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); l.drawImage(m, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2);
    }
    parts.forEach(p => { if (p.no) return; trail(l, p.d); if (p.solid) { l.fillStyle = DARKLINE; l.fill(); } });
    l.drawImage(lineSheet(sh.pg, Math.round(1000 * k), null, null, false, only), 0, 0, 1000, 1000);
    if (edge) { c.fillStyle = c.strokeStyle = '#fff'; silhouette(c, parts.map(p => [p.d, isLine(p)]), 40); } if (!only) res.live = liveOf(sh.fx, sh);
    c.drawImage(lay, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); return done();
  }
  // traced: her tint and her line, and only what is close to the figure
  const painted = hasPaint(sh); let ink = sh.ink; if (only) { const own = new Sheet(id, k, undefined, src.pt, only); own.play(roleOps(sh, src.o, only)); ink = own.ink; }
  const mine = parts.filter(p => !(painted && p.no && !(pic.fullSheet && p.role === 'frame') && p.role !== 'sun' && p.role !== 'moon')).map(p => [sh.hers(p), isLine(p)]);
  l.fillStyle = l.strokeStyle = '#000'; silhouette(l, mine, only ? 170 : 118); l.globalCompositeOperation = 'source-in'; l.drawImage(ink, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2);
  if (edge) { c.fillStyle = c.strokeStyle = mode === 'dark' ? 'rgba(255,255,255,.16)' : '#fff'; silhouette(c, mine, mode === 'dark' ? 70 : 78); }
  if (painted) {                                   // only what she painted herself, on white paper
    const v = newCanvas(cv.width, cv.height), z = v.getContext('2d'); unit(z); z.fillStyle = z.strokeStyle = mode === 'dark' ? '#2c2166' : '#ffffff'; mine.forEach(([d, line]) => { if (line) return; trail(z, d); z.fill(); }); z.globalCompositeOperation = 'source-atop'; z.drawImage(sh.pc, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2);
    c.drawImage(v, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); free(v); if (only) drawPic(c, pic, 'ready', { only: p => only(p) && p.no && p.role !== 'sun' && !p.on }); c.drawImage(lay, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); if (!only) res.live = liveOf(sh.fx, sh); if (ink !== sh.ink) free(ink); return done();
  }
  sh.whole1 = !!src.d; sh.tints(c, only, 1); c.drawImage(lay, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); sh.tints(c, only, 2); if (ink !== sh.ink) free(ink); return done();
}
const hasPaint = sh => !!sh.pc && sh.ops.some(o => !o.e && (o.r !== undefined || o.f !== undefined));
/* which part each colouring area belongs to */
function areaParts(pic) {
  if (pic._ap) return pic._ap; const g = regions(pic), out = new Array(g.n + 1), best = new Array(g.n + 1).fill(-1), X = [], Y = [];
  // a point well inside each area
  const D = new Int16Array(RN * RN); for (let y = 0; y < RN; y++) for (let x = 0; x < RN; x++) { const i = y * RN + x; D[i] = x && y && g.lab[i - 1] === g.lab[i] && g.lab[i - RN] === g.lab[i] && g.lab[i - RN - 1] === g.lab[i] ? Math.min(D[i - 1], D[i - RN], D[i - RN - 1]) + 1 : 1; const r = g.lab[i]; if (D[i] > best[r]) { best[r] = D[i]; X[r] = (x - D[i] / 2) * 2; Y[r] = (y - D[i] / 2) * 2; } }
  for (let r = 1; r <= g.n; r++) if (r !== g.bg) for (const p of pic.parts) if (p.d && !p.no && !isLine(p) && inPoly(p.d, [X[r], Y[r]])) out[r] = p.i;
  pic._at = X.map((x, r) => [x, Y[r], best[r] * 2]); return pic._ap = out;
}
function areaColours(sh) {
  const n = 125, cv = newCanvas(n, n), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(sh.pc || sh.ink, PAD * sh.k, PAD * sh.k, 1000 * sh.k, 1000 * sh.k, 0, 0, n, n);
  const im = c.getImageData(0, 0, n, n).data, S4 = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = sh.lab[(y * 2) * GN + x * 2], i = (y * n + x) * 4; if (im[i + 3] < 200) continue; const s = S4[r] = S4[r] || [0, 0, 0, 0]; s[0] += im[i]; s[1] += im[i + 1]; s[2] += im[i + 2]; s[3]++; }
  const F = []; if (sh.fx) for (let i = 0; i < sh.lab.length; i++) if (sh.fx[i]) { const r = sh.lab[i], q = F[r] = F[r] || [0, 0, 0, 0, 0, 0, 0, 0, 0]; q[(sh.fx[i] - 1) & 7]++; q[8]++; }
  return S4.map((s, r) => s && s[3] * 4 > sh.all[r] * .3 ? hex([s[0] / s[3], s[1] / s[3], s[2] / s[3]]) : null).concat([]).map((v, r) => v || (F[r] && F[r][8] > sh.all[r] * .3 ? mix(COLORS[F[r].indexOf(Math.max(...F[r].slice(0, 8)))], '#ffffff', .3) : null));
}
/* the cut-out without the empty sheet around it: scaling empty pixels costs as much as scaling full ones. In picture units; w = the units of the whole sheet */
function cut(c, s, im = s.cv, w = s.cv.width / s.k) {
  const f = im.width / w, B = s.box, x = Math.max(0, Math.floor((B.x0 - s.m + PAD) * f)), y = Math.max(0, Math.floor((B.y0 - s.m + PAD) * f)), X = Math.min(im.width, Math.ceil((B.x1 + s.m + PAD) * f)), Y = Math.min(im.height, Math.ceil((B.y1 + s.m + PAD) * f)); if (X > x && Y > y) c.drawImage(im, x, y, X - x, Y - y, x / f - PAD, y / f - PAD, (X - x) / f, (Y - y) / f);
}
/* put a cut-out on the screen. x,y = the middle of its feet; h = height in points */
function putSprite(ctx, s, x, y, h, o = {}) {
  const k = h / s.h, cx = (s.box.x0 + s.box.x1) / 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale((o.flip || 1) * (o.sx || 1), o.sy || 1); ctx.scale(k, k); ctx.translate(-cx, -s.box.y1); if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  cut(ctx, s); if (s.live) drawLive(ctx, s.live);
  if (s.eyes.length) drawEyes(ctx, s.pic, { x: (o.lx || 0) * Math.sign(o.flip || 1), y: o.ly || 0, blink: o.blink, glow: s.mode === 'dark' }); ctx.restore();
}
/* her drawing if there is enough of it to come alive, otherwise null = the ready one. Missing parts are filled in from the ready one */
function mineOf(id) { const s = Box.shown(id); if (!s) return null; if (ownLesson(s.o) >= 3 || s.d || modeOf(id, s.o) === 'paint' || s.o.some(o => o.k >= 2)) return s; const q = new Sheet(id, .1, undefined, s.pt).load(s.o), ok = q.st.some(v => v.done); q.free(); return ok ? s : null; }
/* creatures she has finished, newest first */
const herOnes = not => Object.keys(Box.s).filter(id => id !== not && PICS[id] && (PICS[id].eyes || []).length && Box.finished(id)).sort((a, b) => Box.s[b].t - Box.s[a].t);

/* her strokes that belong to the wanted parts: every point goes to the nearest outline, bits under 70 units join their neighbour */
function roleOps(sh, ops, only) {
  const st = sh.st.map(s => ({ pts: s.runs.flatMap(r => r.p.filter((q, i) => i % 2 === 0)), yes: s.parts.some(i => only(sh.pic.parts[i])) })), out = [];
  for (const o of ops) {
    if (o.r !== undefined || o.f !== undefined || o.x !== undefined || o.z) continue; if (o.e || !o.p || o.m) { out.push(o); continue; } const n = o.p.length / 2, own = [];
    for (let i = 0; i < n; i++) { let m = 1e9, b = false; for (let k = 0; k < st.length; k++) { const s = st[k]; for (const q of s.pts) { const d = ((q[0] - o.p[i * 2]) ** 2 + (q[1] - o.p[i * 2 + 1]) ** 2) * (k === o.s ? .1 : 1); if (d < m) { m = d; b = s.yes; } } } own.push(b); }
    const runs = []; for (let i = 0; i < n; i++) { const r = runs[runs.length - 1], l = i ? Math.hypot(o.p[i * 2] - o.p[i * 2 - 2], o.p[i * 2 + 1] - o.p[i * 2 - 1]) : 0; if (r && r.v === own[i]) { r.b = i; r.l += l; } else runs.push({ v: own[i], a: i, b: i, l: 0 }); }
    while (runs.length > 1) { let j = 0; runs.forEach((r, i) => { if (r.l < runs[j].l) j = i; }); if (runs[j].l >= 70) break; const t = runs[j - 1] && (!runs[j + 1] || runs[j - 1].l > runs[j + 1].l) ? j - 1 : j + 1; runs[t].a = Math.min(runs[t].a, runs[j].a); runs[t].b = Math.max(runs[t].b, runs[j].b); runs[t].l += runs[j].l; runs.splice(j, 1); for (let i = runs.length - 1; i > 0; i--) if (runs[i].v === runs[i - 1].v) { runs[i - 1].b = runs[i].b; runs[i - 1].l += runs[i].l; runs.splice(i, 1); } }
    for (const r of runs) if (r.v) out.push({ ...o, p: o.p.slice(r.a * 2, r.b * 2 + 2) });
  }
  return out;
}
