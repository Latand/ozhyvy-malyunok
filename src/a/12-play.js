/* The drawing is alive: it follows the finger and collects what it loves. */
function scenery(kind) {
  const cv = newCanvas(main.width, main.height), c = cv.getContext('2d'); c.scale(DPR, DPR); const g = H * .8, m = Math.min(W, H), grad = (a, b, y0 = 0, y1 = H) => { const q = c.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const hill = (y, a, f, s, ph) => { c.beginPath(); c.moveTo(-10, H + 10); for (let x = -10; x <= W + 20; x += 12) c.lineTo(x, y + Math.sin(x / m * s + ph) * a); c.lineTo(W + 20, H + 10); c.closePath(); c.fillStyle = f; c.fill(); };
  const puff = (x, y, s, f) => { c.fillStyle = f; for (const [a, b, r] of [[-.9, .1, .5], [-.3, -.3, .7], [.45, -.15, .6], [1, .15, .42]]) { disc(c, x + a * s, y + b * s, r * s); c.fill(); } c.fillRect(x - s * .95, y, s * 2, s * .57); disc(c, x - s * .95, y + s * .25, s * .32); c.fill(); disc(c, x + s * 1.05, y + s * .25, s * .32); c.fill(); };
  if (kind === 'meadow') { c.fillStyle = grad('#8fdcff', '#e4f8ff', 0, g); c.fillRect(0, 0, W, H); disc(c, W * .84, H * .2, m * .085, '#ffe15c'); puff(W * .24, H * .2, m * .07, '#fff'); puff(W * .6, H * .13, m * .05, '#fff'); hill(g - m * .2, m * .05, '#a8e08a', 3.1, 1); hill(g - m * .09, m * .035, '#86d06c', 4.2, 3); tree(c, W * .1, g - m * .1, m * .2, '#5dbb58'); tree(c, W * .93, g - m * .08, m * .16, '#4fb06a'); c.fillStyle = grad('#6cc654', '#4da846', g, H); c.fillRect(0, g, W, H); for (let i = 0; i < 16; i++) { const x = (i + .25 + rand(i) * .5) / 16 * W, y = g + m * .04 + ((i * 7 % 16) + rand(i + 40)) / 17 * (H - g - m * .07); c.fillStyle = ['#fff', '#ffe15c', '#ff9ac6'][i % 3]; for (let j = 0; j < 5; j++) { disc(c, x + Math.cos(j * 1.256) * 5, y + Math.sin(j * 1.256) * 5, 3.6); c.fill(); } disc(c, x, y, 3, '#ff9f2e'); } }
  if (kind === 'winter') { c.fillStyle = grad('#9cc8ff', '#eef6ff', 0, g); c.fillRect(0, 0, W, H); hill(g - m * .2, m * .06, '#dcebff', 3, 0); hill(g - m * .08, m * .04, '#f4f9ff', 4, 2); for (const [x, s] of [[.08, .24], [.19, .17], [.88, .26], [.78, .16]]) fir(c, W * x, g + 4, m * s); c.fillStyle = grad('#ffffff', '#d5e6fb', g, H); c.fillRect(0, g, W, H); }
  if (kind === 'candy') { c.fillStyle = grad('#c9a2ff', '#ffe0f2', 0, g); c.fillRect(0, 0, W, H); puff(W * .2, H * .17, m * .07, '#fff1fa'); puff(W * .72, H * .12, m * .055, '#fff1fa'); hill(g - m * .2, m * .06, '#ffb3dc', 3, 2); hill(g - m * .08, m * .04, '#ff93ca', 4, 5); for (const [x, s, f] of [[.1, .24, '#ffd84a'], [.22, .15, '#7fe0d0'], [.9, .25, '#8ab4ff'], [.79, .15, '#ffb05c']]) { c.fillStyle = '#fff'; c.fillRect(W * x - m * .012, g - m * s, m * .024, m * s + 4); disc(c, W * x, g - m * s, m * s * .36, f); c.lineWidth = m * .012; c.strokeStyle = '#fff'; c.beginPath(); for (let a = 0; a < 13; a += .3) c.lineTo(W * x + Math.cos(a) * a * m * s * .022, g - m * s + Math.sin(a) * a * m * s * .022); c.stroke(); } c.fillStyle = grad('#8f6be8', '#6f4fcf', g, H); c.fillRect(0, g, W, H); for (let i = 0; i < 18; i++) disc(c, rand(i) * W, g + 14 + rand(i + 9) * (H - g - 20), 3 + rand(i + 3) * 5, 'rgba(255,255,255,.2)'); }
  if (kind === 'sky') { c.fillStyle = grad('#5bb8ff', '#d8f3ff'); c.fillRect(0, 0, W, H); puff(W * .16, H * .3, m * .09, '#fff'); puff(W * .78, H * .24, m * .075, '#fff'); puff(W * .5, H * .62, m * .06, '#ffffffcc'); puff(W * .12, H * .95, m * .16, '#fff'); puff(W * .55, H * 1.0, m * .18, '#fff'); puff(W * .92, H * .94, m * .17, '#fff'); }
  if (kind === 'sea') { c.fillStyle = grad('#4fd0ee', '#1368b8'); c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 4; i++) { const x = W * (.12 + i * .26); c.beginPath(); c.moveTo(x, -5); c.lineTo(x + m * .1, -5); c.lineTo(x - m * .12, H); c.lineTo(x - m * .42, H); c.fill(); } hill(H * .9, m * .02, '#f3d79a', 4, 1); for (const [x, s, f] of [[.07, .3, '#ff7fa5'], [.17, .2, '#6be08a'], [.86, .32, '#5fd68a'], [.95, .22, '#ffb35c']]) { c.strokeStyle = f; c.lineWidth = m * .032; c.lineCap = 'round'; for (const q of [-1, 0, 1]) { c.beginPath(); c.moveTo(W * x + q * m * .03, H * .95); c.quadraticCurveTo(W * x + q * m * .1, H * .95 - m * s * .5, W * x + q * m * .05, H * .95 - m * s * (1 - Math.abs(q) * .3)); c.stroke(); } } }
  if (kind === 'night') { c.fillStyle = grad('#0f0a2a', '#3a2480'); c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) disc(c, rand(i) * W, rand(i + 99) * H * .9, .8 + rand(i + 7) * 1.5, 'rgba(255,255,255,.55)'); hill(H * .9, m * .04, '#1a1147', 3, 1); hill(H * .955, m * .03, '#120b35', 4, 3); }
  return cv;
}
function tree(c, x, y, s, f) { c.fillStyle = '#9a6238'; c.fillRect(x - s * .07, y - s * .3, s * .14, s * .5); c.fillStyle = f; for (const [a, b, r] of [[0, -.75, .36], [-.28, -.5, .28], [.28, -.5, .28], [0, -.45, .24]]) { disc(c, x + a * s, y + b * s, r * s); c.fill(); } }
function fir(c, x, y, s) { c.fillStyle = '#8a5a3a'; c.fillRect(x - s * .05, y - s * .2, s * .1, s * .2); for (let i = 0; i < 3; i++) { const w = s * (.36 - i * .08), b = y - s * (.14 + i * .24); c.fillStyle = '#3aa178'; c.beginPath(); c.moveTo(x - w, b); c.lineTo(x, b - s * .4); c.lineTo(x + w, b); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * .38, b - s * .25); c.lineTo(x, b - s * .4); c.lineTo(x + w * .38, b - s * .25); c.quadraticCurveTo(x, b - s * .19, x - w * .38, b - s * .25); c.fill(); } }

const xBtn = s => { const b = W < 600 ? 48 : 58; return { x: W - b / 2 - 14, y: b / 2 + 14, r: b / 2 + 6, b, tap: () => { Snd.pop(0); go(Gallery); } }; };
const drawX = (c, b) => roundBtn(c, b.x, b.y, b.b, 'x', pressed === b.x + ',' + b.y);
/* which kind of play a picture has. mine: straight from the drawing screen */
function playIt(id, fromDraw=false) { const p = ownLesson(Box.shown(id)?.o || []) >= 3 ? 'free' : PICS[id].play, s = {river:RiverPlay,volley:VolleyPlay,magic:MagicPlay,museum:MuseumPlay,shark:SharkPlay}[p] || (p === 'house' ? House : p === 'sea' || p === 'field' || p === 'night' ? Horizon : Catch); s.id = id; s.fromDraw=fromDraw; Snd.pop(8); go(s); }
const kindOf = id => { const p = PICS[id].play, m = modeOf(id); return m === 'dark' ? 'night' : p === 'swim' ? 'sea' : p === 'fly' ? 'sky' : id[0] === 'k' ? 'candy' : ['meadow', 'winter'][(id.charCodeAt(2) + id.length) % 2]; };
const SIDE = new Set(['m_pes', 'm_ryb', 'm_lys', 'm_cher', 'r_kit', 'r_pes', 'r_slon', 'r_yed', 'r_kyt', 'k_dovg']), isSide = id => SIDE.has(id) || !!PICS[id].side;

const Catch = {
  checkpoints: [3, 6, 10],
  leave() { free(this.bg, this.sp && this.sp.cv, ...(this.pals || []).map(p => p.s.cv)); this.bg = this.sp = null; this.pals = []; },
  enter() {
    const id = this.id; this.src = mineOf(id);
    this.treat = PICS[id].treat || 'star'; this.ate = this.sq = -1; this.ff = 1; this.aim = null;
    this.free = PICS[id].play !== 'walk'; this.kind = kindOf(id); this.t0 = T; this.lay(true); this.items = []; this.n = 0; this.tot = 0; this.pals = []; this.goal = null; this.touch = null; this.last = T; this.vy = 0; this.z = 0; this.blinkAt = T + 2; this.face = 1; this.vx = 0; this.dance = 0; this.stars = []; this.next = T + 1.1; this.hist = []; this.lk = { x: 0, y: 0 }; this.flakes = [];
  },
  lay(first) {
    free(this.bg); this.bg = scenery(this.kind);
    const hmax = Math.min(H * (this.free ? .4 : .46), 380), wmax = Math.min(W * .62, 420);
    if (first) this.sp = sprite(this.id, clamp(hmax / 900 * DPR, .3, 1), this.src);
    this.h = Math.min(hmax, wmax * this.sp.h / this.sp.w); this.w = this.h * this.sp.w / this.sp.h;
    this.gy = H * .89; this.ts = Math.min(W < 600 ? 58 : 76, H * .2);
    // Leave the drawing in view after a rotation, still able to reach a treat at either edge.
    this.edge = Math.min(this.w * .5 + 5, this.w * .34 + this.ts * .95 - 4);
    this.ceiling = (W < 600 ? 70 : 80) + this.h * .5; this.floor = H - this.h * .5 - 8;
    this.x = first ? W / 2 : clamp(this.x, this.edge, W - this.edge);
    this.y = this.free ? clamp(first ? H * .55 : this.y, this.ceiling, this.floor) : this.gy;
  },
  resize() {
    this.lay(); this.items = []; this.aim = this.goal = this.touch = null;
    this.hist = []; this.vy = this.z = 0;
  },
  mid() { return [this.x, this.free ? this.y : this.y - this.z - this.h * .5]; },
  spawn(first) {
    // Leave the first snack in reach but off the hero. Later snacks get their own room.
    const s = this.ts, side = s * .67, top = (W < 600 ? 70 : 80) + s * (this.free ? .6 : 1.22);
    const it = { id: this.treat, t: T, r: Math.random() * 6, fix: this.free };
    const [mx, my] = this.mid(), clear = this.w * .34 + s * .35;
    let best = -Infinity;
    for (let k = 0; k < 18; k++) {
      const x = first ? clamp(mx + (mx >= W / 2 ? -1 : 1) * (clear + s * .85), side, W - side) : side + Math.random() * (W - side * 2);
      // Only pictures launched from Draw have a brush tucked below the exit.
      const safe = top + (this.fromDraw && x > W - 80 - s * .55 ? (W < 600 ? 56 : 66) : 0);
      const y = this.free ? (first ? Math.max(safe, my - this.h * .45) : safe + Math.random() * (H - side - safe)) : safe;
      let room = Math.max(Math.abs(x - mx) - clear, this.free ? Math.abs(y - my) - this.h * .5 - s * .35 : -Infinity);
      for (const q of this.items) room = Math.min(room, Math.hypot(x - q.x, this.free ? y - q.y : 0) - s);
      if (room > best) { best = room; it.x = x; it.y = y; }
      if (first || room > 10) break;
    }
    if (!this.free) { it.v = Math.min(W < 600 ? 105 : 140, H * .23); it.fl = this.gy - s * .3 + Math.random() * 10; }
    this.items.push(it);
  },
  draw(c, dt) {
    if (this.dance && T >= this.dance) { this.n = this.dance = 0; this.last = T; }
    lay1(c, this.bg); const open = clamp((T - this.t0) / .7, 0, 1), sp = this.sp, dancing = T < this.dance;
    if (this.kind === 'winter') { if (this.flakes.length < 40) this.flakes.push({ x: Math.random() * W, y: -10, v: 30 + Math.random() * 40, r: 2 + Math.random() * 3 }); this.flakes.forEach(f => { f.y += f.v * dt; if (f.y > H) { f.y = -10; f.x = Math.random() * W; } disc(c, f.x + Math.sin(T + f.v) * 12, f.y, f.r, 'rgba(255,255,255,.9)'); }); }
    if (this.kind === 'sea') for (let i = 0; i < 9; i++) { const y = H - ((T * (24 + i * 6) + i * 131) % (H + 40)); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.55)'; disc(c, W * rand(i + 5) + Math.sin(T * 1.4 + i) * 10, y, 4 + rand(i) * 8); c.stroke(); }
    this.stars.forEach((s, i) => thing(c, 'star', s.x, s.y, 20 + 5 * Math.sin(T * 3 + i), 0, .95));
    // A stationary tap calls the treat over; a moving finger still steers the character.
    const sp0 = W < 600 ? 330 : 560; let tx = this.x, ty = this.y;
    if (dancing) {
      tx = W / 2; ty = this.free ? H * .67 - this.h / 2 : this.gy;
    } else if (this.touch && (!this.touch.caught || this.touch.far)) {
      tx = this.touch.x; ty = this.free ? this.touch.y - (this.touch.type === 'mouse' ? 0 : 56) : this.gy;
    } else if (this.goal) {
      tx = this.goal[0]; ty = this.free ? this.goal[1] : this.gy;
      if (Math.hypot(tx - this.x, this.free ? ty - this.y : 0) < 12 || T > this.goal[2]) this.goal = null;
    } else if (this.free) ty = this.y + Math.sin(T * 1.7) * 14 * dt * 6;
    tx = clamp(tx, this.edge, W - this.edge);
    if (this.free) ty = clamp(ty, this.ceiling, this.floor);
    const dx = tx - this.x, dy = this.free ? ty - this.y : 0, d = Math.hypot(dx, dy);
    let mv = 0;
    if (d > (this.touch ? 10 : this.goal ? 6 : .01)) {
      mv = Math.min(d, Math.min(sp0, d * 7) * dt);
      this.x += dx / d * mv; this.y += dy / d * mv;
    }
    const v = dt ? dx / (d || 1) * mv / dt : 0;
    this.vx += (v - this.vx) * Math.min(1, dt * 10);
    if (Math.abs(this.vx) > 40 && isSide(this.id)) this.face = (this.vx > 0) === (this.id !== 'k_dovg') ? 1 : -1;
    this.ff += (this.face - this.ff) * Math.min(1, dt * 14);
    if (this.z > 0 || this.vy) { this.vy -= 1900 * dt; this.z += this.vy * dt; if (this.z <= 0) { this.z = 0; this.vy = 0; this.sq = T; } }
    this.hist.unshift([this.x, this.y, this.z, T]); if (this.hist.length > 240) this.hist.pop();
    // A swipe or tap draws the treat to the moving character. Walking into it works too.
    const [mx, my] = this.mid();
    if (!dancing && T > this.next && this.items.length < 3) {
      this.spawn(!this.tot && !this.items.length);
      this.next = T + (this.tot ? .8 : 2.4);
    }
    for (const i of this.items) {
      if (i.pull) {
        const u = clamp((T - i.pull.t) / .32, 0, 1);
        i.x = i.pull.x + (mx - i.pull.x) * u;
        i.y = i.pull.y + (my - i.pull.y) * u - Math.sin(Math.PI * u) * this.ts * .55;
        if (u < 1) continue;
      } else {
        if (!i.fix) i.y = Math.min(i.fl, i.y + i.v * dt);
        if (Math.abs(i.x - mx) >= this.w * .34 + this.ts * .35 ||
            Math.abs(i.y - my) >= this.h * .5 + this.ts * .35 || T - i.t < .25 || open < 1) continue;
      }
      this.eat(i);
      i.gone = true;
      if (this.dance) break;
    }
    this.items = this.dance ? [] : this.items.filter(i => !i.gone);
    if (!this.items.includes(this.aim) || this.aim.pull) {
      this.aim = this.items.find(i => !i.pull) || null;
    }
    const near = this.aim || this.items[0];
    // Keep successive friends visible even on a narrow phone. At ten, line them up to dance.
    const gather = dancing ? ease(Math.min(T - this.ate, this.dance - T) * 2.5) : 0;
    this.pals.forEach((p, i) => {
      const at = this.hist.find(h => T - h[3] > .38 * (i + 1)) || this.hist[this.hist.length - 1];
      const hh = Math.min(this.h * .52, W * .22 * p.s.h / p.s.w), half = hh * p.s.w / p.s.h / 2;
      const sign = i === 1 ? 1 : -1, side = this.w * .5 + half + 3;
      const stack = i === 2 && at[0] < side + half * 3;
      const x = clamp(at[0] + sign * (side + (i === 2 && !stack ? half * 2 : 0)), half + 3, W - half - 3);
      const y = this.free ? at[1] + hh * .6 + i * 12 : this.gy + 8 - (i % 2) * 14;
      const px = x + (W * [.2, .8, .5][i] - x) * gather;
      const py = clamp(y - (stack ? hh : 0), hh + 24, H - 6) * (1 - gather) + H * .95 * gather;
      p.x += (px - p.x) * Math.min(1, dt * 6); p.y += (py - p.y) * Math.min(1, dt * 6);
      const phase = T * (dancing ? 9 : 5) + i, jump = Math.abs(Math.sin(phase)) * (dancing ? Math.min(34, H * .06) : 7);
      putSprite(c, p.s, p.x, p.y - jump - at[2] * .7 * (1 - gather), hh, {
        rot: Math.sin(phase) * .06, blink: (T + i * .7) % 3.1 < .13 ? 1 : 0, lx: clamp((mx - p.x) / 120, -1, 1)
      });
    });
    // the star of the show
    if (near) { const q = Math.hypot(near.x - mx, near.y - my) || 1; this.lk.x += ((near.x - mx) / q - this.lk.x) * Math.min(1, dt * 7); this.lk.y += ((near.y - my) / q - this.lk.y) * Math.min(1, dt * 7); }
    if (T > this.blinkAt + .14) this.blinkAt = T + 1.4 + Math.random() * 3; const sp1 = Math.min(1, Math.abs(this.vx) / 200), st = T * 11, bob = dancing ? Math.abs(Math.sin(T * 8)) * Math.min(46, H * .085) : this.free ? Math.sin(T * 2.2) * 7 : Math.abs(Math.sin(st)) * 14 * sp1, land = this.sq && T - this.sq < .22 ? Math.sin((T - this.sq) / .22 * Math.PI) * .12 : 0, eat = this.ate && T - this.ate < .3 ? Math.sin((T - this.ate) / .3 * Math.PI) * .1 : 0, idle = Math.sin(T * 2.6) * .015, k = ease(open), foot = this.free ? this.y + this.h / 2 : this.y - gather * Math.max(0, this.y - Math.max(H * .68, 70 + this.h + H * .085));
    if (!this.free) { c.fillStyle = 'rgba(20,20,60,.2)'; c.beginPath(); c.ellipse(this.x, this.y + 3, this.w * .36 * (1 - this.z / 500), 9, 0, 0, 7); c.fill(); }
    putSprite(c, sp, this.x, foot - this.z - bob - (1 - k) * 40, this.h * (.6 + .4 * back(open)), { rot: dancing ? Math.sin(T * 8) * .13 : clamp(this.vx / 2400, -.16, .16) * (this.free ? 1.6 : 1) + Math.sin(st) * .05 * sp1, flip: Math.abs(this.ff) < .15 ? .15 * (this.ff < 0 ? -1 : 1) : this.ff, sx: 1 + land + eat - idle + (this.z > 0 ? -.05 : 0), sy: 1 - land + eat * .6 + idle + (this.z > 0 ? .07 : 0), blink: T > this.blinkAt || dancing && T % .8 < .2 ? 1 : 0, lx: this.lk.x, ly: this.lk.y });
    this.items.forEach(i => this.showTreat(c, i));
    if (this.aim && !this.touch && !this.items.some(i => i.pull)) this.hint(c, this.aim, mx, my);
    if (dancing && Math.random() < dt * 5) Fx.rain(W, 6);
    Fx.draw(c, dt);
    this.hud(c);
  },
  showTreat(c, i) {
    const s = this.ts, land = !i.fix && i.y >= i.fl, falling = !i.fix && !land && !i.pull;
    const k = Math.max(.01, back((T - i.t) * 3)), tilt = Math.sin(T * (falling ? 2 : 3) + i.r) * .11;
    if (falling) {
      c.save(); c.translate(i.x, i.y); c.scale(k, k); c.rotate(tilt);
      c.strokeStyle = 'rgba(90,60,120,.6)'; c.lineWidth = 2;
      const q = s * .5;
      c.beginPath(); c.moveTo(-q, -q * 1.35); c.lineTo(0, -q * .3); c.lineTo(q, -q * 1.35); c.stroke();
      c.beginPath(); c.arc(0, -q * 1.3, q * 1.05, Math.PI, 0); c.closePath();
      c.fillStyle = ['#ff7f9f', '#6fc3ff', '#ffd24a', '#b98aff'][Math.floor(i.r * 3) % 4]; c.fill(); c.restore();
    }
    if (this.kind === 'night') {
      const g = c.createRadialGradient(i.x, i.y, s * .2, i.x, i.y, s * .85);
      g.addColorStop(0, 'rgba(255,230,120,.38)'); g.addColorStop(1, 'rgba(255,230,120,0)');
      disc(c, i.x, i.y, s * .85, g);
    }
    const wave = i.pull ? 0 : i.fix ? Math.sin(T * 2.4 + i.r) * 6 : falling ? 6 : 0;
    thing(c, i.id, i.x, i.y + wave, s * k, tilt);
  },
  hint(c, i, x, y) {
    // The fingertip tracks the actual floating snack while it falls or bobs.
    const rest = T - this.last - (this.tot ? 4 : 2.2);
    if (rest < 0 || T - i.t < .25) return;
    const phase = rest % 3.4;
    if (phase > 2) return;
    const s = this.ts, u = ease(phase / 1.35), dx = i.x - x, dy = i.y - y;
    const distance = Math.hypot(dx, dy), dots = Math.min(32, Math.floor((distance - s) / 15));
    c.save(); c.globalAlpha = Math.min(1, phase * 5, (2 - phase) * 4);
    for (let j = 1; j < dots; j++) {
      const t = j / dots;
      if (t > u || distance * (1 - t) < s * .65) break;
      if (distance * t < Math.min(this.w, this.h) * .32) continue;
      disc(c, x + t * dx, y + t * dy, 4, '#7558c580');
      disc(c, x + t * dx, y + t * dy, 2.7, '#fff');
    }
    const pulse = Math.sin(phase * 9);
    c.lineWidth = 3; c.strokeStyle = '#fff';
    disc(c, i.x, i.y, s * (.55 + pulse * .05)); c.stroke();
    const cx = x + dx * u, cy = y + dy * u, below = cy > H - s * .9;
    thing(c, 'hand', cx + (below ? -.07 : .07) * s, cy + (below ? -1 : 1) * s * (.5 + .07 * pulse), s, below ? Math.PI : 0);
    c.restore();
  },
  hud(c) {
    const exit = xBtn(), size = W < 600 ? 48 : 54, gx = exit.x - exit.r - size / 2 - 8, y = exit.y;
    // Give the active group a gold border, then turn it mint as its friend arrives.
    const step = Math.min(43, (gx - size / 2 - 55) / 10), h = clamp(step * 1.28, 31, 52);
    let left = 9, from = 0;
    for (const end of this.checkpoints) {
      const w = (end - from) * step + 8, done = this.n >= end, active = !done && this.n >= from;
      rbox(c, left, y - h / 2 + 2.5, w, h, h / 2); c.fillStyle = '#392b6844'; c.fill();
      rbox(c, left, y - h / 2, w, h, h / 2); c.fillStyle = done ? '#c6ffe2' : active ? '#fff9dc' : '#ffffffdb'; c.fill();
      c.lineWidth = 2.3; c.strokeStyle = done ? '#32b189' : active ? '#ffb72d' : '#ffffff'; c.stroke();
      for (let j = from; j < end; j++) {
        const x = left + 4 + step * (j - from + .5);
        const k = j === this.n - 1 ? Math.max(.08, back((T - this.ate) * 4)) : 1;
        thing(c, this.treat, x, y, step * k, 0, j < this.n ? 1 : active ? .36 : .21);
      }
      left += w + 6; from = end;
    }
    this.btns = [exit]; drawX(c, exit);
    this.btns.push(Garden.button(c, this.id, gx, y, size));
    if (this.fromDraw) {
      const b=exit.b*.86, x=exit.x, by=exit.y+exit.b+8;
      roundBtn(c,x,by,b,'brush',pressed===x+','+by,'#ff9ac8');
      this.btns.push({id:'backToPaint',x,y:by,r:b*.56,tap:()=>{ Snd.pop(2); Draw.open(this.id); }});
    }
    if (this.dance) {
      const k = clamp((T - this.ate - .32) / 1.05, 0, 1), u = k * k * (3 - 2 * k);
      if (k > 0 && k < 1) {
        const x = W * .5 * (1 - u) + gx * u, py = H * .42 * (1 - u) + y * u;
        thing(c, 'apple', x, py, size * Math.max(.01, back(k * 5)) * (1.5 - u), k * .75, Math.min(1, (1 - k) * 7));
      }
    }
  },
  eat(i) {
    if (this.dance) return;
    this.n++; this.tot++; this.last = this.ate = T; Snd.yum(this.n);
    Fx.burst(i.x, i.y, 10, ['#fff', '#ffe15c', '#ff9ac6'], 170);
    if (this.kind === 'night') this.stars.push({ x: rand(this.tot * 3) * W, y: 80 + rand(this.tot * 5) * H * .35 });
    if (this.stars.length > 40) this.stars.shift();
    if (this.checkpoints.includes(this.n)) this.friend();
    if (this.n === 10) {
      this.dance = T + 2.7; this.next = T + 3; this.touch = this.goal = null;
      Garden.reward(this.id); Snd.win(); Fx.rain(W);
      const end = this.dance;
      setTimeout(() => { if (scr === this && this.dance === end) Snd.laugh(voice(this.id)); }, 700);
    }
  },
  friend() {
    if (this.pals.length >= 3) return;
    const used = [this.id, ...this.pals.map(p => p.id)];
    const mine = herOnes(this.id).filter(i => !used.includes(i)).slice(0, 6).filter(i => Views.handy(i));
    const ready = ['vuhastyk', 'm_kit', 'k_puh', 'r_ved', 'm_met', 'k_hmar'].filter(i => !used.includes(i));
    const id = mine[0] || ready[0], s = sprite(id, clamp(this.h * .52 / 900 * DPR, .2, .7), mine[0] ? Box.shown(id) : null);
    this.pals.push({ id, x: this.pals.length % 2 ? W + 60 : -60, y: this.gy, s });
  },
  reach(p) {
    if (this.dance) return;
    // A small finger may land on the parachute or swipe through a treat between two frames.
    const dx = p.x - p.prevX, dy = p.y - p.prevY;
    for (const i of this.items) {
      if (i.pull) continue;
      const u = clamp(((i.x - p.prevX) * dx + (i.y - p.prevY) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const x = p.prevX + dx * u - i.x, y = p.prevY + dy * u - i.y;
      if (Math.hypot(x, y) < this.ts * .66 ||
          (!i.fix && i.y < i.fl && Math.abs(x) < this.ts * .6 && y > -this.ts * 1.28 && y < 0)) {
        i.pull = { x: i.x, y: i.y, t: T }; p.caught = true;
        if (!this.free && !this.z) this.jump();
      }
    }
    p.prevX = p.x; p.prevY = p.y;
  },
  jump() {
    const room = this.gy - this.h - 62;
    this.vy = Math.min(640 + Math.min(220, H * .2), Math.sqrt(3800 * Math.max(18, room)));
    this.z = .1; Snd.hop(voice(this.id));
  },
  down(p) {
    if (this.dance) return;
    this.touch = p; this.goal = null; this.last = T;
    p.prevX = p.x; p.prevY = p.y; this.reach(p);
  },
  move(p) { if (this.touch === p) { this.last = T; this.reach(p); } },
  up(p) {
    if (this.touch !== p) return;
    this.touch = null; this.last = T; this.reach(p);
    if (this.dance || p.caught || p.far || T - p.t >= .35) return;
    const [mx, my] = this.mid(), on = Math.abs(p.x - mx) < this.w * .5 && Math.abs(p.y - my) < this.h * .55;
    if (!on) this.goal = [p.x, p.y, T + 4];
    if (!this.free && !this.z && (on || p.y < my)) this.jump();
    else if (this.free && on) { this.ate = T; Snd.hop(voice(this.id)); }
  },
  cancel(p) { if (this.touch === p) this.touch = null; },
};
