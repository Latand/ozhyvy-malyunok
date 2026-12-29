/* Ready views of drawings. Painting a full drawing again from its strokes takes seconds, and the menu, the paper and the games all need it.
   So the painted layers of the last drawings stay in memory, and a copy of each view lies in a database of its own. It is only a convenience:
   anything missing or old is painted again from the strokes, a little in every frame. A view belongs to its strokes by a signature. */
const Views = {
  L: [], rows: {}, pending: {}, thumbs: new Map(), db: null, all: null, want: [], job: null, bad: {}, unfit: {}, known: {}, quiet: 0, last: 0, quota: 6,
  sig(ops) {
    let h = 2166136261; const n = v => { h = Math.imul(h ^ (v | 0), 16777619); }, s = v => { if (typeof v === 'string') for (let i = 0; i < v.length; i++) n(v.charCodeAt(i)); else n(v === undefined ? -7 : v); };
    for (const o of ops) { s(o.c); s(o.b); s(o.r); s(o.t); s(o.w); s(o.f); s(o.x);
      if (o.pat) s(o.pat);
      if (o.stamp) s(256);
      if (o.fit) s(o.fit);
      if (o.a || o.v3 || o.learn) { s(o.a); s(o.v3); s(o.learn); }
      if (o.k !== undefined || o.bkg !== undefined || o.skip !== undefined || o.v2 !== undefined || o.guide !== undefined) {
        s(o.k); s(o.s); s(o.bkg); s(o.skip); s(o.v2); s(o.guide === undefined ? undefined : Math.round(o.guide * 10000));
      }
      n((o.k ? 1 : 0) + (o.e ? 2 : 0) + (o.z ? 4 : 0) + (o.m ? 8 : 0) + (o.l ? 16 : 0) + (o.fine ? 32 : 0) + (o.hand ? 64 : 0) + (o.nib ? 128 : 0)); const p = o.p; if (p) { n(p.length); for (let i = 0; i < p.length; i += p.length > 40 ? 7 : 1) n(p[i]); } } return ops.length + '.' + (h >>> 0).toString(36);
  },
  /* the same for a drawing at rest, counted once: every change of a drawing gives it a new time */
  rest(id, d) { const k = this.known[id], t = Box.get(id).t; if (k && k.o === d.o && k.n === d.o.length && k.t === t) return k; return this.known[id] = { o: d.o, n: d.o.length, t, sig: this.sig(d.o), cheap: this.cheap(d.o) }; },
  /* about how many milliseconds of painting */
  cost(ops) {
    let n = 0;
    for (const o of ops) {
      n += o.t ? 7 : o.r !== undefined || o.f !== undefined ? 1.2 : .25;
      // A single continuous detail stroke can span thousands of mask samples.
      if (o.p) n += o.p.length / (o.m || o.fine ? 24 : o.t ? 64 : 360);
    }
    return n;
  },
  cheap(ops) { return this.cost(ops) < 90; },
  of(id, ops, sig) { if (!this.L.some(v => v.id === id)) return null; const s = sig || this.sig(ops), v = this.L.find(q => q.id === id && q.sig === s); if (v) { this.L.splice(this.L.indexOf(v), 1); this.L.unshift(v); } return v || null; },
  drop(v) { v.coverage = null; for (const q of [v.ink, v.pc]) if (q) { if (q.close) q.close(); else free(q); } },
  add(v) { this.L = this.L.filter(q => { const same = q.id === v.id && q.sig === v.sig; if (same) this.drop(q); return !same; }); this.L.unshift(v); let n = 0; this.L = this.L.filter((q, i) => { n += (q.ink ? q.ink.width * q.ink.height : 0) + (q.pc ? q.pc.width * q.pc.height : 0); if (i && (i >= 8 || n > 8e6)) { this.drop(q); return false; } return true; }); return v; },
  /* A finished tracing needs coverage for tints in the menu. It can be
     rebuilt from the template samples and the detail grid alone. Never keep
     the editor, its undo history or the child's original point arrays here. */
  coverage(sh) {
    if (sh.pg || !sh.st || !sh.dc || this.cheap(sh.ops)) return null;
    const cov = sh.st.map(s => s.runs.map(r => r.cov.map(v => v && { x: v.x, y: v.y, c: v.c })));
    return { pt: sh.pt, dc: sh.dc.slice(), cov };
  },
  /* the sheet is put away: its layers go into a view as they are */
  keep(id, sh) {
    if (!sh || sh.todo || sh.lost || !sh.ink || !sh.ops.length) return;
    sh.flush();
    this.add({ id, sig: this.sig(sh.ops), k: sh.k, box: sh.box, ink: sh.ink, pc: sh.pc,
      coverage: this.coverage(sh), live: sh.pc ? liveOf(sh.fx) : null, soft: !!sh.soft });
    sh.ink = sh.pc = null;
  },
  /* Only signatures are kept for the album. Read compressed layers for ONE
     requested drawing, decode only the thumbnail or layers actually needed,
     then let the blobs go. Never let a blocked cache hold up a drawing. */
  releaseThumb(id) {
    const t = this.thumbs.get(id);
    if (t) { t.im.close?.(); this.thumbs.delete(id); }
  },
  cancel(id) {
    const p = this.pending[id];
    if (p) { clearTimeout(p.timer); delete this.pending[id]; }
  },
  read(id, sig, done, full) {
    if (!this.db || (this.job?.id === id && this.job.sig === sig)) return false;
    const old = this.pending[id], info = this.rows[id];
    if (old) {
      if (old.sig === sig && old.time === Box.s[id]?.t) { if (full) old.full = true; return true; }
      this.cancel(id);
    }
    if (info && (info.sig !== sig || (!full && info.d !== done))) return false;
    if (Object.keys(this.pending).length >= 4) return false;
    const p = this.pending[id] = { sig, full, time: Box.s[id]?.t };
    const current = () => {
      if (this.pending[id] !== p) return false;
      if (p.time === Box.s[id]?.t) return true;
      this.cancel(id); return false;
    };
    const fail = () => {
      if (this.pending[id] !== p) return;
      this.cancel(id);
      this.rows[id] = {}; // negative result; rebuild from strokes
    };
    p.timer = setTimeout(fail, 1400);
    try {
      const req = this.db.transaction('view').objectStore('view').get(id);
      req.onerror = fail;
      req.onsuccess = async () => {
        if (!current()) return;
        const r = req.result;
        if (!r || r.sig !== sig || !r.ink || !r.box || !(r.k > 0)) { fail(); return; }
        this.rows[id] = { sig, d: r.d };
        try {
          if (!p.full && r.d === done && r.small) {
            const im = await self.createImageBitmap(r.small);
            if (!current()) { im.close?.(); return; }
            if (!p.full) {
              this.releaseThumb(id); this.thumbs.set(id, { sig, done, im });
              if (this.thumbs.size > 4) this.releaseThumb(this.thumbs.keys().next().value);
              this.cancel(id); return;
            }
            im.close?.(); // the picture was opened during thumbnail decoding
          }
          if (p.full) {
            const results = await Promise.allSettled([r.ink, r.pc].map(async b => b ? self.createImageBitmap(b) : null));
            const v = { id, sig, k: r.k, box: r.box, ink: results[0].value, pc: results[1].value, live: r.live, soft: true };
            if (results.some(q => q.status === 'rejected')) { this.drop(v); fail(); return; }
            if (!current() || this.of(id, null, sig)) this.drop(v);
            else {
              this.add(v);
              if (scr === Chooser && Chooser.id === id) Chooser.stale = true;
            }
          } else fail();
          if (current()) this.cancel(id);
        } catch (e) { fail(); }
      };
    } catch (e) { fail(); return false; }
    return true;
  },
  /* the picture of a sheet for the menu, or null while it is on its way */
  pic(id, px, draft) {
    const d = drawnOf(id, draft); if (!d) return sheetPic(id, px, draft);
    const { sig, cheap } = this.rest(id, d), v = this.of(id, d.o, sig), done = d.d ? 1 : 0;
    if (cheap || v) { this.releaseThumb(id); return sheetPic(id, px, draft, false, v); }
    if (this.bad[id + sig]) return sheetPic(id, px, false, true);
    const t = this.thumbs.get(id);
    if (t && t.sig === sig && t.done === done) {
      const cv = newCanvas(px, px), c = cv.getContext('2d');
      c.imageSmoothingQuality = 'high'; c.drawImage(t.im, 0, 0, px, px);
      this.releaseThumb(id); return cv;
    }
    this.releaseThumb(id);
    if (this.job?.id === id && this.job.sig === sig) return null;
    if (this.read(id, sig, done, !!draft)) return null;
    if (!this.want.some(q => q.id === id && q.sig === sig)) this.want.push({ id, sig, o: d.o, pt: d.pt });
    return null;
  },
  /* bring a view from the database, so that the paper or a game opens at once */
  fetch(id) {
    const d = Box.shown(id); if (!d) return;
    const k = this.rest(id, d);
    if (!k.cheap && !this.of(id, d.o, k.sig)) this.read(id, k.sig, d.d ? 1 : 0, true);
  },
  /* can this drawing be shown right now? If not, it is sent for */
  handy(id) { const d = Box.shown(id); if (!d) return true; const k = this.rest(id, d); if (k.cheap || this.of(id, d.o, k.sig)) return true; this.fetch(id); return false; },
  pace(ms) {
    // Discard results from sections we have already left, including decodes
    // still in flight. Their completion handlers will close late bitmaps.
    const visible = id => scr === Gallery && SECT[Gallery.sect].ids.includes(id);
    for (const id of this.thumbs.keys()) if (!visible(id)) this.releaseThumb(id);
    for (const id in this.pending) if (!visible(id) && !this.pending[id].full) this.cancel(id);
    if (scr !== Gallery && scr !== Chooser && (this.job || this.want.length)) {
      this.job?.sh?.free(); this.job = null; this.want = [];
    }
    const gap = ms - this.last; this.last = ms; this.quota = gap > 40 ? Math.max(1, this.quota * .6) : Math.min(80, this.quota + .5); return gap; },
  /* called in every frame of the menu: paint a little of what is missing, then put copies into the database */
  tick(ms) {
    const gap = this.pace(ms); if (still || ptrs.size) { this.quiet = 0; return; } this.quiet += Math.min(gap, 100);
    // A child can switch tabs or choose a sheet long before a large preview is ready.
    // Stop the old render instead of making the new picture wait behind it.
    if (this.job && ((scr === Chooser ? this.job.id !== Chooser.id : !SECT[Gallery.sect].ids.includes(this.job.id)) ||
        this.job.time !== Box.s[this.job.id]?.t || this.of(this.job.id, null, this.job.sig))) {
      if (this.job.sh) this.job.sh.free();
      this.job = null;
    }
    if (!this.job) { const q = this.next(); if (!q) { if (this.quiet > 700) this.store(); return; } q.time = Box.s[q.id]?.t; this.job = q; return; }
    const q = this.job; try { if (!q.sh) { q.sh = new Sheet(q.id, 1, undefined, q.pt); q.sh.load(q.o); return; } if (!q.sh.work(scr === Chooser ? 14 : 9, Math.ceil(this.quota))) return; this.keep(q.id, q.sh); } catch (e) { console.error(e); this.bad[q.id + q.sig] = 1; } if (q.sh) q.sh.free(); this.job = null; Gallery.forget(q.id); if (scr === Chooser && Chooser.id === q.id) Chooser.stale = true;
  },
  /* Only rebuild requested previews; a new tab must not queue the full album. */
  next() {
    const need = q => !this.bad[q.id + q.sig] && !this.pending[q.id] && !this.of(q.id, q.o, q.sig);
    const want = this.want; this.want = [];
    if (scr === Chooser) {
      const id = Chooser.id, d = drawnOf(id, true);
      if (!d || this.rest(id, d).cheap) return null;
      const q = { id, sig: this.rest(id, d).sig, o: d.o, pt: d.pt };
      return need(q) && !this.read(id, q.sig, d.d ? 1 : 0, true) ? q : null;
    }
    return want.find(q => SECT[Gallery.sect].ids.includes(q.id) && need(q) && !this.thumbs.has(q.id));
  },
  stored(q, d) { const r = this.rows[q.id]; return !!r && !r.bad && r.sig === q.sig && r.d === (d.d ? 1 : 0); },
  /* one view into the database; true = there was one to put */
  store() {
    if (!this.db || this.busy) return false; let d; const v = this.L.find(q => { if (q.soft || this.pending[q.id] || this.unfit[q.id + q.sig]) return false; if (Box.s[q.id] && Box.s[q.id]._raw) return false; d = Box.shown(q.id); if (!d || !d.o.length) return false; const k = this.rest(q.id, d); return !k.cheap && k.sig === q.sig && !this.stored(q, d); }); if (!v) return false; this.busy = true;
    const db = this.db;
    const S = v.k > 1.1 ? { k: 1, box: { x: -PAD, y: -PAD, w: 1000 + PAD * 2, h: 1000 + PAD * 2 } } : v, tmp = [], out = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/webp', q));
    const blob = q => { if (!q) return null; let c = q; if (S !== v) { c = newCanvas(S.box.w, S.box.h); tmp.push(c); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(q, v.box.x - S.box.x, v.box.y - S.box.y, v.box.w, v.box.h); } return out(c, .92); };
    const sm = sheetPic(v.id, 480, false, false, v); tmp.push(sm);
    Promise.all([blob(v.ink), blob(v.pc), out(sm, .9)]).then(([ink, pc, small]) => {
      if (this.db !== db) return;
      const r = { id: v.id, sig: v.sig, d: d.d ? 1 : 0, k: S.k, box: S.box, ink, pc, small, live: v.live };
      const x = db.transaction('view', 'readwrite');
      x.objectStore('view').put(r);
      return new Promise(resolve => {
        x.oncomplete = () => {
          if (this.db === db) { this.cancel(r.id); this.rows[r.id] = { sig: r.sig, d: r.d }; }
          resolve();
        };
        x.onabort = x.onerror = () => { if (this.db === db) this.db = null; resolve(); };
      });
    }).catch(() => { this.unfit[v.id + v.sig] = 1; }).then(() => { free(...tmp); this.busy = false; }); return true;
  },
  open() {
    if (!self.createImageBitmap) return; try {
      const q = self.indexedDB.open('ozhyvy-views', 1); q.onupgradeneeded = () => q.result.createObjectStore('view', { keyPath: 'id' }); q.onerror = q.onblocked = () => {};
      q.onsuccess = () => {
        const b = q.result; b.onversionchange = () => { b.close(); this.db = null; };
        this.db = this.all = b;
      };
    } catch (e) { /* painted from the strokes */ }
  },
  /* no room for the drawings themselves: the copies go first */
  clear() {
    for (const id in this.pending) this.cancel(id);
    for (const id of this.thumbs.keys()) this.releaseThumb(id);
    try { if (this.all) this.all.transaction('view', 'readwrite').objectStore('view').clear(); } catch (e) { /* nothing to free */ } this.db = null; this.rows = {}; },
};
