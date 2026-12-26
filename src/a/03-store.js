/* What she has drawn. One record per picture: {o: strokes, d: finished, q: strokes of the previous finished drawing, t: time}.
   Kept in this browser at once, and in the owner's private data on the account when that is available. */
const KEY = 'ozhyvy-1:', Box = {
  s: {}, had: new Set(), tries: 0, db: null, dirty: new Set(), busy: false, onload: null,
  pack(r) { return JSON.stringify({ t: r.t, d: r.d ? 1 : 0, q1: r.q1 ? 1 : 0, pt: r.pt || 0, o: r.o.map(Box.po), q: r.q ? r.q.map(Box.po) : 0 }); },
  po(a) { const b = { ...a }; delete b._n; delete b._l; delete b._k; delete b._q; if (b.p) b.p = b.p.join(' '); return b; },
  unpack(s) { const r = JSON.parse(s), u = a => a.map(b => (b.p !== undefined ? { ...b, p: b.p === '' ? [] : b.p.split(' ').map(Number) } : b)).filter(b => b && (b.f !== undefined || b.x !== undefined || b.k || Array.isArray(b.p))); r.o = u(r.o || []); r.q = r.q ? u(r.q) : null; return r; },
  load() {
    for (const id in PICS) { try { const s = localStorage.getItem(KEY + id); if (s) { Box.s[id] = Box.unpack(s); Box.had.add(id); } } catch (e) { /* a broken record is a clean sheet */ } }
  },
  get(id) { return Box.s[id] || (Box.s[id] = { o: [], d: 0, q: null, t: 0 }); },
  has(id) { const r = Box.s[id]; return !!r && (r.o.length > 0 || !!r.q); },
  /* the drawing to show: the finished one, or the previous finished one while the new one is not ready */
  shown(id) { const r = Box.s[id]; if (!r) return null; const pt = r.pt || 1.5; if (r.d || (modeOf(id) === 'paint' && r.o.length)) return { o: r.o, d: r.d ? 1 : 0, pt }; if (r.q) return { o: r.q, d: 1, pt }; return r.o.length ? { o: r.o, d: 0, pt } : null; },
  save(id) {
    const r = Box.get(id); r.t = Date.now();
    try { localStorage.setItem(KEY + id, Box.pack(r)); } catch (e) { /* full or closed: the drawing still lives until the page closes */ }
    Box.dirty.add(id); clearTimeout(Box.tm); Box.tm = setTimeout(Box.push, 2500);
  },
  async push() {
    if (!Box.db || Box.busy) return; Box.busy = true; let bad = 0;
    for (const id of [...Box.dirty]) { Box.dirty.delete(id); try { await Box.db.set(id, { v: Box.fit(Box.s[id]), t: Box.s[id].t }); } catch (e) { bad = 1; Box.dirty.add(id); } }
    Box.busy = false; if (Box.dirty.size) { clearTimeout(Box.tm); Box.tm = setTimeout(Box.push, bad ? 30000 : 2500); }
  },
  /* a cloud document holds 256 KB at most: first without the old drawing, then with fewer points */
  fit(r) {
    let s = Box.pack(r); if (s.length > 230000) s = Box.pack({ ...r, q: null });
    for (let n = 2; s.length > 230000 && n < 12; n++) s = Box.pack({ ...r, q: null, o: r.o.map(o => o.p ? { ...o, p: o.p.filter((v, i) => (i >> 1) % n === 0 || i >= o.p.length - 2) } : o) });
    return s;
  },
  /* the cloud's drawing meets what she has made here before the answer came */
  merge(id, r) {
    const c = Box.s[id], live = scr === Draw && Draw.id === id && Draw.sh; if (c && Box.had.has(id) && !live) { Box.s[id] = r; if (scr === Chooser) Chooser.pic = null; return; }
    if (!c || (!live && !c.t)) { Box.s[id] = r; if (scr === Chooser) Chooser.pic = null; return; }
    if (c.d) return; if (live) { if (Draw.act) Draw.lift(Draw.act); Draw.jobs = Draw.jobs.filter(j => !j(1)); }
    if (r.d || r.q) c.q = r.d ? r.o : r.q; c.pt = Math.max(c.pt || 0, r.pt || 0);
    if (!r.d && r.o.length) { if (live) { Draw.sh.ops = r.o.concat(Draw.sh.ops); Draw.shown = Draw.shown || -9; Draw.lay(); } else c.o = r.o.concat(c.o); }
    Box.save(id);
  },
  async cloud() {
    try {
      const c = self.claude; if (!c || !c.use) return; const again = () => { if (++Box.tries < 8) setTimeout(Box.cloud, 15000); };
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return;
      const uid = await user.id(); if (!uid) return;
      const col = 'data/users/' + uid, snap = await db.collection(col).get();
      if (snap.metadata && snap.metadata.fromCache) return again();          // not a real answer: write nothing over it
      for (const d of snap.docs) {
        const v = d.data(), id = d.id; if (!PICS[id] || !v || typeof v.v !== 'string') continue;
        const mine = Box.s[id]; if (mine && mine.t >= v.t && Box.had.has(id)) continue; if (Box.had.has(id) && scr === Draw && Draw.id === id) continue;
        try { Box.merge(id, Box.unpack(v.v)); Box.had.add(id); if (Box.changed) Box.changed(id); } catch (e) { continue; } try { localStorage.setItem(KEY + id, Box.pack(Box.s[id])); } catch (e) { /* memory and the cloud are enough */ }
      }
      const there = {}; snap.docs.forEach(d => { const v = d.data(); there[d.id] = v ? v.t : 0; });
      for (const id in Box.s) if (Box.s[id].t > (there[id] || 0)) Box.dirty.add(id);
      Box.db = { set: (id, v) => db.doc(col + '/' + id).set(v) }; Box.push();
    } catch (e) { if (++Box.tries < 8) setTimeout(Box.cloud, 15000); }
  },
};
