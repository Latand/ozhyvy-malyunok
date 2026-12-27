/* The gallery: a column of sections on the left, an even grid of sheets on the right. */
const SECT = [
  { name: 'малюнки', bg: '#ffcb45', side: '#f7b21f', ink: '#7a4a00', ids: ['vuhastyk', 'm_kit', 'm_more', 'm_zay', 'm_pes', 'm_dim', 'm_pole', 'm_lys', 'm_ryb', 'm_cher', 'm_met', 'm_sova'], icon: 'vuhastyk', at: [500, 330, 1.45] },
  { name: 'єдинороги', bg: '#c9b3ff', side: '#a98af0', ink: '#43208f', ids: ['u_kryla', 'u_maliuk', 'u_veselka', 'u_puhn', 'u_sonko', 'u_more', 'u_tanok', 'u_zyma', 'u_kit', 'u_kvity', 'u_solod', 'u_zirok'], icon: 'u_kvity', at: [480, 420, 1.1] },
  { name: 'звірята', bg: '#a8e07a', side: '#7fc552', ink: '#2c5a10', ids: ['z_panda', 'z_dyno', 'z_pingvin', 'z_lev', 'z_zhaba', 'z_izhak', 'z_vosm', 'z_zhyraf'], icon: 'z_panda', at: [430, 380, 1.4] },
  { name: 'казка', bg: '#8fd0ff', side: '#5fb0ee', ink: '#0f4577', ids: ['f_drakon', 'f_rusalka', 'f_zamok', 'f_feya', 'f_prynts', 'f_hnom', 'f_lytsar', 'f_zhar'], icon: 'f_drakon', at: [480, 400, 1.3] },
  { name: 'монстрики', bg: '#4fd3b6', side: '#2fb89a', ink: '#04503f', ids: ['k_puh', 'k_rog', 'k_zhel', 'k_try', 'k_kryl', 'k_dovg', 'k_top', 'k_hmar'], icon: 'k_kryl', at: [500, 470, 1.05] },
  { name: 'машинки', bg: '#ffae7a', side: '#f58a4a', ink: '#7a2d00', ids: ['t_avto', 't_potyah', 't_litak', 't_traktor', 't_robot', 't_kulya'], icon: 't_avto', at: [500, 480, 1.05] },
  { name: 'смаколики', bg: '#ffd0e4', side: '#fba6c9', ink: '#8a1f52', ids: ['s_moroz', 's_keks', 's_kavun', 's_polun', 's_kakao', 's_tort'], icon: 's_moroz', at: [500, 420, 1.15] },
  { name: 'розмальовки', bg: '#ff93b4', side: '#f26f98', ink: '#7a1638', ids: ['r_kit', 'r_zay', 'r_obriy', 'r_lyal', 'r_vovk', 'r_pes', 'r_dim', 'r_ved', 'r_slon', 'r_yed', 'r_kyt', 'r_rak'], icon: 'r_ved', at: [500, 400, 1.2], half: 1 },
  { name: 'темний екран', bg: '#2c2166', side: '#1c1448', ink: '#ffe88a', ids: ['n_1', 'n_zirka', 'n_obriy', 'n_2', 'n_3', 'n_misyats', 'n_4', 'n_5', 'n_6'], icon: 'n_zirka', at: [500, 480, .92] },
];
const sectOf = id => SECT.findIndex(s => s.ids.includes(id));
const PAPER = '#fffdf8', NIGHT = '#120c2b';
const colB = () => H < 480 ? 124 : W < 600 ? 68 : 100, tall = () => W < 600 && H >= 480,     // tall: the brushes stand in a row under the paper
  colW = () => colB() + (scr === Draw && Draw.stage === 2 && !tall() ? (H < 480 ? 104 : 76) : 0), galW = () => H < 480 ? 124 : W < 600 ? 82 : 108;

const PALE = '#9d93c4', PALEN = '#b9a9ff';                    // lines of a sheet that is still to be drawn
/* picture of a sheet, px device pixels wide */
const drawnOf = (id, draft) => { const d = draft && Box.get(id).o.length ? { ...Box.get(id), pt: Box.get(id).pt || 1.5 } : Box.shown(id); return d && d.o.length ? d : null; };
function sheetPic(id, px, draft, blank, cached) {
  const cv = newCanvas(px, px), c = cv.getContext('2d'), m = modeOf(id), k = px / 1040, d = blank ? null : drawnOf(id, draft); c.setTransform(k, 0, 0, k, 20 * k, 20 * k); c.lineCap = c.lineJoin = 'round';
  // A cached drawing already has its paint and ink. Only the automatic tints on
  // a finished, unpainted outline need the original stroke coverage rebuilt.
  const v = d && (cached === undefined ? Views.of(id, d.o) : cached), prepared = d && d.o.some(o => o.k >= 2);
  const personal = d && ownLesson(d.o)>=3;
  const direct = v && (m === 'paint' || (!d.d && !v.pc) || (v.live && (prepared || hasPaint({ pc: v.pc, ops: d.o }))));
  const sh = d && !direct ? new Sheet(id, k, undefined, d.pt).load(d.o, v).catchUp() : null;
  const view = sh || v;
  const put = i => { const b = view.box; c.drawImage(i, b.x, b.y, b.w, b.h); };
  if (direct) c.imageSmoothingQuality = 'high';
  if (m === 'paint') {
    if (view) put(view.ink);
    const page = d && !d.o[0].v2 ? PICS[id] : colourPage(PICS[id]);
    const l = lineSheet(page, Math.round(1000 * k)); c.drawImage(l, 0, 0, 1000, 1000); free(l);
  } else {
    if (!personal && !prepared && (!d || !d.d)) { const l = lineSheet(PICS[id], Math.round(1000 * k), m === 'dark' ? PALEN : PALE, null, true); c.drawImage(l, 0, 0, 1000, 1000); free(l); }
    const own = direct ? !!v.pc : sh && (prepared || hasPaint(sh)), t = d && d.d && !own && !personal;
    if (own) { put(view.pc); drawLive(c, direct ? v.live : liveOf(sh.fx)); }
    if (t) { sh.whole1 = true; sh.tints(c, null, 1); }
    if (view) put(view.ink);
    if (t) sh.tints(c, null, 2);
  }
  if (!personal) drawEyes(c, PICS[id], { glow: m === 'dark' }); if (sh) sh.free(); return cv;
}
/* her drawing is on its way: pale lines and three dots */
function coming(c, im, x, y, w, dark) { c.save(); c.globalAlpha *= .45; c.drawImage(im, x, y, w, w); c.restore(); for (let i = 0; i < 3; i++) disc(c, x + w / 2 + (i - 1) * w * .09, y + w / 2 - Math.max(0, Math.sin(T * 5 - i * .8)) * w * .05, w * .026, ['#ff5b9d', '#ffc531', '#2f9bff'][i]); }
const Gallery = {
  sect: 0, sy: SECT.map(() => 0), v: 0, ty: 0, pics: {}, blink: 0,
  enter() { this.btns = []; this.t0 = T; this.v = 0; this.lastSection = -1; },
  forget(id) { for (const k in this.pics) if (k.startsWith(id + '|') || k.startsWith('-' + id + '|')) { free(this.pics[k]); delete this.pics[k]; } },
  /* High-DPI thumbnails of all nine sections can cost more than the page itself.
     Retain the current section and its icons, drop the other canvases and decoded points. */
  trim(s) {
    if (s === this.lastSection) return;
    this.lastSection = s;
    const ids = SECT[s].ids;
    for (const id in PICS) if (!ids.includes(id)) { Box.release(id); this.forget(id); }
  },
  lay() {
    const x0 = galW(), aw = W - x0, pad = W < 600 ? 12 : 20, gap = W < 600 ? 12 : 18, n = aw >= 820 ? 4 : aw >= 560 ? 3 : aw >= 420 && H < 480 ? 3 : 2, w = (aw - pad * 2 - gap * (n - 1)) / n, h = w + (W < 600 ? 34 : 42), top = W < 600 ? 60 : 74;
    const S = SECT[this.sect], rows = Math.ceil(S.ids.length / n); return { x0, aw, pad, gap, n, w, h, top, max: Math.max(0, top + rows * (h + gap) + pad - H), S };
  },
  rect(i, L = this.lay()) { return { x: L.x0 + L.pad + (i % L.n) * (L.w + L.gap), y: L.top + Math.floor(i / L.n) * (L.h + L.gap) - this.sy[this.sect], w: L.w, h: L.h }; },
  /* the column of sections: two in a row on a phone lying down; it scrolls when they do not all fit */
  cell() { const two = H < 480, x0 = galW(), n = Math.ceil(SECT.length / (two ? 2 : 1)), free = H - (two ? 12 : 20), least = two ? 62 : x0 < 90 ? 90 : 104; let c = Math.min(free / n, two ? 170 : x0 * 1.75); if (c < least) c = Math.max(least, free / (Math.floor(free / least) + .5 > n ? n : Math.floor(free / least - .5) + .5)); return { two, c, n, max: Math.max(0, c * n - free) }; },
  tab(i) { const x0 = galW(), q = this.cell(), y0 = (H - Math.min(H - (q.two ? 12 : 20), q.c * q.n)) / 2 - clamp(this.ty, 0, q.max); return q.two ? { x: i % 2 ? 92 : 32, y: y0 + q.c * (Math.floor(i / 2) + .5), r: 22, f: 0, k: 1.08 } : { x: x0 / 2, y: y0 + q.c * (i + .5) - 14, r: Math.min(x0 * .335, q.c * .31), f: x0 < 90 ? 12 : 14, k: 1.12 }; },
  /* what this frame would look like, in words; '' while something moves or a picture is on its way. The same words again: nothing to paint (loop) */
  still() {
    if (T - this.t0 < 1.6 || this.v || this.drag || this.col) return ''; const L = this.lay(), s = this.sect, y = this.sy[s]; if (y < 0 || y > L.max) return ''; let first = -1;
    for (let i = 0; i < L.S.ids.length; i++) { const id = L.S.ids[i]; if (first < 0 && !Box.has(id)) first = i; const r = this.rect(i, L); if (r.y <= H && r.y + r.h >= 0 && !this.pics[id + '|' + Math.round(r.w * DPR)]) return ''; }
    return [s, y, this.ty, this.press, this.ptab, first, T % 2.6 < .16, W, H, DPR].join();
  },
  draw(c, dt) {
    const L = this.lay(), S = L.S, s = this.sect; this.trim(s);
    if (!this.drag) { this.sy[s] += this.v * dt; this.v *= Math.exp(-dt * 3.2); if (Math.abs(this.v) < 4) this.v = 0; const g = clamp(this.sy[s], 0, L.max); if (g !== this.sy[s]) { this.sy[s] += (g - this.sy[s]) * Math.min(1, dt * 14); this.v *= .7; if (Math.abs(g - this.sy[s]) < .5) this.sy[s] = g; } }
    c.fillStyle = S.bg; c.fillRect(0, 0, W, H);
    word(c, S.name, L.x0 + L.aw / 2, L.top / 2 + 4 - this.sy[s], W < 600 ? 27 : 38, S.ink);
    let made = 0, first = S.ids.findIndex(id => !Box.has(id));
    S.ids.forEach((id, i) => {
      const r = this.rect(i, L); if (r.y > H || r.y + r.h < 0) return; const a = back((T - this.t0) * 3.4 - i * .09); if (a <= 0) return;
      const dark = modeOf(id) === 'dark', px = Math.round(r.w * DPR), key = id + '|' + px;
      if (!this.pics[key] && made < 1) { try { const q = Views.pic(id, px); if (q) { made++; this.pics[key] = q; free(this.pics['-' + key]); delete this.pics['-' + key]; } else if (!this.pics['-' + key]) { made++; this.pics['-' + key] = sheetPic(id, px, false, true); } } catch (e) { console.error(e); this.pics[key] = newCanvas(1, 1); } }
      c.save(); c.translate(r.x + r.w / 2, r.y + r.h / 2); const pr = this.press === i ? .96 : 1; c.scale(a * pr, a * pr); c.translate(-r.w / 2, -r.h / 2);
      rbox(c, 0, 5, r.w, r.h, 18); c.fillStyle = dark ? 'rgba(0,0,0,.35)' : 'rgba(90,30,40,.16)'; c.fill(); rbox(c, 0, 0, r.w, r.h, 18); c.fillStyle = dark ? NIGHT : PAPER; c.fill();
      if (dark) { c.lineWidth = 2; c.strokeStyle = '#5a49b8'; c.stroke(); }
      if (this.pics[key]) c.drawImage(this.pics[key], 0, 0, r.w, r.w); else if (this.pics['-' + key]) coming(c, this.pics['-' + key], 0, 0, r.w, dark);
      if (i === first && this.pics[key] && T % 2.6 < .16 && ownLesson(Box.shown(id)?.o || []) < 3) { c.save(); c.scale(r.w / 1040, r.w / 1040); c.translate(20, 20); const m = PICS[id].eyes || []; c.fillStyle = dark ? NIGHT : PAPER; m.forEach(e => disc(c, e.x, e.y, e.r * 1.2, c.fillStyle)); drawEyes(c, PICS[id], { blink: 1, glow: 0 }); c.restore(); }
      word(c, PICS[id].name, r.w / 2, r.w + (r.h - r.w) * .36, W < 600 ? 17 : 21, dark ? '#ffe88a' : '#4a3a63', 'center', r.w - 14); c.restore();
    });
    // the column
    c.fillStyle = S.side; c.fillRect(0, 0, L.x0, H);
    SECT.forEach((q, i) => {
      const b = this.tab(i), on = i === s, k = (on ? b.k : .94) * (this.ptab === i ? .92 : 1); c.save(); c.translate(b.x, b.y); c.scale(k, k);
      disc(c, 0, 3, b.r + 4, 'rgba(0,0,0,.18)'); disc(c, 0, 0, b.r + (on ? 5 : 3), on ? '#fff' : 'rgba(255,255,255,.55)'); disc(c, 0, 0, b.r, modeOf(q.icon) === 'dark' ? NIGHT : q.half ? '#fff' : q.bg); c.beginPath(); c.arc(0, 0, b.r, 0, 7); c.clip();
      const px = Math.ceil(b.r * 2 * DPR), key = 'tab' + i + '|' + px; if (!this.pics[key]) { const v = newCanvas(px, px), z = v.getContext('2d'); z.scale(px / 1000, px / 1000); { const [ax, ay, ak] = q.at; z.translate(500, 500); z.scale(ak, ak); z.translate(-ax, -ay); } const P = PICS[q.icon]; if (q.half) { drawPic(z, P, 'ready', { only: p => p.i % 3 === 0 }); z.drawImage(lineSheet(P, px * 2), 0, 0, 1000, 1000); } else drawPic(z, P, 'ready'); drawEyes(z, P); this.pics[key] = v; }
      c.drawImage(this.pics[key], -b.r, -b.r, b.r * 2, b.r * 2); c.restore();
      if (b.f) { const p = q.name.split(' '); p.forEach((v, j) => word(c, v, b.x, b.y + b.r * 1.12 + 19 + j * b.f * 1.1, b.f, S.dark || modeOf(S.icon) === 'dark' ? '#fff' : S.ink, 'center', L.x0 - 6)); }
    });
  },
  down(p) {
    if (p.x < galW()) { let b = 0, m = 1e9; SECT.forEach((q, i) => { const t = this.tab(i), d = Math.hypot(t.x - p.x, t.y - p.y); if (d < m) { m = d; b = i; } }); if (m < 70) { this.ptab = b; p.tab = b; } this.col = p; p.ty = this.ty; return; }
    this.drag = p; p.sy = this.sy[this.sect]; this.v = 0; p.lt = T; p.ly = p.y; const L = this.lay(); this.press = L.S.ids.findIndex((id, i) => { const r = this.rect(i, L); return p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h; }); p.hit = this.press;
  },
  move(p) { if (this.col === p) { const dy = p.y - p.y0, m = this.cell().max; if (m && (Math.abs(dy) > 10 || p.scr)) { p.scr = 1; this.ptab = -1; this.ty = clamp(p.ty - dy, 0, m); } return; } if (this.drag !== p) return; const dy = p.y - p.y0; const drift = p.type === 'touch' && p.hit >= 0 ? clamp(this.lay().w*.24,22,34) : 10;
    if (Math.abs(dy) > drift || p.scr) { p.scr = 1; this.press = -1; const L = this.lay(); let n = p.sy - dy; if (n < 0) n *= .4; if (n > L.max) n = L.max + (n - L.max) * .4; this.sy[this.sect] = n; const d = Math.max(.008, T - p.lt); this.v = this.v * .4 + (p.ly - p.y) / d * .6; p.lt = T; p.ly = p.y; } },
  up(p) {
    if (this.col === p) this.col = null; if (p.tab !== undefined) { this.ptab = -1; if (!p.scr && p.x < galW() + 30) { if (this.sect !== p.tab) { this.sect = p.tab; this.t0 = T; } Snd.pop(p.tab * 2); } return; }
    if (this.drag !== p) return; this.drag = null; this.press = -1; if (p.scr) { if (T - p.lt > .09) this.v = 0; this.v = clamp(this.v, -2600, 2600); return; }
    if (p.hit >= 0) {
      const cell = this.rect(p.hit);
      if (p.x < cell.x-4 || p.x > cell.x+cell.w+4 || p.y < cell.y-4 || p.y > cell.y+cell.h+4) return;
      const id = this.lay().S.ids[p.hit]; Snd.pop(4); Chooser.open(id, this.rect(p.hit)); }
  },
  cancel() { this.drag = this.col = null; this.press = this.ptab = -1; },
  wheel(d) { this.sy[this.sect] = clamp(this.sy[this.sect] + d, 0, this.lay().max); this.v = 0; },
};

/* Play, trace, or start colouring immediately. */
const Chooser = {
  open(id, from) { this.id = id; this.from = from; go(this, true); },
  enter() { this.t0 = T; this.wob = 0; this.pic = null; this.stale = false; this.painted = !!Box.read(this.id)?.o.some(o => o.k); Views.fetch(this.id); for (const i of herOnes(this.id).slice(0, 2)) Views.fetch(i); },
  place() {
    const side = H < 480, paint = modeOf(this.id) === 'paint', n = paint ? 2 : 3;
    const pitch = side ? H/n : Math.min(W/n, 166), b = Math.min(106, side ? pitch - 32 : pitch*.72, H*.24);
    const s = side ? Math.min(H-32, W-145) : Math.min(W-36, H-b-110, 520);
    const x = (W-s-(side ? 132 : 0))/2, y = (H-s-(side ? 0 : b+64))/2;
    const B = Array.from({ length: n }, (_, i) => side
      ? [x+s+74, (i+.5)*pitch - 11]
      : [W/2 + (i-(n-1)/2)*pitch, y+s+28+b/2]);
    return { s, x, y, b, B, paint, pitch: side ? 128 : pitch };
  },
  draw(c, dt) {
    const Q = this.place(), a = ease((T - this.t0) * 4), f = this.from || { x: Q.x, y: Q.y, w: Q.s }; Gallery.draw(c, 0); c.fillStyle = `rgba(38,20,70,${.86 * a})`; c.fillRect(0, 0, W, H);
    const id = this.id, dark = modeOf(id) === 'dark', x = f.x + (Q.x - f.x) * a, y = f.y + (Q.y - f.y) * a, s = f.w + (Q.s - f.w) * a;
    rbox(c, x, y, s, s, 24); c.fillStyle = dark ? NIGHT : PAPER; c.fill(); if (!this.pic || this.stale || this.pw !== Q.s) { this.stale = false; const q = Views.pic(id, Math.round(Math.min(Q.s, 520) * DPR), true); if (q) { this.pw = Q.s; free(this.pic); this.pic = q; } } if (this.pic) c.drawImage(this.pic, x, y, s, s); else { const g = Object.keys(Gallery.pics).find(k => k.startsWith(id + '|')) || Object.keys(Gallery.pics).find(k => k.startsWith('-' + id + '|')); if (!g) Gallery.pics['-' + id + '|300'] = sheetPic(id, 300, false, true); else if (g[0] !== '-') c.drawImage(Gallery.pics[g], x, y, s, s); else coming(c, Gallery.pics[g], x, y, s, dark); }
    const tools = Q.paint ? ['joy', 'brush'] : ['joy', 'pen', 'brush'];
    const captions = { joy: 'грати', pen: this.painted ? 'обвести знову' : 'обвести', brush: 'розфарбувати' };
    this.btns = Q.B.map(([x,y], i) => ({ x, y, r: Q.b/2 + 3, id: tools[i], off: T-this.t0 < .16,
      tap: () => i ? Draw.open(id, tools[i] === 'brush', tools[i] === 'pen') : playIt(id) }));
    this.btns.forEach((b, i) => {
      const k = back((T-this.t0)*6 - .18 - i*.17), h = this.wob > T ? Math.abs(Math.sin((this.wob-T)*12))*10 : 0;
      if (k <= 0) return;
      c.save(); c.translate(b.x, b.y-h); c.scale(k,k);
      roundBtn(c, 0, 0, Q.b, b.id, pressed === b.x + ',' + b.y, b.id === 'brush' ? '#ff69ae' : null);
      word(c, captions[b.id], 0, Q.b/2+15, W < 600 || H < 480 ? 17 : 21, '#fff', 'center', Q.pitch-7);
      c.restore();
    });
  },
  still() { const g = T - this.t0 < 1.6 || this.wob > T || this.stale || !this.pic ? '' : Gallery.still(); return g && [g, this.id, this.t0, pressed].join(); },
  down() {}, move() {}, cancel() {},
  up(p) { if (p.far || p.t - this.t0 < .18) return; const Q = this.place(); if (p.x > Q.x && p.x < Q.x + Q.s && p.y > Q.y && p.y < Q.y + Q.s) { Draw.open(this.id, Q.paint || this.painted); } else { Snd.pop(0); go(Gallery, true); } },
};
