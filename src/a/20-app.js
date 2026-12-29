/* One canvas, one finger at a time, one screen at a time. */
let W = 1, H = 1, DPR = 1, T = 0, scr = null, pressed = '', main, ctx, still = null, stillT = -9, soft = false, prevT = 0;
const ptrs = new Map();
function go(s, keep) {
  free(still); still = null; Rest.key = ''; if (!keep && scr) try { const s0 = newCanvas(main.width, main.height); s0.getContext('2d').drawImage(main, 0, 0); still = s0; stillT = T; } catch (e) { /* no fade */ }
  try { if (scr && scr.leave) scr.leave(); } catch (e) { console.error(e); } scr = s; Fx.a = []; pressed = ''; for (const p of ptrs.values()) p.dead = 1; s.btns = []; s.enter();
}
/* whole pictures that take long: fewer of them while nothing happens, and if that lasts, a slightly coarser screen (the drawing itself stays as fine as it was) */
const Pace = { cap: 2, n: 0, s: 0, cost: 0, full: false, at: 0,
  see(ms) { const d = ms - this.at; if (this.full && d < 400 && !document.hidden) { this.cost += (d - this.cost) * .2; this.n++; this.s += d; if (this.n >= 40) { if (this.s / this.n > 42 && DPR > 1) this.less(); this.n = this.s = 0; } } this.full = false; },
  less() { this.cap = DPR > 1.5 ? 1.5 : DPR > 1.25 ? 1.25 : 1; DPR = this.cap; main.width = Math.round(W * DPR); main.height = Math.round(H * DPR); this.cost = 0; },
  wait(ms) { return ms - this.at < Math.max(28, this.cost > 24 ? this.cost * 4 : 0); } };
/* the menu stands still nearly all the time: the same picture is not painted again. Once a second it is, in case something changed unseen */
const Rest = { key: '', at: 0, prev: 0,
  same(ms) { const dt = Math.min(.05, Math.max(0, ms / 1000 - this.prev)); this.prev = ms / 1000; if (scr !== Gallery && scr !== Chooser || still || Fx.a.length) { this.key = ''; return false; } T += dt; const k = scr.still(); T -= dt; if (k && k === this.key && ms - this.at < 1000) { T += dt; prevT = ms / 1000; return true; } this.key = k; this.at = ms; return false; } };
function fit() {
  const w = Math.max(280, self.innerWidth), h = Math.max(240, self.innerHeight), d = Tempo.force || Math.min(Pace.cap, self.devicePixelRatio || 1); if (w === W && h === H && d === DPR) return; W = w; H = h; DPR = d; main.width = Math.round(W * DPR); main.height = Math.round(H * DPR); main.style.width = W + 'px'; main.style.height = H + 'px';
  free(...Object.values(Gallery.pics)); Gallery.pics = {}; for (const k in thingCache) delete thingCache[k]; if (scr && scr.resize) scr.resize(); if (scr === Chooser) Chooser.pic = null;
}
function frame(ms) {
  const t = ms / 1000, dt = Math.min(scr === Draw ? .25 : .05, Math.max(0, t - prevT)); prevT = t; T += dt; const t0 = Tempo.on ? performance.now() : 0; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; scr.draw(ctx, dt); if (Tempo.on) Tempo.cost = performance.now() - t0;
  if (still) { const a = 1 - (T - stillT) / .26; if (a <= 0) { free(still); still = null; } else { ctx.save(); ctx.globalAlpha = a; lay1(ctx, still); ctx.restore(); } }
}
let bad = 0, seen = 0;
function loop(ms) {
  if (ms - seen > 400) { seen = ms; if (self.innerWidth !== W || self.innerHeight !== H) { if (loop.w === self.innerWidth && loop.h === self.innerHeight) fit(); loop.w = self.innerWidth; loop.h = self.innerHeight; } }   // a frame that changes size without saying so
  Pace.see(ms); if (scr === Draw && !ptrs.size && !Fx.a.length && !still && Draw.calm() && Pace.wait(ms)) { self.requestAnimationFrame(loop); return; }
  try { if (scr === Gallery || scr === Chooser) Views.tick(ms); else Views.pace(ms); } catch (e) { console.error(e); }
  if (Rest.same(ms)) { self.requestAnimationFrame(loop); return; }
  try { frame(ms); bad = 0; Pace.full = !(scr === Draw && Draw.part); if (Pace.full) Pace.at = ms; if (!self.ozOn) { self.ozOn = 1; const m = document.getElementById('msg'); if (m && m.remove) m.remove(); } } catch (e) { if (++bad === 6 && self.ozFail) { self.ozOn = 0; const m = document.createElement('div'); m.id = 'msg'; if (document.body && !document.getElementById('msg')) document.body.appendChild(m); self.ozFail(e); } console.error(e); main.width = main.width; if (scr !== Gallery) { try { go(Gallery); } catch (q) { scr = Gallery; Gallery.enter(); } } } self.requestAnimationFrame(loop); }

/* --- fingers --- */
const pos = (e, r) => { r = r && r.width ? r : main.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function down(e) {
  if (e.button) return; e.preventDefault(); Snd.on(); const q = pos(e), p = { id: e.pointerId, x: q.x, y: q.y, x0: q.x, y0: q.y, t: T, type: e.pointerType, alone: ptrs.size === 0 };
  try { main.setPointerCapture(e.pointerId); } catch (z) { /* fine without */ } if (!p.alone) for (const o of ptrs.values()) o.alone = false; ptrs.set(e.pointerId, p);
  if (scr === Draw && Draw.pan) { Draw.down(p); return; }
  if (scr === Draw && !Draw.menu && !p.alone && Draw.startPinch(p)) return;
  if (scr === Draw && Draw.act) { scr.down(p); return; }
  const b = (scr.btns || []).find(b => b.w && b.h ? Math.abs(b.x-q.x)<b.w/2 && Math.abs(b.y-q.y)<b.h/2 : Math.hypot(b.x - q.x, b.y - q.y) < b.r); if (b && !b.off && !(scr === Draw && !Draw.menu && Draw.onPaper(q) && T - Draw.lastLift < (b.q ? .12 : .4))) { p.btn = b; pressed = b.x + ',' + b.y; return; }
  if (b && !b.off) { p.dead = 1; return; } scr.down(p);
}
function move(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; e.preventDefault(); const q = pos(e); p.x = q.x; p.y = q.y; if (Math.hypot(q.x - p.x0, q.y - p.y0) > 10) p.far = 1; if (p.dead) return; if (p.btn) { if (Math.hypot(p.btn.x - q.x, p.btn.y - q.y) > p.btn.r * 1.5) { p.btn = null; p.dead = 1; pressed = ''; } return; }
  const more = e.getCoalescedEvents ? e.getCoalescedEvents() : []; scr.move(p, more.length > 1 ? (r => more.map(v => pos(v, r)))(main.getBoundingClientRect()) : null);
}
function up(e) { const p = ptrs.get(e.pointerId); if (!p) return; e.preventDefault(); Snd.on(); ptrs.delete(e.pointerId); if (p.dead) return; if (p.btn) { pressed = ''; if (p.alone && T - p.t < 1.5) p.btn.tap(); return; } const q = pos(e); p.x = q.x; p.y = q.y; scr.up(p); }
function lost(e) { const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); pressed = ''; if (!p.dead && !p.btn) scr.cancel(p); }

/* iOS sometimes never says that a finger is gone: the list of real touches tells */
function prune(e) { if (!e.touches) return; const a = [...ptrs.values()].filter(p => p.type !== 'mouse'); a.slice(0, Math.max(0, a.length - e.touches.length)).forEach(p => lost({ pointerId: p.id })); if (e.touches.length === 1 && a.length > 1) a[a.length - 1].alone = true; }

/* the browser threw the pictures away (long time in the background): make them again from the strokes */
function redraw() { Views.L = []; Views.job = null; Gallery.pics = {}; Chooser.pic = null; for (const o of [thingCache, stampCache, tiles, pats, wets, icons]) for (const k in o) delete o[k]; for (const [p, r] of MASKS.splice(0)) delete p._mk[r]; if (scr === Draw) { if (Draw.sh) Draw.sh.lost = 1; Draw.resize(); } else if (scr !== Gallery && scr !== Chooser) go(scr); }

function start(keep) {
  const hash = (() => { try { return decodeURIComponent((self.location && self.location.hash || '').slice(1)).split(','); } catch (e) { return []; } })(), test = !!PICS[hash[0]] && /^(tempo|many2?|menu)$/.test(hash[1]); Box.off = test;
  Draw.recall(); main = document.getElementById('game'); ctx = main.getContext('2d'); fit(); if (!test) { Box.load(); Views.open(); } Box.changed = id => Gallery.forget(id);
  const section = SECT.findIndex(s => s.slug && s.slug === hash[0]); if (section >= 0) Gallery.sect = section;
  if (keep && keep.sect >= 0) Gallery.sect = keep.sect % SECT.length; go(Gallery); if (keep && keep.draw && PICS[keep.draw]) { Draw.id = keep.draw; go(Draw); }
  const [h, more] = hash; if (h==='garden') Garden.open(); if (PICS[h]) { Gallery.sect = sectOf(h); Draw.id = h; go(Draw); if (test) { Tempo.many = more !== 'tempo'; Tempo.full = more === 'menu'; Tempo.dpr = more === 'many2' ? 2 : 0; Tempo.start(); } } if (hash.includes('lag')) Lag.start();      // address#m_zay opens the bunny
  main.addEventListener('pointerdown', down); main.addEventListener('pointermove', move); main.addEventListener('pointerup', up); main.addEventListener('pointercancel', lost); main.addEventListener('lostpointercapture', lost);
  main.addEventListener('wheel', e => { e.preventDefault(); if (scr === Gallery) Gallery.wheel(e.deltaY, pos(e).x);
    else if (scr === Draw && !Draw.act && !Draw.menu && !Draw.pan && !Draw.sh.todo && !Draw.late && Draw.onPaper(pos(e))) {
      const {x, y} = pos(e); Draw.zoomAt(Draw.zoom * Math.exp(-e.deltaY * .002), x, y);
    } }, { passive: false });
  for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); if (n === 'touchend') Snd.on(); if (n === 'touchstart' || n === 'touchmove') prune(e); }, { passive: false });
  self.addEventListener('keydown', e => { if (scr !== Draw || !(e.ctrlKey || e.metaKey)) return; const k = (e.key || '').toLowerCase(), z = k === 'z' || k === 'я'; if (z && !e.shiftKey) { e.preventDefault(); Draw.undo(); } else if ((z && e.shiftKey) || k === 'y' || k === 'н') { e.preventDefault(); Draw.redo(); } });
  let f1, f2; self.addEventListener('resize', () => { clearTimeout(f1); clearTimeout(f2); f1 = setTimeout(fit, 120); f2 = setTimeout(fit, 600); }); main.addEventListener('contextrestored', redraw); document.addEventListener('visibilitychange', () => { if (document.hidden) { for (const id of [...ptrs.keys()]) lost({ pointerId: id }); if (scr === Draw) Draw.keep(); Box.flush(true); Box.push(); Snd.close(); } }); self.addEventListener('pagehide', () => { if (scr === Draw) { Draw.resumeInk(true); if (Draw.act) Draw.lift(Draw.act); Draw.keep(); } Box.flush(true); Box.push(); });
  self.requestAnimationFrame(loop); if (!test) Box.cloud();
}
