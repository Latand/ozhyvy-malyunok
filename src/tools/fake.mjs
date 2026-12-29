// Runs the real game code without a browser: the same canvas engine (Skia), made-up fingers, a clock we turn by hand.
import { createCanvas, Path2D, GlobalFonts } from '@napi-rs/canvas';
import fs from 'fs'; import path from 'path'; import { code } from '../build.mjs';
GlobalFonts.registerFromPath(path.dirname(new URL(import.meta.url).pathname) + '/../shantell-700.woff2', 'Shantell');
GlobalFonts.registerFromPath(path.dirname(new URL(import.meta.url).pathname) + '/../shantell-latin-700.woff', 'ShantellLatin');
export function game({ w = 1024, h = 700, dpr = 1, store = {}, claude, hash = '', search = '', Image } = {}) {
  const H = {}, on = (n, f) => (H[n] = H[n] || []).push(f), mk = () => { const c = createCanvas(300, 150); return c; }; const main = createCanvas(300, 150); main.style = {}; main.addEventListener = (n, f) => on(n, f); main.getBoundingClientRect = () => ({ left: 0, top: 0 }); main.setPointerCapture = () => {};
  let now = 0, raf = null; const timers = []; let tid = 0;
  const self = { location:{hash,search}, Image, innerWidth: w, innerHeight: h, devicePixelRatio: dpr, addEventListener: on, requestAnimationFrame: f => { raf = f; }, performance: { now: () => now }, claude };
  const document = { createElement: mk, getElementById: () => main, addEventListener: on, hidden: false };
  const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const setT = (f, ms = 0) => { timers.push({ f, at: now + ms, id: ++tid }); return tid; }, clr = i => { const k = timers.findIndex(t => t.id === i); if (k >= 0) timers.splice(k, 1); };
  let err = []; const con = { log: console.log, error: (...a) => { err.push(a[0]); console.error(...a); } };
  const G = new Function('self', 'document', 'localStorage', 'Path2D', 'setTimeout', 'clearTimeout', 'console', code() + '\nreturn {start,tr,pictureName,englishPictures,get language(){return language},Draw,Gallery,Chooser,Catch,House,Horizon,RiverPlay,MagicPlay,VolleyPlay,MuseumPlay,SharkPlay,Garden,FriendBook,Flora,Box,PICS,Snd,Sheet,sprite,steps,regions,colourPage,go,playIt,herOnes,modeOf,sheetPic,areaParts,SECT,COLORS,colW,get scr(){return scr},get T(){return T},get W(){return W},get H(){return H}};')(self, document, localStorage, Path2D, setT, clr, con);
  G.start({}); const api = { G, store, err, main, self, document, H,
    step(ms) { const e = now + ms; while (now < e) { now += 16; for (const t of timers.splice(0).filter(t => t.at <= now ? (t.f(), false) : true)) timers.push(t); const f = raf; raf = null; f(now); } },
    fire(n, o) { for (const f of H[n] || []) f({ preventDefault() {}, cancelable: true, button: 0, pointerId: 1, pointerType: 'touch', ...o }); },
    down(x, y, id = 1) { api.fire('pointerdown', { clientX: x, clientY: y, pointerId: id }); }, move(x, y, id = 1) { api.fire('pointermove', { clientX: x, clientY: y, pointerId: id }); }, up(x, y, id = 1) { api.fire('pointerup', { clientX: x, clientY: y, pointerId: id }); },
    tap(x, y) { api.down(x, y); api.step(80); api.up(x, y); api.step(32); },
    drag(pts, ms = 16) { api.down(...pts[0]); for (const p of pts.slice(1)) { api.move(...p); api.step(ms); } api.up(...pts[pts.length - 1]); },
    resize(a, b) { self.innerWidth = a; self.innerHeight = b; api.fire('resize', {}); },
    shot(f) { fs.writeFileSync(f, main.toBuffer('image/png')); },
    /* the finger traces one part, a little wobbly */
    trace(i, wob = 8) { const D = G.Draw, s = D.sh.st[i]; for (const r of s.runs) { const p = r.p.filter((_, j) => j % 2 === 0 || j === r.p.length - 1).map((q, j) => [D.ox + (q[0] + Math.sin(j * .7) * wob) * D.u, D.oy + (q[1] + Math.cos(j * .5) * wob) * D.u]); api.drag(p, 8); } },
    btn(k) { const b = G.scr.btns[k]; api.tap(b.x, b.y); } };
  return api;
}
