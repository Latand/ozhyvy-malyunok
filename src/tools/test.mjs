// node tools/test.mjs [w h dpr] : traces every picture part by part and checks the rules of the game
import { game } from './fake.mjs';
const [w = 390, h = 660, dpr = 1] = process.argv.slice(2).map(Number); const g = game({ w, h, dpr }), G = g.G, D = G.Draw, bad = []; g.step(100);
const ok = (c, m) => { if (!c) bad.push(m); };
const [part, of] = (process.env.PART || '0/1').split('/').map(Number); let nr = 0;   // PART=1/3: the second third of the pictures
for (const id in G.PICS) {
  if (nr++ % of !== part) continue;
  if (G.modeOf(id) === 'paint') continue; D.open(id); g.step(300); g.tap(D.slots[0].x, D.slots[0].y); const n = D.sh.st.length;
  for (let i = 0; i < n; i++) {
    const was = D.sh.st.map(s => s.done); g.trace(i, w < 600 ? 14 : 9); g.step(520); g.step(400); const st = D.sh ? D.sh.st : [];
    if (!D.fin) { if (!st[i].done) { g.trace(i, 4); g.step(900); ok(st[i].done || D.fin, `${id}: part ${st[i].s} not ready after two passes, ${(D.sh.share(st[i]) * 100).toFixed(0)}%`); if (st[i].done) ok(false, `${id}: part ${st[i].s} needed a second pass`); }
      st.forEach((s, j) => ok(j <= i || !s.done || was[j], `${id}: part ${s.s} got ready by itself while drawing ${st[i].s}`)); }
    else { ok(i === n - 1, `${id}: finished after part ${i + 1} of ${n}`); break; }
  }
  ok(D.fin, id + ': never finished'); ok(G.Box.get(id).d === 1, id + ': not saved as finished');
}
// saved and loaded again
G.go(G.Gallery); g.step(300); const g2 = game({ w: 1024, h: 700, store: g.store }); g2.step(2500); ok(Object.keys(g2.G.Box.s).length >= Math.floor(29 / of), 'not everything loaded'); ok(Object.values(g2.G.Box.s).every(r => r.d), 'loaded as unfinished');
ok(!g.err.length && !g2.err.length, 'errors in the console'); console.log(`${w}x${h}:`, bad.length ? bad.join('\n  ') : 'all good', '| saved', Math.round(Object.values(g.store).join('').length / 1024) + ' KB');
