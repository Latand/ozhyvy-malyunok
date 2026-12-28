/* The house: tap a window or the door and see who lives there. */
const House = {
  leave() { free(this.bg, this.sp && this.sp.cv, ...(this.holes || []).map(q => q.s && q.s.cv)); this.bg = this.sp = this.holes = null; },
  enter() { this.src = mineOf(this.id); this.t0 = T; this.last = T; this.party = 0; this.end = 0; this.who = 0; this.lay(true); },
  lay(first) {
    free(this.bg); this.bg = scenery('meadow'); const pic = PICS[this.id]; if (first) { const s = this.sp = sprite(this.id, clamp(Math.min(H * .84, W * 1.02) / 1000 * DPR, .3, 1.2), this.src), q = pic.door, z = s.k, im = pixel(s.cv, Math.round((q[0] - q[2] * .3 + PAD) * z), Math.round((q[1] + q[3] * .36 + PAD) * z)); this.leaf = this.src && im[3] > 200 ? hex([im[0], im[1], im[2]]) : null; }
    const sp = this.sp; this.h = Math.min(H * .84, (W - 16) * sp.h / sp.w); this.k = this.h / sp.h; this.y = H * .955; this.x0 = W / 2 - (sp.box.x0 + sp.box.x1) / 2 * this.k; this.y0 = this.y - sp.box.y1 * this.k;
    const old = this.holes; this.holes = [...pic.wins.map(w => [...w, 0]), [...pic.door, 1]].map((q, i) => ({ x: this.x0 + q[0] * this.k, y: this.y0 + q[1] * this.k, w: q[2] * this.k, h: q[3] * this.k, door: q[4], round: !q[4] && i === 2, open: !first && old ? old[i].open : 0, a: !first && old ? old[i].a : 0, s: !first && old ? old[i].s : null }));
  },
  resize() { this.lay(); },
  guest() {
    // A window needs one visitor, not a full replay of every drawing in the album.
    const ready = ['vuhastyk', 'm_kit', 'k_rog', 'm_zay', 'r_ved', 'k_puh', 'm_pes', 'k_try', 'm_sova', 'k_hmar', 'r_lyal'];
    const all = [...new Set([...herOnes(this.id), ...ready])];
    let id, s;
    for (let n = 0; n < 3; n++) {
      const candidate = all[this.who++ % all.length];
      if (Views.handy(candidate)) { id = candidate; s = Box.shown(id); break; }
    }
    // The whole collection may still be loading.
    if (!id) id = ready[Math.floor(this.who / 3) % ready.length];
    return Object.assign(sprite(id, clamp(this.holes[0].h * 2 / 1000 * DPR, .2, .6), s && s.d ? s : null), { id });
  },
  draw(c, dt) {
    lay1(c, this.bg); const party = T < this.party, k = back((T - this.t0) * 2);
    c.save(); c.translate(W / 2, this.y); c.scale(1, k); c.translate(-W / 2, -this.y); putSprite(c, this.sp, W / 2, this.y, this.h, { rot: party ? Math.sin(T * 8) * .012 : 0 });
    this.holes.forEach((q, i) => {
      q.a += ((q.open ? 1 : 0) - q.a) * Math.min(1, dt * 9); if (q.a < .02) { if (!this.holes.some(e => e.open) && T - this.last > 2 && i === Math.floor(T / 1.4) % this.holes.length) { const t = T % 1.4; c.globalAlpha = Math.max(0, .75 - t * .8); c.lineWidth = 4 + t * 4; c.strokeStyle = '#fff'; this.shape(c, q, 4 + t * 12); c.stroke(); c.globalAlpha = 1; } return; }
      const inn = -(this.src ? 14 : 8) * this.k; c.save(); this.shape(c, q, inn); c.fillStyle = '#4a2f6b'; c.fill(); c.clip(); const g = c.createRadialGradient(q.x, q.y, 2, q.x, q.y, q.h * .8); g.addColorStop(0, '#ffe9a0'); g.addColorStop(1, '#ff9f4a'); c.fillStyle = g; c.globalAlpha = q.a; c.fillRect(q.x - q.w, q.y - q.h, q.w * 2, q.h * 2); c.globalAlpha = 1;
      if (q.s) { const s = q.s, hh = q.door ? Math.min(q.h * .92, q.w * .96 * s.h / s.w) : q.w * 1.02 * s.h / s.w, y = q.door ? q.y + q.h / 2 : q.y - q.h * .44 + hh, hop = party ? Math.abs(Math.sin(T * 8 + i)) * q.h * .1 : 0; putSprite(c, s, q.x + Math.sin(T * 2 + i) * q.w * .03, y + (1 - back(q.a)) * hh - hop, hh, { rot: Math.sin(T * (party ? 8 : 2.4) + i) * .05, blink: (T + i * .9) % 2.9 < .13 ? 1 : 0, lx: Math.sin(T * .8 + i) }); }
      c.restore();
      if (q.door) { c.save(); c.fillStyle = darker(this.leaf || PICS[this.id].leaf || '#3fb5a8', .25); const w = q.w * (1 - q.a) + q.w * .12; rbox(c, q.x - q.w / 2 - w * q.a * .9, q.y - q.h / 2, Math.max(4, w), q.h, 5); c.fill(); c.restore(); }
    }); c.restore();
    this.btns = [xBtn()]; drawX(c, this.btns[0]); if (party && Math.random() < dt * 5) Fx.rain(W, 6); Fx.draw(c, dt);
    if (this.end && T > this.end) { this.end = 0; this.holes.forEach(q => { q.open = 0; }); this.last = T; }
    if (T - this.last > 5 && !this.holes.some(e => e.open)) { const q = this.holes[0], t = (T - this.last) % 2; thing(c, 'hand', q.x + 14, q.y + 34 - (t < .3 ? t * 30 : 0), W < 600 ? 60 : 80, -.2); }
  },
  shape(c, q, o) { if (q.round) { c.beginPath(); c.ellipse(q.x, q.y, q.w / 2 + o, q.h / 2 + o, 0, 0, 7); } else if (PICS[this.id].id === 'r_dim') { const w = q.w / 2 + o, t = q.y - q.h / 2 - o, r = Math.min(w, q.h * .5); c.beginPath(); c.moveTo(q.x - w, q.y + q.h / 2 + o); c.lineTo(q.x - w, t + r); c.quadraticCurveTo(q.x - w, t, q.x, t); c.quadraticCurveTo(q.x + w, t, q.x + w, t + r); c.lineTo(q.x + w, q.y + q.h / 2 + o); c.closePath(); } else rbox(c, q.x - q.w / 2 - o, q.y - q.h / 2 - o, q.w + o * 2, q.h + o * 2, 14 * this.k * 2); },
  down() {}, move() {}, cancel() {},
  up(p) {
    if (p.far) return; let b = null, m = 1e9; this.holes.forEach(q => { const dx = Math.max(0, Math.abs(p.x - q.x) - q.w / 2), dy = Math.max(0, Math.abs(p.y - q.y) - q.h / 2), d = Math.hypot(dx, dy); if (d < m) { m = d; b = q; } }); this.last = T;
    if (m > 26) { Fx.burst(p.x, p.y, 6, ['#fff', '#ffe15c'], 120); Snd.pop(3); return; } if (T < this.party) return; b.open = b.open ? 0 : 1; if (b.open) { if (b.s) free(b.s.cv); b.s = this.guest(); Snd.knock(); setTimeout(() => Snd.laugh(voice(b.s.id)), 160); Fx.burst(b.x, b.y, 10, null, 160); } else Snd.pop(1);
    if (this.holes.every(q => q.open)) { this.party = T + 3.6; this.end = T + 4.2; Snd.win(); Fx.rain(W); }
  },
};

/* The horizons: the sun goes up and down under the finger, day turns into evening and night. */
const Horizon = {
  leave() { free(this.her, ...Object.values(this.flat || {})); this.her = null; this.flat = {}; free(...Object.values(this.sp || {}).flatMap(s => [s.cv, s.dusk])); this.sp = {}; },
  enter() {
    const id = this.id, pic = PICS[id]; this.src = mineOf(id); this.t0 = T; this.last = T; this.field = pic.play === 'field'; this.night = pic.play === 'night'; this.touch = null; this.moved = 0; this.fish = []; this.stars = []; this.flowers = []; this.rainT = 0; this.boatHop = 0; this.birds = [];
    const K = clamp(Math.min(W, H * 1.15) / 1000 * DPR, .3, 1.1), roles = [...new Set(pic.parts.map(p => p.role).filter(Boolean))]; this.sp = {}; const sh = this.src ? new Sheet(id, K, undefined, this.src.pt).load(this.src.o, Views.of(id, this.src.o)).catchUp() : null, ed = modeOf(id) === 'dark' ? 0 : 0;
    for (const r of roles) if (r !== 'frame') this.sp[r] = sprite(id, K, this.src, p => p.role === r, ed, sh); const sh2 = sh;
    this.col = {}; if (this.src) {
      const sh = new Sheet(id, .25, undefined, this.src.pt); sh.load(this.src.o, Views.of(id, this.src.o)).catchUp(); if (sh.pg && (sh.mode === 'paint' || hasPaint(sh))) { const ac = areaColours(sh), own = areaParts(sh.pg), wv = []; own.forEach((pi, r) => { if (pi === undefined || !ac[r]) return; const p = pic.parts[pi], low = sh.pg._at[r][1] > 560; if (p.role === 'frame' && !low) this.col.sky = ac[r]; if (p.role === 'frame' && low && !wv[0]) wv[0] = { n: 0, c: ac[r] }; if (p.role === 'wave') { const j = pic.parts.filter(q => q.role === 'wave').indexOf(p); if (!wv[j] || sh.all[r] > wv[j].n) wv[j] = { n: sh.all[r], c: ac[r] }; } }); this.col.sea = []; wv.forEach((v, j) => { this.col.sea[j] = v.c; }); } sh.free();
      free(this.her); this.her = null; if (sh2 && sh2.pc && hasPaint(sh2)) { const own = areaParts(sh2.pg), v = newCanvas(sh2.pc.width, sh2.pc.height), z = v.getContext('2d'); own.forEach((pi, r) => { if (pi === undefined || pic.parts[pi].role !== 'frame') return; const t = newCanvas(v.width, v.height), q = t.getContext('2d'); q.drawImage(sh2.pc, 0, 0); sh2.unit(q); q.globalCompositeOperation = 'destination-in'; q.drawImage(sh2.mask(r), 0, 0, 1000, 1000); z.drawImage(t, 0, 0); free(t); }); this.her = v; } if (sh2) sh2.free();
    }
    this.lay(); const o = pic.orb; { const v = this.sp[this.night ? 'moon' : 'sun'].cv, z = v.width / (1000 + PAD * 2), im = pixel(v, Math.round((o[0] + PAD) * z), Math.round((Math.min(o[1], 560) - o[2] * .4 + PAD) * z)); this.sunC = im[3] > 200 ? `rgb(${im[0]},${im[1]},${im[2]})` : '#ffd84a'; } this.sx = W * o[0] / 1000; this.sy = Math.max(this.HY - H * .34, o[3] * this.ok + 14); this.from = this.HY - (560 - o[1]) * this.k;
  },
  /* a layer that never moves is stretched once, onto a strip as wide as the screen (y0 to y1), and copied after that. paint draws it in points */
  strip(c, name, y0, y1, paint) {
    const F = this.flat = this.flat || {}, Y = Math.max(0, Math.floor(y0 * DPR)), h = Math.min(main.height, Math.ceil(y1 * DPR)) - Y; if (h < 1) return; let v = F[name];
    if (!v) { v = F[name] = newCanvas(main.width, h); const z = v.getContext('2d'); z.setTransform(DPR, 0, 0, DPR, 0, -Y); paint(z); } lay1(c, v, 0, Y);
  },
  lay() { free(...Object.values(this.flat || {})); this.flat = {}; this.HY = Math.round(H * .56); this.k = Math.min(W, H * 1.15) / 1000; const o = PICS[this.id].orb; this.ok = Math.min(this.k, this.HY * .4 / o[3]); },
  resize() { const a = this.sx / (this.w0 || W); this.lay(); this.sx = clamp(this.sx, 0, W); this.sy = clamp(this.sy, H * .1, this.low()); },
  low() { return this.HY + PICS[this.id].orb[2] * this.ok * 1.9 + 30; },
  day() { return clamp((this.HY + PICS[this.id].orb[2] * this.ok * .6 - this.sy) / (this.HY * .5), -1, 1); },   // 1 day, 0.25 sunset, below 0 night
  put(c, role, x, y, sx = 1, sy = 1, rot = 0, a = 1) { const s = this.sp[role]; if (!s) return; const B = s.box, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; c.save(); c.translate(x, y); c.rotate(rot); c.scale(this.k * sx, this.k * sy); c.translate(-cx, -cy); c.globalAlpha *= a; cut(c, s, s.cv, 1000 + PAD * 2); if (this.nt > 0) { c.globalAlpha = a * this.nt; cut(c, s, dusk(s), 1000 + PAD * 2); } c.restore(); },
  at(role) { const B = this.sp[role].box; return [(B.x0 + B.x1) / 2 / 1000 * W, this.HY + ((B.y0 + B.y1) / 2 - 560) * this.k]; },
  draw(c, dt) {
    const pic = PICS[this.id], HY = this.HY, o = pic.orb, intro = ease((T - this.t0) / 1.6); let d = this.day(); if (this.night) d = -d * .9 - .1 + (this.sy > HY + o[2] * this.ok * .4 ? 1.1 * clamp((this.sy - HY - o[2] * this.ok * .4) / (o[2] * this.ok * 1.2), 0, 1) : 0); d = clamp(d, -1, 1);
    const sky = this.col.sky || '#58bdff', lerp3 = (n, e, a) => d > .3 ? mix(e, a, clamp((d - .3) / .5, 0, 1)) : mix(n, e, clamp((d + .25) / .55, 0, 1)), nt = this.nt = clamp((.12 - d) / .4, 0, 1);
    const g = c.createLinearGradient(0, 0, 0, HY); g.addColorStop(0, lerp3('#0b0830', '#5b4bb5', sky)); g.addColorStop(.6, lerp3('#2a1c6b', '#ff8a6b', mix(sky, '#ffffff', .4))); g.addColorStop(1, lerp3('#4a3392', '#ffd07a', mix(sky, '#ffffff', .72))); c.fillStyle = g; c.fillRect(0, 0, W, HY + 2);
    if (nt > 0) { for (let i = 0; i < 60; i++) disc(c, rand(i) * W, rand(i + 50) * HY * .95, (1 + rand(i + 5) * 1.6) * (.7 + .3 * Math.sin(T * 2 + i)), `rgba(255,255,255,${.8 * nt})`); this.stars.forEach((s, i) => { c.globalAlpha = nt; c.drawImage(stamp(0, 64), s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); c.globalAlpha = 1; }); if (!this.night) { const mx = W - this.sx, my = HY * (.95 - .65 * nt), r = Math.min(W, H) * .075; { const q = c.createRadialGradient(mx, my, r * .8, mx, my, r * 2.4); q.addColorStop(0, `rgba(255,250,210,${.4 * nt})`); q.addColorStop(1, 'rgba(255,250,210,0)'); disc(c, mx, my, r * 2.4, q); } disc(c, mx, my, r, `rgba(255,247,205,${nt})`); disc(c, mx + r * .3, my - r * .2, r * .2, `rgba(235,220,160,${nt * .8})`); disc(c, mx - r * .3, my + r * .3, r * .14, `rgba(235,220,160,${nt * .8})`); } }
    if (this.her) { c.globalAlpha = 1 - nt * .65; this.strip(c, 'her', 0, HY, z => { z.beginPath(); z.rect(0, 0, W, HY); z.clip(); z.scale(W / 920, HY / 506); z.translate(-40, -54); z.drawImage(this.her, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); }); c.globalAlpha = 1; }
    // the sun or the moon, behind the line
    const orb = this.night ? 'moon' : 'sun', y = this.touch || this.moved ? this.sy : this.from + (this.sy - this.from) * intro; c.save(); c.beginPath(); c.rect(0, 0, W, HY); c.clip(); const R = o[2] * this.ok, gl = c.createRadialGradient(this.sx, y, R * .5, this.sx, y, R * 3); const gc = this.night ? '190,170,255' : d > .3 ? '255,255,255' : '255,226,130'; gl.addColorStop(0, `rgba(${gc},${this.night ? .4 : .6 * (1 - nt)})`); gl.addColorStop(1, `rgba(${gc},0)`); c.fillStyle = gl; c.fillRect(this.sx - R * 3, y - R * 3, R * 6, R * 6);
    const s = this.sp[orb], half = !this.night && o[1] === 560, ro = this.night ? 0 : T * .12; if (half) disc(c, this.sx, y, R * .96, this.sunC); for (const q of half ? [0, Math.PI] : [0]) { c.save(); c.translate(this.sx, y); c.rotate(q + ro); c.scale(this.ok, this.ok); if (half) { c.beginPath(); c.rect(-520, -520, 1040, 526); c.clip(); } c.translate(-o[0], -o[1]); cut(c, s, s.cv, 1000 + PAD * 2); c.restore(); }
    if (this.night && T % 3.4 > .15) { drawEyes(c, { eyes: [{ x: this.sx - R * .32, y: y + R * .02, r: R * .17 }, { x: this.sx + R * .32, y: y + R * .02, r: R * .17 }] }, { x: Math.sin(T * .7), y: .2 }); } c.restore();
    if (this.night && d > 0) { const q = Math.min(W, H) * .1, a = clamp(d * 1.4, 0, 1), x = W - this.sx, yy = HY + q - a * (HY * .55 + q); c.save(); c.beginPath(); c.rect(0, 0, W, HY); c.clip(); const g = c.createRadialGradient(x, yy, q * .5, x, yy, q * 3); g.addColorStop(0, 'rgba(255,240,170,.7)'); g.addColorStop(1, 'rgba(255,240,170,0)'); disc(c, x, yy, q * 3, g); disc(c, x, yy, q, '#ffd84a'); c.restore(); }
    if (this.sp.cloud) { let [cx, cy] = this.at('cloud'); if (Math.abs(cx - W * o[0] / 1000) < W * .2) cx += W * .28; const w = (this.sp.cloud.w * this.k) / 2; this.cx = ((cx + (T - this.t0) * 9 + w) % (W + w * 2)) - w; this.cy = Math.max(this.sp.cloud.h * this.k / 2 + 26, cy * .75); this.put(c, 'cloud', this.cx, this.cy); if (T < this.rainT) for (let i = 0; i < 14; i++) { const q = (T * 1.4 + rand(i)) % 1; thing(c, 'drop', this.cx + (rand(i + 9) - .5) * w * 1.6, this.cy + 20 + q * (HY + 40 - this.cy), 16, 0, 1 - q * .5); } }
    this.birds = this.birds.filter(b => { b.x += b.v * dt; const f = Math.sin(T * 9 + b.s) * 8; c.strokeStyle = nt > .5 ? '#d8ceff' : '#4a3a7a'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x - 16, b.y - f); c.quadraticCurveTo(b.x - 7, b.y - 6, b.x, b.y); c.quadraticCurveTo(b.x + 7, b.y - 6, b.x + 16, b.y - f); c.stroke(); return b.x > -30 && b.x < W + 30; });
    if (this.sp.hill) { const B = this.sp.hill.box; const m = this.sp.hill.m, ky = this.k * 1.15, put = (name, im) => this.strip(c, name, HY + (B.y0 - m - 560) * ky, HY + (B.y1 + m - 560) * ky, z => { z.translate(0, HY); z.scale(W / (B.x1 - B.x0), ky); z.translate(-B.x0, -560); z.drawImage(im(), -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); }); put('hill', () => this.sp.hill.cv); if (nt > 0 && !this.night) { c.globalAlpha = nt; put('hill2', () => dusk(this.sp.hill)); c.globalAlpha = 1; } }
    if (this.sp.tree) { const [tx, ty] = this.at('tree'); c.save(); c.translate(tx, HY); c.rotate(Math.sin(T * 1.3) * .012); c.translate(-tx, -HY); this.put(c, 'tree', tx, ty); c.restore(); }
    // the ground or the water
    const dim = q => mix(mix(q, this.field ? '#ffc21f' : '#c55fd0', clamp(.45 - Math.abs(d - .3) * 1.1, 0, .38)), this.field ? '#063066' : '#150f45', nt * (this.field ? .72 : .62)), sea = this.col.sea || [];
    const h = c.createLinearGradient(0, HY, 0, H); if (this.field) { h.addColorStop(0, dim(sea[0] ? mix(sea[0], '#ffffff', .25) : '#a6df70')); h.addColorStop(1, dim(sea[0] || '#5cb54a')); } else { h.addColorStop(0, dim(sea[0] || '#3aa5ee')); h.addColorStop(1, dim(sea[2] || sea[1] || '#1769c4')); } c.fillStyle = h; c.fillRect(0, HY, W, H - HY); if (this.her) { c.globalAlpha = 1 - nt * .5; this.strip(c, 'her2', HY, H, z => { z.beginPath(); z.rect(0, HY, W, H - HY); z.clip(); z.translate(0, HY); z.scale(W / 920, (H - HY) / 386); z.translate(-40, -560); z.drawImage(this.her, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); }); c.globalAlpha = 1; }
    if (!this.field && y < HY + R) for (let i = 0; i < 9; i++) { const w = R * (1.5 - i * .1) * (.8 + .2 * Math.sin(T * 2.4 + i * 1.7)); c.fillStyle = `rgba(255,${d > .3 ? 250 : 226},${d > .3 ? 225 : 150},${.75 - i * .06})`; const q = (i + .6) / 9.6, hh = 4 + q * 7; rbox(c, this.sx - w / 2 + Math.sin(T * 1.5 + i) * 7, HY + 6 + Math.pow(q, 1.35) * (H - HY) * .9, w, hh, hh / 2); c.fill(); }
    const boat = () => { if (this.sp.boat) { const B = this.sp.boat.box, bw = (B.x1 - B.x0) * this.k, bx = this.boatX = W / 2 + Math.sin((T - this.t0) * .11 + 1) * (W / 2 - bw * .55), hp = T - this.boatHop < .6 ? Math.sin((T - this.boatHop) / .6 * Math.PI) * 46 : 0; this.boatY = HY + (themeOf(this.id) === 'line' ? (H - HY) * .4 : (H - HY) * .4 - 235 * this.k); this.boatW = bw; c.globalAlpha = 1; this.put(c, 'boat', bx, this.boatY + Math.sin(T * 1.5) * 4 - hp, 1, 1, Math.sin(T * 1.1) * .045); } };
    const paper = themeOf(this.id) === 'paint', line = () => { const L = this.sp.line; this.strip(c, 'line', HY + (L.box.y0 - L.m - 560) * this.k, HY + (L.box.y1 + L.m - 560) * this.k, z => { z.translate(0, HY); z.scale(W / 900, this.k); z.translate(-50, -560); z.drawImage(L.cv, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); }); };
    if (paper) line(); if (themeOf(this.id) !== 'line') boat();
    if (this.sp.wave && !this.night && themeOf(this.id) !== 'line') { const wy = [735, 850]; wy.forEach((q, j) => { const yy = HY + (q - 560) / 440 * (H - HY); c.beginPath(); c.moveTo(-5, H + 5); for (let x = -5; x <= W + 14; x += 9) c.lineTo(x, yy + Math.sin(x / (W / 15) + T * (j ? 1 : -1) + j * 3) * 9); c.lineTo(W + 14, H + 5); c.closePath(); c.fillStyle = dim(sea[j + 1] || ['#27c0cf', '#5fe0c0'][j]); c.fill(); c.lineWidth = 5; c.strokeStyle = dim('#235a9c'); c.stroke(); }); }
    else if (this.sp.wave) { const s1 = this.sp.wave; c.save(); c.beginPath(); c.rect(0, HY + 4, W, H); c.clip(); c.translate(W / 2 + Math.sin(T * .8) * 14, HY); c.scale(W * 1.08 / 1000, (H - HY) / 440); c.translate(-500, -560); cut(c, s1, s1.cv, 1000 + PAD * 2); if (nt > 0 && !this.night) { c.globalAlpha = nt; cut(c, s1, dusk(s1), 1000 + PAD * 2); } c.restore(); }
    if (this.sp.row) { const q = this.sp.row, ky = (H - HY) / 385; c.globalAlpha = 1 - nt * .4; this.strip(c, 'row', Math.max(HY, HY + (q.box.y0 - q.m - 560) * ky), HY + (q.box.y1 + q.m - 560) * ky, z => { z.beginPath(); z.rect(0, HY, W, H); z.clip(); z.translate(W / 2, HY); z.scale(W / 960, ky); z.translate(-500, -560); z.drawImage(q.cv, -PAD, -PAD, 1000 + PAD * 2, 1000 + PAD * 2); }); c.globalAlpha = 1; }
    if (!paper) line();
    this.flowers.forEach(f => { const q = back((T - f.t) * 2.5); if (q <= 0) return; c.strokeStyle = dim('#2f8a3f'); c.lineWidth = f.s * .12; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x, f.y - f.s * .8 * q); c.stroke(); thing(c, 'flower', f.x, f.y - f.s * .9 * q, f.s * q, Math.sin(T * 1.6 + f.x) * .15); });
    if (themeOf(this.id) === 'line') boat();
    if (this.sp.fish) { const B = this.sp.fish.box, bw = (B.x1 - B.x0) * this.k, q = (T - this.t0) * .05 + .2; this.put(c, 'fish', q % 1 * (W + bw * 2) - bw, HY + (H - HY) * .72 + Math.sin(T * 1.3) * 7, 1, 1, Math.sin(T * 1.7) * .05); }
    this.fish = this.fish.filter(f => { const q = (T - f.t) / 1.1; if (q > 1) { return false; } const x = f.x + (q - .5) * 90 * f.d, yy = f.y - Math.sin(q * Math.PI) * 105; c.save(); c.translate(x, yy); c.scale(f.d, 1); thing(c, 'fish', 0, 0, 58, (q - .5) * 2); c.restore(); return true; });
    this.btns = [xBtn()]; drawX(c, this.btns[0]); Fx.draw(c, dt);
    if (!this.touch && !this.moved && T - this.t0 > 2.6) { const q = ((T - this.t0 - 2.6) % 2.8) / 2; if (q < 1.15) thing(c, 'hand', this.sx + 8, this.sy + 30 + ease(q) * H * .3, W < 600 ? 64 : 84, 0, clamp((1.15 - q) * 6, 0, 1)); }
  },
  down(p) { if (this.touch) return; this.touch = p; p.oy = this.sy; p.ox = this.sx; this.last = T; if (!this.moved && T - this.t0 < 1.6) this.t0 = T - 1.6; },
  move(p) { if (this.touch !== p || !p.far) return; this.moved++; const was = this.day() > 0; this.sy = clamp(p.oy + (p.y - p.y0) * 1.15, H * .12, this.low()); this.sx = clamp(p.ox + (p.x - p.x0), W * .08, W * .92); const now = this.day() > 0; if (was !== now) { Snd.part(); } else if (this.moved % 9 === 0) Snd.tick(Math.round((this.HY - this.sy) / H * 14) + 5); },
  up(p) {
    if (this.touch === p) this.touch = null; if (p.far) return; const nt = this.night ? this.sy < this.HY : this.day() < .1;
    if (this.sp.boat && Math.abs(p.x - this.boatX) < this.boatW * .6 && Math.abs(p.y - this.boatY) < this.boatW * .6) { this.boatHop = T; Snd.toot(); return; }
    if (this.sp.cloud && Math.abs(p.x - this.cx) < this.sp.cloud.w * this.k * .6 && Math.abs(p.y - this.cy) < 50) { this.rainT = T + 2.4; Snd.splash(); if (this.field) for (let i = 0; i < 4; i++) this.grow(clamp(this.cx + (Math.random() - .5) * W * .3, 30, W - 30), this.HY + (.25 + Math.random() * .7) * (H - this.HY), .6 + i * .3); return; }
    if (p.y < this.HY) { if (Math.hypot(p.x - this.sx, p.y - this.sy) < PICS[this.id].orb[2] * this.ok * 1.2 && this.sy < this.HY) { Fx.burst(p.x, p.y, 16, ['#ffe15c', '#fff', '#ffb35c'], 240); Snd.laugh(1.2); return; } if (nt) { this.stars.push({ x: p.x, y: p.y, r: 20 + Math.random() * 16 }); if (this.stars.length > 60) this.stars.shift(); Snd.star(this.stars.length); Fx.burst(p.x, p.y, 8, ['#ffe15c', '#fff'], 130); } else { const v = p.x < W / 2 ? 1 : -1; for (let i = 0; i < 3; i++) this.birds.push({ x: p.x - v * i * 34, y: p.y + (i % 2) * 20 + i * 4, v: v * 95, s: i }); Snd.pop(9); Snd.pop(10); } return; }
    if (this.field) this.grow(p.x, p.y, 0); else { this.fish.push({ x: p.x, y: p.y, t: T, d: p.x < W / 2 ? 1 : -1 }); Fx.burst(p.x, p.y, 12, ['#d8f4ff', '#ffffff', '#7fd6ff'], 190); Snd.splash(); }
  },
  grow(x, y, late) { this.flowers.push({ x, y, t: T + late, s: 26 + (y - this.HY) / (H - this.HY) * 44 }); this.flowers.sort((a, b) => a.y - b.y); if (this.flowers.length > 60) this.flowers.shift(); if (!late) Snd.pop(5 + this.flowers.length % 5); },
  cancel(p) { if (this.touch === p) this.touch = null; },
};

const dusk = s => { if (s.dusk) return s.dusk; const v = newCanvas(s.cv.width, s.cv.height), x = v.getContext('2d'); x.drawImage(s.cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(38,26,110,.55)'; x.fillRect(0, 0, v.width, v.height); return s.dusk = v; };
