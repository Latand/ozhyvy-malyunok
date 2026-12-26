/* Ready views of drawings. Painting a full drawing again from its strokes takes seconds, and the menu, the paper and the games all need it.
   So the painted layers of the last drawings stay in memory, and a copy of each view lies in a database of its own. It is only a convenience:
   anything missing or old is painted again from the strokes, a little in every frame. A view belongs to its strokes by a signature. */
const Views = {
  L: [], rows: {}, db: null, all: null, want: [], job: null, bad: {}, unfit: {}, known: {}, quiet: 0, last: 0, quota: 6,
  sig(ops) {
    let h = 2166136261; const n = v => { h = Math.imul(h ^ (v | 0), 16777619); }, s = v => { if (typeof v === 'string') for (let i = 0; i < v.length; i++) n(v.charCodeAt(i)); else n(v === undefined ? -7 : v); };
    for (const o of ops) { s(o.c); s(o.b); s(o.r); s(o.t); s(o.w); s(o.f); s(o.x); n((o.k ? 1 : 0) + (o.e ? 2 : 0) + (o.z ? 4 : 0) + (o.m ? 8 : 0) + (o.l ? 16 : 0)); const p = o.p; if (p) { n(p.length); for (let i = 0; i < p.length; i += p.length > 40 ? 7 : 1) n(p[i]); } } return ops.length + '.' + (h >>> 0).toString(36);
  },
  /* the same for a drawing at rest, counted once: every change of a drawing gives it a new time */
  rest(id, d) { const k = this.known[id], t = Box.get(id).t; if (k && k.o === d.o && k.n === d.o.length && k.t === t) return k; return this.known[id] = { o: d.o, n: d.o.length, t, sig: this.sig(d.o), cheap: this.cheap(d.o) }; },
  /* about how many milliseconds of painting */
  cost(ops) { let n = 0; for (const o of ops) n += o.t ? 7 : o.r !== undefined || o.f !== undefined ? 1.2 : .25; return n; },
  cheap(ops) { return this.cost(ops) < 90; },
  of(id, ops) { const mine = this.L.filter(v => v.id === id); if (!mine.length) return null; const s = this.sig(ops), v = mine.find(q => q.sig === s); if (v) { this.L.splice(this.L.indexOf(v), 1); this.L.unshift(v); } return v || null; },
  drop(v) { for (const q of [v.ink, v.pc]) if (q) { if (q.close) q.close(); else free(q); } },
  add(v) { this.L = this.L.filter(q => { const same = q.id === v.id && q.sig === v.sig; if (same) this.drop(q); return !same; }); this.L.unshift(v); let n = 0; this.L = this.L.filter((q, i) => { n += (q.ink ? q.ink.width * q.ink.height : 0) + (q.pc ? q.pc.width * q.pc.height : 0); if (i && n > 14e6) { this.drop(q); return false; } return true; }); return v; },
  /* the sheet is put away: its layers go into a view as they are */
  keep(id, sh) { if (!sh || sh.todo || sh.lost || !sh.ink || !sh.ops.length) return; sh.flush(); this.add({ id, sig: this.sig(sh.ops), k: sh.k, box: sh.box, ink: sh.ink, pc: sh.pc, soft: !!sh.soft }); sh.ink = sh.pc = null; },
  /* the picture of a sheet for the menu, or null while it is on its way */
  pic(id, px, draft) {
    const d = drawnOf(id, draft); if (!d || this.cheap(d.o) || this.of(id, d.o)) return sheetPic(id, px, draft); const r = this.rows[id], sig = this.sig(d.o); if (this.bad[id + sig]) return sheetPic(id, px, draft);
    if (r && r.sig === sig && r.d === (d.d ? 1 : 0) && !r.bad) { if (r.im) { const cv = newCanvas(px, px), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(r.im, 0, 0, px, px); if (r.im.close) r.im.close(); r.im = null; r.on = 0; return cv; } if (!r.on) { r.on = 1; this.bitmap(r.small).then(q => { r.im = q; }, () => { r.bad = 1; }); } return null; }
    if (!this.want.some(q => q.id === id && q.sig === sig)) this.want.push({ id, sig, o: d.o, pt: d.pt }); return null;
  },
  async bitmap(b) { return self.createImageBitmap(b); },
  /* bring a view from the database, so that the paper or a game opens at once */
  fetch(id) {
    const r = this.rows[id], d = Box.shown(id); if (!r || r.on2 || r.bad || !d || r.sig !== this.sig(d.o) || this.L.some(v => v.id === id && v.sig === r.sig)) return; r.on2 = 1;
    Promise.all([this.bitmap(r.ink), r.pc ? this.bitmap(r.pc) : null]).then(([ink, pc]) => { r.on2 = 0; if (!this.L.some(v => v.id === id && v.sig === r.sig)) { this.add({ id, sig: r.sig, k: r.k, box: r.box, ink, pc, soft: true }); if (scr === Chooser && Chooser.id === id) Chooser.stale = true; } }, () => { r.on2 = 0; r.bad = 1; });
  },
  /* can this drawing be shown right now? If not, it is sent for */
  handy(id) { const d = Box.shown(id); if (!d || this.cheap(d.o) || this.of(id, d.o)) return true; this.fetch(id); return false; },
  pace(ms) { const gap = ms - this.last; this.last = ms; this.quota = gap > 40 ? Math.max(1, this.quota * .6) : Math.min(80, this.quota + .5); return gap; },
  /* called in every frame of the menu: paint a little of what is missing, then put copies into the database */
  tick(ms) {
    const gap = this.pace(ms); if (still || ptrs.size) { this.quiet = 0; return; } this.quiet += Math.min(gap, 100);
    if (!this.job) { const q = this.next(); if (!q) { if (this.quiet > 700) this.store(); return; } this.job = q; return; }
    const q = this.job; try { if (!q.sh) { q.sh = new Sheet(q.id, 1, undefined, q.pt); q.sh.load(q.o); return; } if (!q.sh.work(scr === Chooser ? 14 : 9, Math.ceil(this.quota))) return; this.keep(q.id, q.sh); } catch (e) { console.error(e); this.bad[q.id + q.sig] = 1; } if (q.sh) q.sh.free(); this.job = null; Gallery.forget(q.id); if (scr === Chooser && Chooser.id === q.id) Chooser.stale = true;
  },
  /* first the drawing that she has opened, then those in sight, then all the others that have no good copy yet */
  next() {
    const ok = q => !this.bad[q.id + q.sig] && !this.L.some(v => v.id === q.id && v.sig === q.sig && !v.soft), of = (id, d) => ({ id, sig: this.sig(d.o), o: d.o, pt: d.pt });
    if (scr === Chooser) { const d = drawnOf(Chooser.id, true); if (!d || this.cheap(d.o)) return null; const q = of(Chooser.id, d), r = this.rows[q.id]; return ok(q) && !this.of(q.id, q.o) && !(r && r.on2) ? q : null; }
    const see = SECT[Gallery.sect].ids, w = this.want.filter(q => see.includes(q.id) && ok(q) && !this.of(q.id, q.o))[0]; this.want = []; if (w) return w; if (this.quiet < 1500 || !this.db || this.busy || this.store()) return null;       // what is painted goes into the database first: memory holds only a few views, and the first would be gone before the last is painted
    for (const id in Box.s) { const d = PICS[id] && Box.shown(id); if (!d || !d.o.length) continue; const k = this.rest(id, d); if (k.cheap || this.unfit[id + k.sig]) continue; const q = { id, sig: k.sig, o: d.o, pt: d.pt }; if (!this.stored(q, d) && ok(q)) return q; } return null;
  },
  stored(q, d) { const r = this.rows[q.id]; return !!r && !r.bad && r.sig === q.sig && r.d === (d.d ? 1 : 0); },
  /* one view into the database; true = there was one to put */
  store() {
    if (!this.db || this.busy) return false; let d; const v = this.L.find(q => { if (q.soft || this.unfit[q.id + q.sig]) return false; d = Box.shown(q.id); if (!d || !d.o.length) return false; const k = this.rest(q.id, d); return !k.cheap && k.sig === q.sig && !this.stored(q, d); }); if (!v) return false; this.busy = true;
    const S = v.k > 1.1 ? { k: 1, box: { x: -PAD, y: -PAD, w: 1000 + PAD * 2, h: 1000 + PAD * 2 } } : v, tmp = [], out = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/webp', q));
    const blob = q => { if (!q) return null; let c = q; if (S !== v) { c = newCanvas(S.box.w, S.box.h); tmp.push(c); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(q, v.box.x - S.box.x, v.box.y - S.box.y, v.box.w, v.box.h); } return out(c, .92); };
    const sm = sheetPic(v.id, 480); tmp.push(sm);
    Promise.all([blob(v.ink), blob(v.pc), out(sm, .9)]).then(([ink, pc, small]) => {
      const r = { id: v.id, sig: v.sig, d: d.d ? 1 : 0, k: S.k, box: S.box, ink, pc, small }, x = this.db.transaction('view', 'readwrite'); x.objectStore('view').put(r); x.oncomplete = () => { this.rows[r.id] = r; }; x.onabort = x.onerror = () => { this.db = null; };
    }).catch(() => { this.unfit[v.id + v.sig] = 1; }).then(() => { free(...tmp); this.busy = false; }); return true;
  },
  open() {
    if (!self.createImageBitmap) return; try {
      const q = self.indexedDB.open('ozhyvy-views', 1); q.onupgradeneeded = () => q.result.createObjectStore('view', { keyPath: 'id' }); q.onerror = q.onblocked = () => {};
      q.onsuccess = () => { const b = q.result; b.onversionchange = () => { b.close(); this.db = null; }; const g = b.transaction('view').objectStore('view').getAll(); g.onerror = () => {}; g.onsuccess = () => { for (const r of g.result) this.rows[r.id] = r; this.db = this.all = b; }; };
    } catch (e) { /* painted from the strokes */ }
  },
  /* no room for the drawings themselves: the copies go first */
  clear() { try { if (this.all) this.all.transaction('view', 'readwrite').objectStore('view').clear(); } catch (e) { /* nothing to free */ } this.db = null; this.rows = {}; },
};
