/* What she has drawn. One record per picture: {o: strokes, d: finished, q: strokes of the previous finished drawing, t: time}.
   Kept in this browser: in its database (IndexedDB), which has room for hundreds of full pictures. Where there is none, and for the last strokes when
   the page closes, in localStorage. The owner's private data on the account gets a copy when that is available.
   KEY1 is where earlier versions of the game kept the drawings: they are read, and go only when there is no room and the database has confirmed its copy. */
const KEY1 = 'ozhyvy-1:', KEY = 'ozhyvy-2:', Box = {
  restoring: false, early: new Set(),
  s: {}, had: new Set(), tries: 0, db: null, dirty: new Set(), busy: false, onload: null, wait: new Set(), safe: {}, idb: null,
  /* a stroke as text. It never changes once it is finished, so the text is made once; the points go as small steps, one sign for each number */
  op(a) {
    if (a._s && a._sn === (a.p ? a.p.length : 0) && a._c === a.c) return a._s; const b = {}; for (const k in a) if (k[0] !== '_' && k !== 'p') b[k] = a[k];
    if (a.p) { let v = '', x = 0, y = 0; const put = d => { if (d >= -44 && d <= 44) { const c = d + 79; v += String.fromCharCode(c === 92 ? 124 : c); } else v += '!' + d.toString(36) + ';'; }; for (let i = 0; i < a.p.length; i += 2) { put(a.p[i] - x); put(a.p[i + 1] - y); x = a.p[i]; y = a.p[i + 1]; } b.v = v; }
    const s = JSON.stringify(b); if (!(scr === Draw && Draw.act && Draw.act.ink === a)) { a._s = s; a._sn = a.p ? a.p.length : 0; a._c = a.c; } return s;
  },
  points(v) { const p = []; let x = 0, y = 0, n = 0, i = 0; while (i < v.length) { let d; if (v[i] === '!') { const e = v.indexOf(';', i); if (e < 0) throw new Error('Incomplete stroke'); d = parseInt(v.slice(i + 1, e), 36); i = e + 1; } else { const c = v.charCodeAt(i++); d = (c === 124 ? 92 : c) - 79; } if (n++ & 1) p.push(y += d); else p.push(x += d); } return p; },
  pack(r) { if (r._raw) return r._raw; return `{"t":${r.t || 0},"d":${r.d ? 1 : 0},"q1":${r.q1 ? 1 : 0},"pt":${r.pt || 0},"o":[${r.o.map(Box.op).join()}],"q":${r.q ? '[' + r.q.map(Box.op).join() + ']' : 0}}`; },
  unpack(s) {
    const r = JSON.parse(s), one = b => { if (b && typeof b.v === 'string') { b.p = Box.points(b.v); delete b.v; } else if (b && typeof b.p === 'string') b.p = b.p === '' ? [] : b.p.split(' ').map(Number); return b; }, u = a => a.map(one).filter(b => b && (b.f !== undefined || b.x !== undefined || b.k || Array.isArray(b.p)));
    r.o = u(r.o || []); r.q = r.q ? u(r.q) : null; return r;
  },
  /* Keep the album in its compact form. A menu badge or a list of friends needs only the
     header, not millions of point coordinates. Old formats still go through the original reader. */
  header(s) {
    const h = /^\{"t":(\d+),"d":([01]),"q1":[01],"pt":[\d.eE+-]+,"o":\[/.exec(s);
    if (!h || !(s.endsWith(']}') || s.endsWith(',"q":0}'))) return Box.unpack(s);
    const start=h[0].length, hasOps=s[start]!==']', hasOld=s.endsWith(']}');
    // Read just the first operation's small header, never its encoded path.
    const first = hasOld && hasOps ? s.slice(start,start+256).split(/"v":|}/,1)[0] : '';
    const direct = /"[rfx]":/.test(first) || (/"e":1/.test(first) && !/"trace":1/.test(first));
    return { _raw:s, t:+h[1], d:+h[2], hasOps, hasOld, direct };
  },
  read(id) {
    const r = Box.s[id]; if (!r || !r._raw) return r;
    try { const v = Box.unpack(r._raw); v._source = r; return Box.s[id] = v; }
    catch (e) { delete Box.s[id]; Box.had.delete(id); return null; }
  },
  /* Only untouched records can return to the compact form. An edit detaches the original in save(). */
  release(id) {
    const r = Box.s[id];
    if (r && r._source && r._source.t === r.t && !(scr === Draw && Draw.id === id)) {
      Box.s[id] = r._source; delete Views.known[id];
    }
  },
  finished(id) {
    const r = Box.s[id]; if (!r) return false;
    if (!r._raw) return !!(Box.shown(id) || {}).d;
    return !!r.d || (r.hasOld && !(r.direct && themeOf(id) === 'paint'));
  },
  load() {
    for (const id in PICS) for (const k of [KEY1, KEY]) { try { const s = localStorage.getItem(k + id); if (!s) continue; const v = Box.header(s); if (!Box.s[id] || v.t >= Box.s[id].t) { Box.s[id] = v; Box.had.add(id); } } catch (e) { /* a broken record is a clean sheet */ } }
    Box.open();
  },
  /* the browser's database. What it holds is newer than localStorage unless the page was closed in the middle of a stroke */
  open() {
    const stop = () => { Box.restoring=false; Box.early.clear(); };
    try {
      const q = self.indexedDB.open('ozhyvy', 1); Box.restoring=true;
      q.onupgradeneeded = () => q.result.createObjectStore('pic', { keyPath: 'id' });
      q.onerror = stop;
      q.onsuccess = () => {
        const b=q.result, range=self.IDBKeyRange;
        b.onversionchange = () => { b.close(); Box.idb=null; stop(); };
        // Bound the amount of serialized drawing data delivered in one task.
        // Fetch the next group in its own transaction so input can run between groups.
        const batch = after => {
          const store=b.transaction('pic').objectStore('pic');
          const read=range ? store.getAll(after ? range.lowerBound(after,true) : undefined,8) : store.getAll();
          read.onerror=stop;
          read.onsuccess=() => {
            for (const v of read.result) {
              if (!PICS[v.id]) continue;
              try {
                const mine=Box.s[v.id];
                if (Box.early.has(v.id)) {
                  // First real stroke came in before the album. Preserve both
                  // versions, with the saved one reachable behind the new sheet.
                  const fresh=Box.get(v.id);
                  if (!fresh.q) { Box.behind(fresh,Box.unpack(v.v)); Box.save(v.id); }
                  continue;
                }
                if (mine && mine.t>=v.t) { if (mine.t===v.t) Box.safe[v.id]=v.t; continue; }
                Box.take(v.id,Box.header(v.v)); Box.safe[v.id]=v.t;
              } catch (e) { /* a broken record */ }
            }
            if (range && read.result.length===8) { batch(read.result[7].id); return; }
            stop(); Box.idb=b;
            for (const id in Box.s) if (Box.s[id].t && Box.safe[id]!==Box.s[id].t) Box.wait.add(id);
            if (Box.wait.size) Box.later(1500);
          };
        };
        batch();
      };
    } catch (e) { stop(); }
  },
  behind(current, saved) {
    if (!current || current.q) return;
    current.q = saved.o.length ? saved.o : saved.q || null;
    current.q1 = saved.o.length ? saved.d : saved.q1;
  },
  template(r) { return !r.t && !r.q && (!r.o.length || (r.o.length===1 && r.o[0].k===2)); },
  /* a newer record from the database */
  take(id, r) {
    const live = scr === Draw && Draw.id === id && Draw.sh, c = Box.s[id];
    if (live && r._raw) r = Box.unpack(r._raw);
    if (live && (Draw.act || (Draw.past.length && !Box.template(c)))) {
      Box.behind(c,r); return;
    }
    Box.s[id]=r; Box.had.add(id);
    if (live) {
      const colouring=Draw.stage===2 && Box.template(c);
      Draw.settled(); Draw.changed=false; Draw.sh.free(); Draw.sh=null; Draw.enter();
      if (colouring && Draw.stage<2) Draw.colour();
    }
    if (scr===Chooser && Chooser.id===id) Chooser.refresh();
    Box.changed?.(id);
  },
  get(id) { return Box.read(id) || (Box.s[id] = { o: [], d: 0, q: null, t: 0 }); },
  has(id) { const r = Box.s[id]; return !!r && (r._raw ? r.hasOps || r.hasOld : r.o.length > 0 || !!r.q); },
  /* the drawing to show: the finished one, or the previous finished one while the new one is not ready */
  shown(id) { const r = Box.read(id); if (!r) return null; const pt = r.pt || 1.5; if (r.d || (modeOf(id, r.o) === 'paint') || (r.q && (ownLesson(r.o)>=3 || r.o.some(o=>o.v3 && !o.e && (o.r!==undefined || o.f!==undefined || o.bkg))))) return { o: r.o, d: r.d ? 1 : 0, pt }; if (r.q) return { o: r.q, d: 1, pt }; return r.o.length ? { o: r.o, d: 0, pt } : null; },
  save(id) { if (Box.off) return; const r = Box.get(id);
    if (Box.restoring && !r.t) {
      if (Box.template(r)) return;
      Box.early.add(id);
    }
    delete r._source; r.t = Math.max(Date.now(), (r.t || 0) + 1); Box.wait.add(id); Box.dirty.add(id); Box.later(900); clearTimeout(Box.tm); Box.tm = setTimeout(Box.push, 2500); },
  /* writing waits for a pause between the strokes, but not longer than six seconds */
  later(ms) { const n = Date.now(); if (!Box.since) Box.since = n; clearTimeout(Box.tl); Box.tl = setTimeout(() => { if (scr === Draw && Draw.act && Date.now() - Box.since < 6000) Box.later(300); else Box.flush(); }, Math.max(0, Math.min(ms, Box.since + 6000 - n))); },
  /* last: the page may be closing, and only localStorage is sure to be written in time */
  flush(last) {
    if (Box.off) return;
    clearTimeout(Box.tl); Box.since = 0; const ids = [...Box.wait]; if (!ids.length) return; Box.wait.clear();
    for (const id of ids) {
      const r = Box.s[id]; if (!r) continue;
      const t = r.t, v = Box.pack(r);
      if (!r._raw && !(scr === Draw && Draw.id === id && (Draw.act || Draw.jobs.length))) r._source = Box.header(v);
      if (last || !Box.idb) Box.here(id, v);
      if (Box.idb) Box.there(id, v, t);
    }
  },
  there(id, v, t) {
    const fail = () => { Views.clear(); if (!Box.here(id, v)) { Box.wait.add(id); Box.later(5000); } };
    try { const x = Box.idb.transaction('pic', 'readwrite'); x.objectStore('pic').put({ id, v, t }); x.oncomplete = () => { Box.safe[id] = t; try { const s = localStorage.getItem(KEY + id); if (s && +(/^\{"t":(\d+)/.exec(s) || [0, 0])[1] <= t) localStorage.removeItem(KEY + id); } catch (e) { /* it can stay */ } }; x.onabort = x.onerror = fail; } catch (e) { fail(); }
  },
  /* into localStorage. If it is full, the old copies go of the pictures that the database is known to hold as they are now */
  here(id, v) {
    const put = () => { try { localStorage.setItem(KEY + id, v); return true; } catch (e) { return false; } }; if (put()) return true;
    for (const k in Box.safe) if (Box.s[k] && Box.safe[k] >= Box.s[k].t && k !== id) { try { localStorage.removeItem(KEY1 + k); localStorage.removeItem(KEY + k); } catch (e) { return false; } if (put()) return true; }
    try { if (localStorage.getItem(KEY1 + id)) { const old = localStorage.getItem(KEY1 + id); localStorage.removeItem(KEY1 + id); if (put()) return true; localStorage.setItem(KEY1 + id, old); } } catch (e) { /* nothing more to do */ } return false;
  },
  async push() {
    if (!Box.db || Box.busy) return; Box.busy = true; let bad = 0;
    for (const id of [...Box.dirty]) { Box.dirty.delete(id); try { await Box.db.set(id, { v: Box.fit(Box.get(id)), t: Box.s[id].t }); } catch (e) { bad = 1; Box.dirty.add(id); } }
    Box.busy = false; if (Box.dirty.size) { clearTimeout(Box.tm); Box.tm = setTimeout(Box.push, bad ? 30000 : 2500); }
  },
  /* a cloud document holds 256 KB at most: first without the old drawing, then with fewer points */
  fit(r) {
    let s = Box.pack(r); if (s.length > 230000) s = Box.pack({ ...r, q: null });
    for (let n = 2; s.length > 230000 && n < 12; n++) s = Box.pack({ ...r, q: null, o: r.o.map(o => o.p ? { ...o, _s: 0, p: o.p.filter((v, i) => (i >> 1) % n === 0 || i >= o.p.length - 2) } : o) });
    return s;
  },
  /* the cloud's drawing meets what she has made here before the answer came */
  merge(id, r) {
    const c = Box.read(id), live = scr === Draw && Draw.id === id && Draw.sh; if (c && Box.had.has(id) && !live) { Box.s[id] = r; if (scr === Chooser) Chooser.pic = null; return; }
    if (!c || (!live && !c.t)) { Box.s[id] = r; if (scr === Chooser) Chooser.pic = null; return; }
    if (c.d) return; if (live) { if (Draw.act) Draw.lift(Draw.act); Draw.jobs = Draw.jobs.filter(j => !j(1)); }
    if (r.d || r.q) c.q = r.d ? r.o : r.q; c.pt = Math.max(c.pt || 0, r.pt || 0);
    if (!r.d && r.o.length) { if (live) { Draw.shown = Draw.shown || -9; Draw.lay(r.o.concat(Draw.sh.ops)); } else c.o = r.o.concat(c.o); }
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
        try { Box.merge(id, Box.unpack(v.v)); Box.had.add(id); if (Box.changed) Box.changed(id); } catch (e) { continue; } Box.wait.add(id); Box.later(900);
      }
      const there = {}; snap.docs.forEach(d => { const v = d.data(); there[d.id] = v ? v.t : 0; });
      for (const id in Box.s) if (Box.s[id].t > (there[id] || 0)) Box.dirty.add(id);
      Box.db = { set: (id, v) => db.doc(col + '/' + id).set(v) }; Box.push();
    } catch (e) { if (++Box.tries < 8) setTimeout(Box.cloud, 15000); }
  },
};
