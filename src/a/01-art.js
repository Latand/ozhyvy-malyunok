/* Drawing kit. Every picture lives on a 1000 x 1000 sheet and is made of parts, painted back to front. */
const PICS = {}, DARKLINE = '#2d2440';
function ART(id, o) { o.id = id; o.parts.forEach((p, i) => { p.i = i; if (p.d && !Array.isArray(p.d)) p.d = [p.d]; }); PICS[id] = o; }

/* --- curves: each helper returns {p:[[x,y],...], z:closed} --- */
function crv(pts, z) {
  const n = pts.length, out = [], seg = z ? n : n - 1;
  const at = i => z ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < seg; i++) {
    const p1 = at(i), p2 = at(i + 1);
    let p0 = at(i - 1), p3 = at(i + 2);
    // a point written [x,y,1] is a sharp corner
    if (p1[2] || p0 === p1) p0 = [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    if (p2[2] || p3 === p2) p3 = [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const d = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(2, Math.ceil(len / 7));
    for (let j = 0; j < k; j++) {
      const t = t1 + (t2 - t1) * j / k, r = [];
      for (const c of [0, 1]) {
        const a1 = (t1 - t) / (t1 - t0) * p0[c] + (t - t0) / (t1 - t0) * p1[c], a2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c], a3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
        const b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2, b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3;
        r.push((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2);
      }
      out.push(r);
    }
  }
  if (!z) out.push(pts[n - 1].slice(0, 2));
  return { p: out, z: !!z };
}
const S = (...pts) => crv(pts, true);              // closed smooth shape through points
const L = (...pts) => crv(pts, false);             // open smooth line through points
const G = (...pts) => crv(pts.map(p => [p[0], p[1], 1]), true);  // closed shape with straight sides
const E = (cx, cy, rx, ry = rx, rot = 0) => {      // ellipse, rot in degrees; starts at the top
  const n = Math.max(12, Math.ceil(Math.PI * (rx + ry) / 8)), a = rot * Math.PI / 180, p = [];
  for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI - Math.PI / 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry; p.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]); }
  return { p, z: true };
};
const A = (cx, cy, rx, ry, from, to) => {          // arc in degrees, 0 = right, 90 = down
  const n = Math.max(6, Math.ceil(Math.abs(to - from) / 180 * Math.PI * (rx + ry) / 2 / 7)), p = [];
  for (let i = 0; i <= n; i++) { const t = (from + (to - from) * i / n) * Math.PI / 180; p.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
  return { p, z: false };
};
const R = (x, y, w, h, r = 20) => {                // rounded rectangle
  const p = [], c = (cx, cy, f) => { for (let i = 0; i <= 5; i++) { const t = (f + i * 18) * Math.PI / 180; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } };
  c(x + w - r, y + r, -90); c(x + w - r, y + h - r, 0); c(x + r, y + h - r, 90); c(x + r, y + r, 180);
  const out = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); });
  return { p: out, z: true };
};
const M = (c, axis = 500) => ({ p: c.p.map(q => [2 * axis - q[0], q[1]]), z: c.z });   // mirror left to right
const TF = (c, dx, dy, k = 1, rot = 0, cx = 500, cy = 500) => {                            // move, scale, turn
  const a = rot * Math.PI / 180;
  return { p: c.p.map(q => { const x = (q[0] - cx) * k, y = (q[1] - cy) * k; return [cx + dx + x * Math.cos(a) - y * Math.sin(a), cy + dy + x * Math.sin(a) + y * Math.cos(a)]; }), z: c.z };
};

/* --- colour --- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return hex(a.map((v, i) => v + (b[i] - v) * t)); };
const darker = (c, t = .38) => { const [r, g, b] = rgb(c); return mix(c, r > b ? '#5a1030' : '#1c1458', t); };

/* --- drawing --- */
function trail(ctx, d) { ctx.beginPath(); for (const c of d) { c.p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); if (c.z) ctx.closePath(); } }
const isLine = p => !p.d.some(c => c.z);
const bounds = d => { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const q of d) for (const v of q.p) { if (v[0] < a) a = v[0]; if (v[0] > c) c = v[0]; if (v[1] < b) b = v[1]; if (v[1] > e) e = v[1]; } return [a, b, c, e]; };
/* a line that swells in the middle and thins out at the ends, as a brush leaves it. tap 1: both ends thin; 2: thick at the start */
function taper(ctx, d, w, tap = 1) {
  for (const c of d) {
    const P = c.p, n = P.length; if (n < 2) continue; let L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[n - 1] || 1, a = [], b = [];
    for (let i = 0; i < n; i++) { const q = P[Math.max(0, i - 1)], r = P[Math.min(n - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, nx = -(r[1] - q[1]) / l, ny = (r[0] - q[0]) / l, t = L[i] / T, h = w / 2 * Math.max(.14, tap === 2 ? Math.pow(1 - t, .7) : Math.pow(Math.sin(Math.PI * Math.min(.98, Math.max(.02, t))), .6)); a.push([P[i][0] + nx * h, P[i][1] + ny * h]); b.unshift([P[i][0] - nx * h, P[i][1] - ny * h]); }
    ctx.beginPath(); a.concat(b).forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill();
  }
}
/* fill with soft colour, a shadow on the lower right and light on the upper left, all inside the shape */
function volume(ctx, d, f, f2, flat) {
  const B = bounds(d), m = Math.min(B[2] - B[0], B[3] - B[1]); trail(ctx, d);
  if (f2) { const g = ctx.createLinearGradient(0, B[1], 0, B[3]); g.addColorStop(0, f); g.addColorStop(1, f2); ctx.fillStyle = g; } else ctx.fillStyle = f; ctx.fill(); if (flat) return;
  const k = Math.max(5, Math.min(30, m * .085)), al = ctx.globalAlpha; ctx.save(); ctx.clip();
  const rim = (x, y, col, a) => { ctx.beginPath(); ctx.rect(B[0] - 90, B[1] - 90, B[2] - B[0] + 180, B[3] - B[1] + 180); for (const c of d) { if (!c.z) continue; c.p.forEach((q, i) => i ? ctx.lineTo(q[0] + x, q[1] + y) : ctx.moveTo(q[0] + x, q[1] + y)); ctx.closePath(); } ctx.fillStyle = col; ctx.globalAlpha = al * a; ctx.fill('evenodd'); };
  rim(-k * .75, -k, darker(f2 || f, .75), .24); rim(-k * .3, -k * .4, darker(f2 || f, .75), .16); rim(k * .5, k * .62, '#ffffff', .42); ctx.restore();
}
/* the outline: a coloured line, a touch heavier below */
function outline(ctx, d, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; trail(ctx, d); ctx.stroke(); if (w >= 8) { ctx.save(); ctx.translate(w * .13, w * .2); trail(ctx, d); ctx.stroke(); ctx.restore(); } }
/* parts with `on` are painted inside their parent, right after its colour and before its outline */
const kids = (pic, p) => p.n ? (pic._k || (pic._k = {}))[p.n] || (pic._k[p.n] = pic.parts.filter(q => q.on === p.n)) : [];
/* style: 'ready' (coloured in), 'lines' (black and white sheet; o.ink(p) says which parts get a line) */
function drawPic(ctx, pic, style = 'ready', o = {}) {
  ctx.lineJoin = ctx.lineCap = 'round'; const has = new Set(pic.parts.map(p => p.n).filter(Boolean));
  const one = (p, sub) => {
    if (!p.d) return; const line = isLine(p), K = kids(pic, p);
    if (style === 'ready') {
      const col = p.ln || (p.f ? darker(p.f, .56) : DARKLINE);
      if (p.soft) {
        const [x,y,rx,ry,a]=p.soft;
        ctx.save(); ctx.translate(x,y); ctx.rotate(a); ctx.scale(rx,ry);
        const fade=ctx.createRadialGradient(0,0,0,0,0,1);
        fade.addColorStop(0,p.f);fade.addColorStop(1,p.f.slice(0,7)+'00');
        ctx.fillStyle=fade; ctx.fillRect(-1,-1,2,2); ctx.restore();
      } else if (!line && p.f) volume(ctx, p.d, p.f, p.f2, p.no || p.flat || p.solid || sub);
      if (K.length) { ctx.save(); trail(ctx, p.d); ctx.clip(); K.forEach(q => one(q, true)); ctx.restore(); }
      if (p.no) return; const w = p.w || (line ? 9 : sub ? 0 : 13); if (!w) return;
      if (line && p.tap) { ctx.fillStyle = col; taper(ctx, p.d, w, p.tap); } else outline(ctx, p.d, col, w);
    } else {
      if (p.no || p.ornament) return; const col = o.line || DARKLINE, w = p.paintWidth || (p.solid ? 5 : line ? Math.min(10, p.w || 9) : sub ? 8 : p.s || !o.thin ? 13 : 9), kw = o.kw || 1, show = !o.ink || o.ink(p);
      if (!line) { trail(ctx, p.d); ctx.fillStyle = p.solid && show ? col : '#ffffff'; ctx.fill(); }
      if (K.length) { ctx.save(); trail(ctx, p.d); ctx.clip(); K.forEach(q => one(q, true)); ctx.restore(); }
      if (!show) return; if (line && p.tap) { ctx.fillStyle = col; taper(ctx, p.d, w * 1.15 * kw, p.tap); } else { ctx.strokeStyle = col; ctx.lineWidth = w * kw; trail(ctx, p.d); ctx.stroke(); }
    }
  };
  for (const p of pic.parts) if (!(p.on && has.has(p.on)) && !(o.only && !o.only(p))) one(p, false);
}
/* eyes are separate so that they can blink and look around. o: {x,y look -1..1, blink 0..1, glow} */
/* Glazed eyes of the little reef sharks. Keep the eyelids independent of
   the paint layer so a finished drawing can follow the finger and blink. */
function plushEye(c, e, lx, ly, blink, glow) {
  const k = e.r / 50, dir = e.lash || 1, ink = glow ? '#fff' : '#221b3b';
  c.save(); c.translate(e.x,e.y); c.rotate((e.rot || 0)*Math.PI/180); c.scale(k,k*(e.k || 1));
  const shut = e.shut || blink>.90, h = shut ? 0 : 1-blink;
  if (!shut) {
    c.save(); c.translate(0,23*blink); c.scale(1,h);
    const shell = [S([-50,13],[-46,-19],[-24,-45],[6,-52],[37,-39],[52,-6],[48,20],[31,38],[0,41],[-33,36])];
    volume(c,shell,'#c4b4c9','#fffafa',true); c.save(); trail(c,shell); c.clip();
    const x=4+lx*8, y=ly*8-1;
    const g=c.createLinearGradient(0,-40,0,43);
    g.addColorStop(0,'#100e26');g.addColorStop(.48,'#181736');g.addColorStop(.87,e.c);g.addColorStop(1,'#aef1fd');
    discEye(x,y,44,g); discEye(x,y-6,36,'#0d0d23');
    discEye(x-14,y-22,12,'#fff');discEye(x+18,y+16,5,'#ffffffee');discEye(x-26,y-5,4,'#fff');
    c.restore(); outline(c,shell,ink,4);
    c.fillStyle=ink; taper(c,[L([-51,23],[-47,-21],[-25,-46],[5,-54],[40,-39],[53,-11],[48,22])],13);
    c.restore();
  } else {
    c.fillStyle=ink; taper(c,[L([-58,-1],[-37,17],[-5,23],[33,18],[57,1])],14);
  }
  c.scale(dir,1); c.fillStyle=ink;
  for (let i=0;i<3;i++) {
    const x=shut ? 25+i*10 : 27+i*9, y=shut ? 19-i*4 : (-44+i*15)*h+23*blink;
    taper(c,[L([x,y],[x+14,y-4],[x+23-i*2,y-20+i*2])],9,2);
  }
  c.restore();
  function discEye(x,y,r,f){ c.fillStyle=f; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }
}
function drawEyes(ctx, pic, o = {}) {
  const lx = o.x || 0, ly = o.y || 0, b = o.blink || 0;
  for (const e of pic.eyes || []) {
    if (e.t === 'plush') { plushEye(ctx,e,lx,ly,b,!!o.glow); continue; }
    const { x, y, r } = e, ry = r * (e.k || 1.18), ink = o.glow ? '#fff' : '#2a1c3d';
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    if (o.glow) { const g = ctx.createRadialGradient(x, y, r * .8, x, y, r * 1.6); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 7); ctx.fill(); }
    if (e.t === 'joy') { ctx.fillStyle = ink; taper(ctx, [{ p: arcPts(x, y + r * .5, r, r * 1.05, 195, 345) }], Math.max(10, r * .3)); }                      // laughing: two little arches
    else if (e.t === 'bead' && !(b > .85 || e.shut)) {                                                                                                      // one dark shiny bead, no white
      const h = ry * (1 - b * .8), px = x + lx * r * .1, py = y + ly * r * .1, g = ctx.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, '#1c1030'); g.addColorStop(.55, '#1c1030'); g.addColorStop(1, e.c || '#5a3f8c'); if (o.glow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.18, h * 1.16, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, h, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px + r * .3, py - h * .36, r * .3, r * .34, .3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px - r * .34, py + h * .34, r * .15, 0, 7); ctx.fill();
    }
    else if (b > .85 || e.shut) { ctx.fillStyle = ink; taper(ctx, [{ p: arcPts(x, y - r * .3, r * .95, r * .8, 12, 168) }], Math.max(9, r * .26)); }
    else {
      const h = ry * (1 - b * .8); ctx.beginPath(); ctx.ellipse(x, y, r, h, 0, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.save(); ctx.clip();
      const px = x + lx * r * .24, py = y + ly * r * .24 + r * .04, pr = r * .8, c = e.c || '#6a4bd0', g = ctx.createLinearGradient(0, py - pr, 0, py + pr); g.addColorStop(0, mix(c, '#160b2e', .62)); g.addColorStop(.55, c); g.addColorStop(1, mix(c, '#ffffff', .55));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, pr * .94, pr * 1.04, 0, 0, 7); ctx.fill(); ctx.lineWidth = r * .07; ctx.strokeStyle = mix(c, '#160b2e', .7); ctx.stroke();
      ctx.fillStyle = '#160b2e'; ctx.beginPath(); ctx.ellipse(px, py, pr * .5, pr * .58, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(px, py + pr * .68, pr * .5, pr * .2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(40,20,80,.2)'; ctx.beginPath(); ctx.ellipse(x, y - h * 1.05, r * 1.15, h * .52, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px + pr * .34, py - pr * .42, pr * .3, pr * .34, .3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px - pr * .4, py + pr * .3, pr * .14, 0, 7); ctx.fill(); ctx.restore();
      if (e.t === 'sleepy') { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r, h, 0, 0, 7); ctx.clip(); ctx.fillStyle = e.lid || '#cdb9ea'; ctx.beginPath(); ctx.ellipse(x, y - h * .95, r * 1.5, h * .95, 0, 0, 7); ctx.fill(); ctx.lineWidth = Math.max(5, r * .13); ctx.strokeStyle = ink; ctx.stroke(); ctx.restore(); }   // a heavy half-closed lid
      ctx.lineWidth = Math.max(3.5, r * .08); ctx.strokeStyle = ink; ctx.beginPath(); ctx.ellipse(x, y, r, h, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = ink; taper(ctx, [{ p: arcPts(x, y, r * 1.02, h * 1.02, 188, 352) }], Math.max(9, r * .27));        // the heavy upper lid
    }
    if (e.lash) { ctx.fillStyle = ink; const h = b > .85 ? 0 : 1; for (const [a, l] of [[-58, .5], [-34, .62], [-10, .5]]) { const t = a * Math.PI / 180, c = Math.cos(t) * e.lash, s = Math.sin(t); taper(ctx, [{ p: [0, .25, .5, .75, 1].map(q => [x + c * r * (.96 + l * q), y + (h ? s * ry * (.96 + l * q * .8) : r * .1) - r * .16 * q * q]) }], Math.max(7, r * .17), 2); } }
    ctx.restore();
  }
}
const arcPts = (x, y, rx, ry, a, b) => { const p = []; for (let i = 0; i <= 16; i++) { const t = (a + (b - a) * i / 16) * Math.PI / 180; p.push([x + Math.cos(t) * rx, y + Math.sin(t) * ry]); } return p; };

/* --- what a child traces: for each step, the bits of outline that later parts do not cover --- */
let probe = null;
function steps(pic) {
  if (pic._st) return pic._st;
  probe = probe || newCanvas(8, 8).getContext('2d');
  const sh = pic.parts.map(p => { if (!p.d || isLine(p) || p.no || p.on) return null; const q = new Path2D(); for (const c of p.d) { if (!c.z) continue; c.p.forEach((a, i) => i ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1])); q.closePath(); } return q; });
  const map = new Map();
  for (const p of pic.parts) {
    if (!p.s) continue;
    for (const c of p.d) {
      const pts = []; let acc = 0, last = null;                       // even spacing, about 10 units
      const src = c.z ? c.p.concat([c.p[0]]) : c.p;
      for (const q of src) { if (last) { let l = Math.hypot(q[0] - last[0], q[1] - last[1]); while (acc + l >= 10) { const t = (10 - acc) / l; last = [last[0] + (q[0] - last[0]) * t, last[1] + (q[1] - last[1]) * t]; pts.push(last); l = Math.hypot(q[0] - last[0], q[1] - last[1]); acc = 0; } acc += l; } else pts.push(q); last = q; }
      const vis = pts.map(q => !sh.some((s, j) => s && j > p.i && probe.isPointInPath(s, q[0], q[1])));
      let runs = [], cur = null;
      pts.forEach((q, i) => { if (vis[i]) { if (!cur) runs.push(cur = []); cur.push(q); } else cur = null; });
      if (c.z && runs.length > 1 && vis[0] && vis[pts.length - 1]) runs[0] = runs.pop().concat(runs[0]);
      else if (c.z && runs.length === 1 && vis.every(v => v)) runs[0].push(pts[0]);
      runs = runs.filter(r => r.length >= 4);
      if (runs.length) { if (!map.has(p.s)) map.set(p.s, { s: p.s, runs: [], parts: [] }); const m = map.get(p.s); m.runs.push(...runs); if (!m.parts.includes(p.i)) m.parts.push(p.i); }
    }
  }
  return pic._st = [...map.values()].sort((a, b) => a.s - b.s);
}

/* --- places to colour: number every closed area of the black and white sheet --- */
/* Versioned colouring pages. Legacy saves use their original numbered regions.
   The scenery's invisible card also contains construction marks: keep just the frame. */
function colourPage(pic, fine = true) {
  // Keep IDs stable for the first generation of gap-closing pages.
  const slot = fine ? '_finePage' : '_page';
  if (!pic[slot]) {
    const parts = pic.parts.map(p => {
      if (p.role === 'frame' && p.no) return { ...p, no: 0, d: [p.d[0]] };
      return p.colourD ? { ...p, d: p.colourD } : p;
    });
    if (pic.colourJoins) parts.push({ d: pic.colourJoins, i: parts.length });
    pic[slot] = { id: pic.id, parts, modern: true, least: fine ? 25 : 40 };
  }
  return pic[slot];
}

/* Close hairline breaks in the barrier, then restore the original thickness.
   A square radius of two cells joins gaps of up to eight drawing units. */
function sealGaps(open) {
  const tmp = new Uint8Array(open.length);
  for (const v of [0, 1]) {
    for (let y = 0; y < RN; y++) for (let x = 0, i = y * RN; x < RN; x++, i++) {
      tmp[i] = x < 2 || x >= RN - 2 ? open[i] :
        open[i] === v || open[i-1] === v || open[i+1] === v || open[i-2] === v || open[i+2] === v ? v : 1-v;
    }
    for (let i = 2 * RN; i < open.length - 2 * RN; i++) {
      open[i] = tmp[i] === v || tmp[i-RN] === v || tmp[i+RN] === v || tmp[i-2*RN] === v || tmp[i+2*RN] === v ? v : 1-v;
    }
  }
}

const RN = 500;
function regions(pic) {
  if (pic._rg) return pic._rg;
  const cv = newCanvas(RN, RN), x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, RN, RN); x.scale(RN / 1000, RN / 1000);
  if (pic.walls) pic.walls(x); else drawPic(x, pic, 'lines');
  const im = x.getImageData(0, 0, RN, RN).data, N = RN * RN, size = [0], q = new Int32Array(N);
  cv.width = cv.height = 0;
  const open = new Uint8Array(N), lab = new Uint16Array(N);
  for (let i = 0; i < N; i++) open[i] = im[i * 4] > 128 ? 1 : 0;
  if (pic.modern) sealGaps(open);
  if (pic.walls && pic.modern) {
    pic.barrier = new Uint8Array(GN*GN);
    for(let y=0;y<GN;y++) for(let x=0;x<GN;x++)
      pic.barrier[y*GN+x]=1-open[(y*2+1)*RN+2*x+1];
  }
  let n = 0, h = 0, t = 0;
  // Keep the neighbour order stable: old saves refer to these IDs by number.
  const add = (i, id, flood) => {
    if (!lab[i] && (!flood || open[i])) { lab[i] = id; q[t++] = i; }
  };
  const expand = flood => {
    while (h < t) {
      const i = q[h++], cx = i % RN, id = lab[i];
      if (cx) add(i-1, id, flood);
      if (cx < RN-1) add(i+1, id, flood);
      if (i >= RN) add(i-RN, id, flood);
      if (i < N-RN) add(i+RN, id, flood);
    }
  };
  for (let i = 0; i < N; i++) {
    if (!open[i] || lab[i]) continue;
    h = t = 0; add(i, n+1, true); expand(true);
    if (t < (pic.least || 60)) { for (let k = 0; k < t; k++) { lab[q[k]] = 0; open[q[k]] = 0; } }
    else size[++n] = t;
  }
  // A stroke across a blank page can divide the background into several
  // pieces. A paper edge is not a wall. Keep all open pieces unfillable.
  let outside = 0;
  if (pic.freehand) {
    const ids = new Uint16Array(n+1);
    for (let i=0;i<RN;i++) {
      ids[lab[i]] = ids[lab[N-1-i]] = ids[lab[i*RN]] = ids[lab[(i+1)*RN-1]] = 1;
    }
    ids[0] = 0;
    const old = size.slice();
    outside = 1; size.length = 2; size[1] = 0;
    for (let j=1;j<=n;j++) {
      if (ids[j]) size[1] += old[j];
      else { ids[j] = size.length; size.push(old[j]); }
    }
    for (let i=0;i<N;i++) lab[i] = ids[lab[i]];
    n = size.length-1;
  }
  // Lines belong to the nearest area, so paint reaches under the ink.
  h = t = 0;
  for (let i = 0; i < N; i++) if (lab[i]) {
    const cx = i % RN;
    if ((cx > 0 && !lab[i-1]) || (cx < RN-1 && !lab[i+1]) || (i >= RN && !lab[i-RN]) || (i < N-RN && !lab[i+RN])) q[t++] = i;
  }
  expand(false);
  return pic._rg = { lab: n > 255 ? lab : new Uint8Array(lab), n, size, bg: outside || lab[0] };
}
