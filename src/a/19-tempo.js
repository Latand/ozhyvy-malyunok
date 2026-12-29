/* A speed test. It works on a blank sheet of its own: her drawings are neither shown nor touched, and nothing is saved until the page is opened again. The address of the page with #r_kyt,tempo at the end opens that picture, lets a made-up finger draw with every brush and writes the times on the page.
   #r_kyt,many: the picture gets 300 strokes, then come 40 short quick strokes with 16 points a frame, as from a fast mouse; then the time to open such a picture again and to make its small picture. #r_kyt,menu: also the menu with many such pictures. #r_kyt,many2: the same with two points of the sheet for one of the screen.
   down, up: work when the finger comes and goes, move: work for the new points of the finger, frame: work for one picture (both in ms), gap: time from one picture to the next, worst: the longest gap. */
const Tempo = {
  on: false, out: [], q: [],
  dpr: 0,
  /* many short strokes on a full picture in a full store */
  *crowd() {
    const D = Draw, rest = function* (n, m) { for (let i = 0; i < n; i++) yield m; }, M = () => ({ mv: [], fr: [], gap: [], dn: [], up: [] }); if (this.dpr) { this.force = this.dpr; fit(); }
    yield* rest(20, M()); if (D.stage < 2) { D.pick(1); D.colour(); yield* rest(40, M()); }
    const X = D.ox, Y = D.oy, u = D.u, at = k => [X + (150 + (k * 137) % 700) * u, Y + (200 + (k * 211) % 600) * u], short = (k, n, r) => { const [x, y] = at(k), a = []; for (let i = 0; i < n; i++) a.push([x + Math.sin(i * .9 + k) * r, y + i * 3 - n * 1.5 + Math.cos(i * .5) * r * .4]); return a; };
    for (let k = 0; k < 300; k++) { D.pick(k % 8); D.br = k % D.bs.length; for (const _ of this.stroke(short(k, 41, 60), M())) if (k % 3 === 0) break; if (D.act) D.lift(D.act); if (k % 6 === 0) yield null; } D.changed = true; D.keep(); yield* rest(90, M());
    let m = M(); yield* rest(60, m); this.add('waiting, ' + D.sh.ops.length + ' strokes', m);
    m = M(); const t0 = performance.now(); let n = 0; for (let k = 0; k < 40; k++) { D.pick(k % 8); D.br = (k * 5) % D.bs.length; for (const _ of this.stroke(short(k * 3 + 1, 33, 45), m, 4)) { n++; yield m; } for (let j = 0; j < 6; j++) { n++; yield m; } } const all = performance.now() - t0, big = m.gap.filter(v => v > 34).length;
    this.add('40 quick strokes', m); const av = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1); this.out.push(`  down ${av(m.dn)} worst ${Math.max(...m.dn).toFixed(0)}, up ${av(m.up)} worst ${Math.max(...m.up).toFixed(0)}, ${n} pictures in ${(all / 1000).toFixed(1)} s, ${big} of them late, saved ${Math.round(Box.pack(Box.get(D.id)).length / 1024)} KB`);
    let t = performance.now(); D.lay(); const a1 = performance.now() - t; yield* rest(20, M()); t = performance.now(); const pic = sheetPic(D.id, 250); pic.getContext('2d').getImageData(0, 0, 1, 1); this.out.push(`  open again ${a1.toFixed(0)}, small picture ${(performance.now() - t).toFixed(0)}`); free(pic); this.force = 0;
  },
  /* a menu full of full pictures: how long until all are there, then opening some of them and playing with one */
  *menu() {
    const M = () => ({ mv: [], fr: [], gap: [] }), G = Gallery, D = Draw; yield* this.crowd(); const ops = D.sh.ops.slice(), s = G.sect = sectOf(D.id), ids = SECT[s].ids.filter(i => modeOf(i) === modeOf(D.id)); D.changed = false; for (const id of ids) Box.s[id] = { o: ops.filter(o => o.r === undefined || o.r <= regions(PICS[id]).n), d: 1, q: null, t: 1, pt: 1.5 };
    Views.L = []; let m = M(), t = performance.now(); go(G); const px = () => { const L = G.lay(), see = SECT[s].ids.filter((q, i) => { const r = G.rect(i, L); return r.y < H && r.y + r.h > 0 && Box.has(q); }); return see.every(i => Object.keys(G.pics).some(k => k.startsWith(i + '|'))) ? see.length : 0; }; for (let i = 0; i < 9000 && !px(); i++) yield m; this.add(`menu, ${px()} full pictures in ${((performance.now() - t) / 1000).toFixed(1)} s`, m);
    for (const id of ids.slice(0, 3)) { m = M(); Chooser.open(id, G.rect(SECT[s].ids.indexOf(id))); for (let i = 0; i < 50; i++) yield m; this.add('one in the middle ' + id, m); m = M(); t = performance.now(); D.open(id); const a = performance.now() - t; for (let i = 0; i < 90; i++) yield m; this.add(`paper ${id} opens in ${a.toFixed(0)}, finer copy ${D.nx || D.sh.todo ? 'later' : 'ready'}`, m); m = M(); go(G); for (let i = 0; i < 60; i++) yield m; this.add('back in the menu', m); }
    m = M(); t = performance.now(); playIt(ids[0]); const a = performance.now() - t; for (let i = 0; i < 90; i++) yield m; this.add(`play starts in ${a.toFixed(0)}`, m);
  },
  start() { this.on = true; this.plan = (this.full ? this.menu() : this.many ? this.crowd() : this.steps()); this.frame = this.frame.bind(this); setTimeout(() => self.requestAnimationFrame(this.frame), 1500); },
  add(name, m) { const s = [...m.gap].sort((a, b) => a - b), av = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-'; this.out.push(`${name}: move ${av(m.mv)}, frame ${av(m.fr)}, gap ${av(m.gap)}, p95 ${(s[Math.floor(s.length * .95)] || 0).toFixed(0)}, worst ${(s[s.length - 1] || 0).toFixed(0)}`); this.show(); },
  show(end) { let e = document.getElementById('tempo'); if (!e) { e = document.createElement('pre'); e.id = 'tempo'; e.style.cssText = 'position:fixed;left:30%;top:0;margin:0;padding:6px;background:rgba(255,255,255,.85);color:#222;font:12px/1.35 monospace;pointer-events:none;z-index:9'; document.body.appendChild(e); } e.textContent = `${Math.round(W)}x${Math.round(H)} x${DPR}\n` + this.out.join('\n') + (end ? '\ndone' : ''); },
  /* a wavy line inside the picture, four points for each frame as a pencil gives them */
  *stroke(pts, m, more = 1) { let t9 = performance.now(); const p = { id: 77, x: pts[0][0], y: pts[0][1], x0: pts[0][0], y0: pts[0][1], t: T, type: 'touch', alone: true, far: 1 }; Draw.down(p); if (m.dn) m.dn.push(performance.now() - t9); for (let i = 1; i < pts.length; i += 4) { const g = []; pts.slice(i, i + 4).forEach((q, j) => { const o = pts[i + j - 1]; for (let n = 1; n <= more; n++) g.push({ x: o[0] + (q[0] - o[0]) * n / more, y: o[1] + (q[1] - o[1]) * n / more }); }); const l = g[g.length - 1], t = performance.now(); p.x = l.x; p.y = l.y; Draw.move(p, g); m.mv.push(performance.now() - t); yield m; } t9 = performance.now(); Draw.up(p); if (m.up) m.up.push(performance.now() - t9); yield m; },
  *steps() {
    const D = Draw, M = () => ({ mv: [], fr: [], gap: [] }), rest = function* (n, m) { for (let i = 0; i < n; i++) yield m; };
    let m = M(); yield* rest(60, m); this.add('rest', m);
    if (D.st()) { D.pick(1); yield* rest(5, M()); m = M(); for (const s of D.sh.st) for (const r of s.runs) { const P = r.p.map((q, j) => [D.ox + (q[0] + Math.sin(j * .3) * 5) * D.u, D.oy + q[1] * D.u]); if (P.length > 8) yield* this.stroke(P, m); } this.add('outline', m); m = M(); yield* rest(90, m); this.add('outline ready', m); if (D.stage < 2) D.colour(); yield* rest(30, M()); }
    const X = D.ox + 500 * D.u, Y = D.oy + 520 * D.u, wave = k => { const a = []; for (let i = 0; i < 160; i++) a.push([X - 150 + i * 2 + Math.sin(k) * 60, Y + Math.sin(i * .12 + k) * 60 + Math.cos(k * 2) * 90]); return a; };
    for (let b = 0; b < D.bs.length; b++) { D.pick(b % 8); D.br = b; m = M(); yield* this.stroke(wave(b), m); this.add('brush ' + b, m); yield* rest(12, M()); }
    m = M(); for (let k = 0; k < 24; k++) { D.pick(k % 8); D.br = k % D.bs.length; yield* this.stroke(wave(k * 1.7), M()); } for (let k = 0; k < 3; k++) { D.br = k; yield* this.stroke(wave(k * 2.3), m); } this.add('after 40 strokes', m);
    m = M(); yield* rest(60, m); this.add('rest, painted', m);
    if (D.undo) for (let k = 1; k <= 12; k++) { m = M(); const t = performance.now(); D.undo(); m.mv.push(performance.now() - t); yield m; yield m; if (k === 1 || k % 4 === 0) this.add('undo ' + k, m); }
  },
  frame(ms) { const m = this.m; if (m && this.last) m.gap.push(ms - this.last); this.last = ms; if (m) m.fr.push(this.cost); let r; try { r = this.plan.next(); } catch (e) { this.out.push(String(e.stack || e)); r = { done: true }; } this.m = r.value || null; if (r.done) { this.show(true); this.on = false; return; } self.requestAnimationFrame(this.frame); },
};

/* The address with #lag: the game as always, and after a minute of drawing a list on the screen of what was slow here. It changes nothing, keeps nothing and sends nothing: the list is only on the screen. */
const Lag = {
  on: false, now: null, last: 0, F: [], n: 0, played: 0, slow: [], big: [0, 0, 0], pts: [], at: 0,
  // Keep timings under stable keys so switching language also updates past frames.
  labels: {
    move:['рух','move'], lift:['кінець мазка','end stroke'], start:['початок мазка','start stroke'],
    undo:['назад','undo'], lay:['відкриття картинки','open picture'], palette:['кольори','colours'],
    guides:['контур','outline'], sheet:['аркуш','sheet'], flush:['збереження','save'],
    inside:['фарба','paint'], shoot:["пам'ять для «назад»",'undo snapshot'], play:['старі мазки','replay strokes'],
    menu:['меню або сцена','menu or scene'], part:['частина екрана','partial screen'], full:['весь екран','full screen']
  },
  start() {
    this.on = true; const wrap = (o, k) => { const f = o[k]; o[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { const d = performance.now() - t, q = Lag.w; q[k] = (q[k] || 0) + d; } }; };
    this.w = {}; for (const k of ['move','lift','start','undo','lay','palette','guides','sheet']) wrap(Draw, k);
    wrap(Box, 'flush'); for (const k of ['inside','shoot','play']) wrap(Sheet.prototype, k);
    const mv = Draw.move; Draw.move = function (p, a) { Lag.ev = (Lag.ev || 0) + 1; Lag.pt = (Lag.pt || 0) + (a ? a.length : 1); return mv.call(this, p, a); };
    const fr = frame; frame = ms => { const t = performance.now(); fr(ms); Lag.js = performance.now() - t; Lag.kind = scr !== Draw ? 'menu' : Draw.part ? 'part' : 'full'; Lag.did = 1; };
    const tick = ms => { Lag.see(ms); self.requestAnimationFrame(tick); }; self.requestAnimationFrame(tick); this.refresh();
  },
  refresh() {
    this.lang = tr('uk','en');
    this.show(this.played > 60000 ? this.text() : tr(
      "Записую, що гальмує. Малюй як завжди, список з'явиться за хвилину малювання.",
      'Keep drawing as usual. After a minute, you’ll see what’s slowing things down.'
    ));
  },
  see(ms) {
    const d = ms - this.last; this.last = ms; const w = this.w, act = scr === Draw && (Draw.act || T - Draw.touched < 2); this.w = {};
    if (d > 0 && d < 5000 && !document.hidden) {
      if (act) { this.played += d; this.n++; this.big[d > 100 ? 2 : d > 50 ? 1 : d > 25 ? 0 : 3]++; if (this.pt) this.pts.push(this.pt); }
      if (d > 25) { this.slow.push({ d, js: this.js || 0, k: this.kind, w, pt: this.pt || 0, ev: this.ev || 0, br: scr === Draw ? BRUSHES[Draw.br] : '', a: act, n: scr === Draw && Draw.sh ? Draw.sh.ops.length : 0, s: Math.round(this.played / 1000) }); if (this.slow.length > 400) { this.slow.sort((a, b) => b.d - a.d); this.slow.length = 200; } }
    }
    this.pt = this.ev = 0; this.js = 0; if (this.lang !== tr('uk','en') || this.played > 60000 && ms - this.at > 10000) { this.at = ms; this.refresh(); }
  },
  /* what draws here: the graphics card or the processor */
  card() {
    if (!this.gpu) {
      let v; try { const g = newCanvas(8, 8).getContext('webgl'), e = g && g.getExtension('WEBGL_debug_renderer_info'); v = g ? String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : null; } catch (e) { /* unknown */ }
      let t = 0; try { const a = newCanvas(1600, 1000), b = newCanvas(1600, 1000), x = a.getContext('2d'), y = b.getContext('2d'); y.fillStyle = 'rgba(200,80,90,.5)'; y.fillRect(0, 0, 1600, 1000); const t0 = performance.now(); for (let i = 0; i < 30; i++) x.drawImage(b, 0, 0); x.getImageData(0, 0, 1, 1); t = (performance.now() - t0) / 30; free(a, b); } catch (e) { /* no figure */ }
      this.gpu = {v, t};
    }
    const {v, t} = this.gpu;
    const name = v === undefined ? tr('невідомо','no details') : v === null ? tr('WebGL немає','no WebGL') : v.slice(0,70);
    const type = !v ? tr('не видно, чим','undetected') : /swiftshader|llvmpipe|software|softpipe|basic render/i.test(v)
      ? tr('ПРОЦЕСОР (без відеокарти)','CPU (no GPU)') : tr('відеокарта','GPU');
    return `${type}: ${name}; ${tr('аркуш на аркуш','sheet copy')} ${t.toFixed(1)} ${tr('мс','ms')}`;
  },
  text() {
    const ua = navigator.userAgent, m = /(Firefox|Edg|OPR|Chrome|Version)\/([\d.]+)/.exec(ua.replace(/Chrome(?=.*(Edg|OPR))/, 'x')) || [], p = this.pts.slice().sort((a, b) => a - b), top = this.slow.slice().sort((a, b) => b.d - a.d).slice(0, 12), sum = {}; for (const q of this.slow) if (q.a) for (const k in q.w) sum[k] = (sum[k] || 0) + q.w[k];
    const label = k => tr(...this.labels[k]);
    const times = (w, n, min = -1) => Object.entries(w).sort((a,b) => b[1]-a[1]).slice(0,n)
      .filter(v => v[1] > min).map(([k,t]) => label(k) + ' ' + t.toFixed(0)).join(', ');
    const mem = performance.memory ? `, ${tr("пам'ять",'memory')} ${Math.round(performance.memory.usedJSHeapSize / 1048576)} ${tr('МБ','MB')}` : '';
    const os = /Linux/.test(ua) ? 'Linux' : /Mac/.test(ua) ? 'Mac' : /Win/.test(ua) ? 'Windows' : tr('інше','other');
    return [
      tr('ЩО ГАЛЬМУЄ (зроби знімок екрана)','WHAT’S SLOW (take a screenshot)'),
      `${m[1] === 'Version' ? 'Safari' : m[1]} ${(m[2] || '').split('.')[0]}, ${os}, ${tr('вікно','window')} ${W}x${H}, ${tr('щільність','pixel ratio')} ${self.devicePixelRatio}, ${tr('у грі','in game')} ${DPR}${mem}`,
      `${tr('Малює','Renderer')} ${this.card()}`,
      tr(`Кадрів під час малювання ${this.n}: повільних ${this.big[0]} (25-50 мс), ${this.big[1]} (50-100), ${this.big[2]} (понад 100)`,
         `Frames while drawing ${this.n}: slow ${this.big[0]} (25-50 ms), ${this.big[1]} (50-100), ${this.big[2]} (over 100)`),
      tr(`Точок за кадр: звичайно ${p[p.length >> 1] || 0}, найбільше ${p[p.length - 1] || 0}`,
         `Points per frame: median ${p[p.length >> 1] || 0}, maximum ${p[p.length - 1] || 0}`),
      tr('Найповільніші кадри, мс (усього / код):','Slowest frames, ms (total / code):'),
      ...top.map(q => `${q.d.toFixed(0)} / ${q.js.toFixed(0)}  ${label(q.k || 'menu')}${q.a ? '' : tr(', без малювання',', idle')}, ${q.br}, ${tr('точок','points')} ${q.pt}, ${tr('мазків','strokes')} ${q.n}; ${times(q.w,3,.5) || tr('сам браузер','browser only')}`),
      tr('Разом у повільних кадрах: ','Totals for slow frames: ') + (times(sum,5) || tr('код майже нічого','minimal time in code'))
    ].join('\n');
  },
  show(v) { let e = document.getElementById('lag'); if (!e) { e = document.createElement('pre'); e.id = 'lag'; e.style.cssText = 'position:fixed;right:90px;top:0;margin:0;padding:6px 10px;max-width:70%;white-space:pre-wrap;background:rgba(255,255,255,.88);color:#222;font:12px/1.4 monospace;pointer-events:none;z-index:9;border-radius:0 0 10px 10px'; document.body.appendChild(e); } e.textContent = v; },
};
