/* The brushes for colouring. A brush paints piece by piece along the finger; the same stroke always comes out the same.
   A brush gets: t the canvas in picture units, o the stroke {c colour, w width, p points}, i the number of the newest point.
   fill: how the rest of a nearly finished area is closed (null: the brush leaves gaps on purpose). */
const COLORS = ['#ff3b3b', '#ff8a1f', '#ffc400', '#3ec44b', '#2b9cff', '#8a4dff', '#ff5fb0', '#8a5a33'];
const SKIN = ['#fde3cf', '#f8cfae', '#eeb68c', '#d99a6c', '#bf7c4f', '#9a5c36', '#74402a', '#4b2a1e'];
const CO = c => typeof c === 'string' ? c : COLORS[c], seedOf = c => typeof c === 'string' ? parseInt(c.slice(1), 16) % 97 : c;       // a colour is the number of a ready one or '#rrggbb' of her own
const closest = c => { if (typeof c !== 'string') return c || 0; const q = rgb(c); let b = 0, m = 1e9; COLORS.forEach((v, i) => { const e = rgb(v).reduce((a, w, j) => a + (w - q[j]) ** 2, 0); if (e < m) { m = e; b = i; } }); return b; };
const BRUSHES = ['marker', 'water', 'chalk', 'fur', 'glitter', 'rainbow', 'stars', 'bubbles', 'neon', 'spray', 'flowers', 'knit', 'skin', 'scales'];
const RAIN = ['#ff4d4d', '#ff9a2e', '#ffd92e', '#4fd15c', '#35a7ff', '#9a5cff'];
const BWIDE = [1, 1.25, 1.05, 1.2, 1, 1.25, 1.2, 1.35, 1, 1.35, 1.25, 1.15, 1.1, 1.2];             // how wide a brush is beside the marker
const brnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const tiles = {};
/* a texture that repeats: chalk grain, glitter */
function tile(kind, c) {
  const key = kind + c; if (tiles[key]) return tiles[key]; if (Object.keys(tiles).length > 90) for (const k in tiles) delete tiles[k]; const n = 160, cv = newCanvas(n, n), x = cv.getContext('2d'), C = CO(c);
  if (kind === 'chalk') { x.fillStyle = mix(C, '#ffffff', .12); x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { const a = brnd(i + seedOf(c)) * n, b = brnd(i * 3.1 + 7) * n, r = .7 + brnd(i * 1.7) * 2.1; x.globalAlpha = .35 + brnd(i * 5) * .65; x.fillRect(a, b, r * 2.4, r); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = .5; x.fillStyle = mix(C, '#ffffff', .5); for (let i = 0; i < 260; i++) x.fillRect(brnd(i * 9) * n, brnd(i * 11 + 3) * n, 3, 1.5); }
  if (kind === 'glitter') { x.fillStyle = C; x.fillRect(0, 0, n, n); for (let i = 0; i < 720; i++) { const a = brnd(i * 1.3 + seedOf(c)) * n, b = brnd(i * 2.9 + 5) * n, r = 1 + brnd(i * 7) * 2.6, q = brnd(i * 13); x.fillStyle = q < .3 ? mix(C, '#ffffff', .75) : q < .55 ? mix(C, '#2a0f4a', .35) : q < .7 ? '#ffffff' : q < .8 ? '#ffe98a' : mix(C, '#ffffff', .35); x.save(); x.translate(a, b); x.rotate(q * 9); x.fillRect(-r, -r * .7, r * 2, r * 1.4); x.restore(); } }
  if (kind === 'skin') {                            // leather: soft pebbles with light on one side
    x.fillStyle = mix(C, '#2a0f1a', .2); x.fillRect(0, 0, n, n); const g = 13.33; for (let b = -1; b < 13; b++) for (let a = -1; a < 13; a++) { const m = ((a + 12) % 12) * 31 + ((b + 12) % 12) * 57 + seedOf(c), px = (a + .5 + (b % 2 ? .5 : 0) + (brnd(m) - .5) * .5) * g, py = (b + .5 + (brnd(m + 3) - .5) * .5) * g, rx = g * (.5 + brnd(m + 5) * .16), ry = g * (.44 + brnd(m + 7) * .14); x.save(); x.translate(px, py); x.rotate((brnd(m + 9) - .5) * 1.4); x.fillStyle = mix(C, '#2a0f1a', brnd(m + 11) * .07); x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); x.fillStyle = mix(C, '#ffffff', .24); x.beginPath(); x.ellipse(-rx * .22, -ry * .3, rx * .5, ry * .34, 0, 0, 7); x.fill(); x.restore(); }
  }
  return tiles[key] = cv;
}
const pats = {}, tileOf = (t, kind, c) => pats[kind + c] || (pats[kind + c] = t.createPattern(tile(kind, c), 'repeat'));       // made once: a stroke asks for it at every point
const wets = {};
function wet(c) {                                  // one wet spot of watercolour: light inside, darker at the rim
  if (wets[c]) return wets[c]; if (Object.keys(wets).length > 60) for (const k in wets) delete wets[k]; const n = 128, cv = newCanvas(n, n), x = cv.getContext('2d'), C = CO(c); x.translate(n / 2, n / 2);
  const path = k => { x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = n * .43 * k * (1 + .07 * Math.sin(a * 3 + seedOf(c)) + .05 * Math.sin(a * 7 + 2) + .03 * Math.sin(a * 13)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); };
  path(1); x.fillStyle = C; x.globalAlpha = .55; x.fill(); path(.98); x.globalAlpha = .9; x.lineWidth = 3; x.strokeStyle = mix(C, '#1c0f40', .22); x.stroke(); path(.62); x.globalAlpha = .35; x.fillStyle = mix(C, '#ffffff', .4); x.fill(); return wets[c] = cv;
}
function starPath(t, r, n = 5, q = .46) { t.beginPath(); for (let i = 0; i < n * 2; i++) { const k = i % 2 ? r * q : r, a = i * Math.PI / n - Math.PI / 2; t.lineTo(Math.cos(a) * k, Math.sin(a) * k); } t.closePath(); }
function heartPath(t, r) { const k = r / 52; t.beginPath(); t.moveTo(0, 48 * k); t.bezierCurveTo(-78 * k, 0, -58 * k, -52 * k, -28 * k, -50 * k); t.bezierCurveTo(-10 * k, -50 * k, 0, -36 * k, 0, -26 * k); t.bezierCurveTo(0, -36 * k, 10 * k, -50 * k, 28 * k, -50 * k); t.bezierCurveTo(58 * k, -52 * k, 78 * k, 0, 0, 48 * k); }

/* the same few mixtures are asked for hundreds of times in a stroke */
let tintN = 0, tints = new Map(); const tint = (C, b, k) => { const key = C + b + k; let v = tints.get(key); if (v === undefined) { if (++tintN > 3000) { tintN = 0; tints = new Map(); } tints.set(key, v = mix(C, b, k)); } return v; };
function brush(t, o, i, end) {
  const p = o.p, B = o.t || 0, w = o.w, C = CO(o.c), X = p[i * 2], Y = p[i * 2 + 1], at = j => [p[Math.max(0, j) * 2], p[Math.max(0, j) * 2 + 1]], [ax, ay] = at(i - 1), mid = j => { const a = at(j - 1), b = at(j); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const len = Math.hypot(X - ax, Y - ay), ang = i ? Math.atan2(Y - ay, X - ax) : 0, seed = p[0] * .37 + p[1] * .11;
  /* the newest `back` pieces of the smooth line */
  const path = (back = 1) => { t.beginPath(); if (!i) { t.moveTo(X, Y); t.lineTo(X + .1, Y); return; } const a = Math.max(1, i - back + 1), s = a > 1 ? mid(a - 1) : at(0); t.moveTo(s[0], s[1]); for (let j = a; j <= i; j++) { const q = at(j - 1), m = mid(j); t.quadraticCurveTo(q[0], q[1], m[0], m[1]); } if (end) t.lineTo(X, Y); };
  const line = (col, k, back) => { t.strokeStyle = col; t.lineWidth = w * k; path(back); t.stroke(); };
  /* stamps along the way, always the same distance apart */
  const walk = (gap, put) => { if (end) return; if (!i) { put(X, Y, 0, o._k++); o._n = gap; return; } let d = o._n || 0; while (d <= len) { put(ax + (X - ax) * d / len, ay + (Y - ay) * d / len, ang, o._k++); d += gap; } o._n = d - len; };
  const R = (n, k) => brnd(seed + n * 3.7 + k * 17.3), spot = (x, y, r, col, a = 1) => { t.globalAlpha = a; t.fillStyle = col; t.beginPath(); t.arc(x, y, r, 0, 7); t.fill(); t.globalAlpha = 1; };
  /* the plain ground of the newest piece or, in a saved stroke (o.all), of the whole stroke at once, and the pieces that lie on it */
  const ground = col => { const S = []; t.strokeStyle = col; t.lineWidth = w; t.beginPath(); for (let j = o.all ? 0 : i; j <= i; j++) { const a = at(j - 1), b = at(j); S.push([a[0], a[1], b[0], b[1]]); if (j === i || !j || !o.all) t.moveTo(a[0], a[1]); t.lineTo(b[0] + .1, b[1]); } t.stroke(); return S; };
  const off = (x, y, [ax, ay, X, Y]) => { const l = (X - ax) ** 2 + (Y - ay) ** 2 || 1, q = Math.max(0, Math.min(1, ((x - ax) * (X - ax) + (y - ay) * (Y - ay)) / l)); return Math.hypot(x - ax - (X - ax) * q, y - ay - (Y - ay) * q); };
  /* small figures that have their fixed places on the paper, so neighbouring strokes fit together; in a saved stroke each is drawn once, not again for every point near it */
  const scatter = (pitch, pale, size, put) => { if (end) return; const g = w * pitch, r = w * .5, M = new Map(); for (const s of ground(tint(C, '#ffffff', pale))) for (let b = Math.floor((Math.min(s[1], s[3]) - w) / g); b <= (Math.max(s[1], s[3]) + w) / g; b++) for (let a = Math.floor((Math.min(s[0], s[2]) - w) / g); a <= (Math.max(s[0], s[2]) + w) / g; a++) { const n = a * 57 + b * 131, k = a + ',' + b; if (M.has(k)) continue; const x = (a + .5 + (brnd(n) - .5) * .5) * g, y = (b + .5 + (brnd(n + 1) - .5) * .5) * g; if (off(x, y, s) <= r + g * size * .5) M.set(k, [x, y, n]); } for (const [x, y, n] of M.values()) { t.save(); t.translate(x, y); put(n, g * size * .72); t.restore(); } };
  if (B === 1) walk(w * .15, (x, y, a, n) => { const s = w * (.92 + R(n, 1) * .24); t.save(); t.translate(x + (R(n, 2) - .5) * w * .08, y + (R(n, 3) - .5) * w * .08); t.rotate(R(n, 4) * 6.3); t.globalAlpha = .2; t.drawImage(wet(o.c), -s * .58, -s * .58, s * 1.16, s * 1.16); t.restore(); });
  else if (B === 2) { line(tileOf(t, 'chalk', o.c), 1); if (len < w * .5) walk(w * .2, (x, y, a, n) => { for (let j = 0; j < 3; j++) { const q = (R(n, j) > .5 ? 1 : -1) * w * (.47 + R(n, j + 5) * .1); spot(x - Math.sin(a) * q, y + Math.cos(a) * q, 1 + R(n, j + 9) * 2, C, .6); } }); }
  else if (B === 3) walk(w * .1, (x, y, a, n) => {
    if (n % 3 === 0) spot(x, y, w * .36, tint(C, '#2a0f4a', .16));
    for (let j = 0; j < 6; j++) { const q = (R(n, j) - .5) * w * .8, h = w * (.28 + R(n, j + 7) * .26), d = a + Math.PI + (q / w) * -1.9 + (R(n, j + 14) - .5) * .7, k = R(n, j + 21), hx = x - Math.sin(a) * q, hy = y + Math.cos(a) * q; t.strokeStyle = k < .32 ? tint(C, '#ffffff', .42) : k < .62 ? tint(C, '#ffffff', .16) : k < .84 ? C : tint(C, '#2a0f4a', .3); t.lineWidth = w * (.05 + R(n, j + 28) * .045); t.beginPath(); t.moveTo(hx, hy); t.quadraticCurveTo(hx + Math.cos(d) * h * .6, hy + Math.sin(d) * h * .6, hx + Math.cos(d + .35) * h, hy + Math.sin(d + .35) * h); t.stroke(); }
  });
  else if (B === 4) line(tileOf(t, 'glitter', o.c), 1);
  else if (B === 5) {                              // a real rainbow: six ribbons side by side
    const n1 = [-Math.sin(ang), Math.cos(ang)], b0 = i > 1 ? at(i - 2) : null, a0 = b0 ? Math.atan2(ay - b0[1], ax - b0[0]) : ang, n0 = [-Math.sin(a0), Math.cos(a0)], s = i > 1 ? mid(i - 1) : at(0), m = end || !i ? [X, Y] : mid(i); if (!i) return;
    t.save(); t.lineCap = 'butt'; for (let j = 0; j < 6; j++) { const q = (j - 2.5) * w / 6, S = [s[0] + n0[0] * q, s[1] + n0[1] * q], E2 = [m[0] + n1[0] * q, m[1] + n1[1] * q], K = [ax + (n0[0] + n1[0]) / 2 * q, ay + (n0[1] + n1[1]) / 2 * q], u = [E2[0] - K[0], E2[1] - K[1]], l = Math.hypot(u[0], u[1]) || 1; t.strokeStyle = RAIN[j]; t.lineWidth = w / 6 + 1.6; t.beginPath(); t.moveTo(S[0], S[1]); t.quadraticCurveTo(K[0], K[1], E2[0], E2[1]); t.lineTo(E2[0] + u[0] / l * 1.4, E2[1] + u[1] / l * 1.4); t.stroke(); } t.restore();
  }
  else if (B === 6) scatter(.5, .68, .5, (n, s) => { const k = brnd(n + 2); s *= .62 + brnd(n + 3) * .5; t.rotate(brnd(n + 4) * 6); starPath(t, s); t.lineJoin = 'round'; t.fillStyle = t.strokeStyle = k < .25 ? '#ffffff' : k < .4 ? '#ffd93b' : C; t.lineWidth = s * .3; t.stroke(); t.fill(); });
  else if (B === 7) walk(w * .3, (x, y, a, n) => { spot(x, y, w * .42, C, .09); for (let j = 0; j < 3; j++) { const s = w * (.09 + R(n, j) * R(n, j + 3) * .26), bx = x + (R(n, j + 6) - .5) * w * .8, by = y + (R(n, j + 9) - .5) * w * .8, col = mix(C, '#ffffff', R(n, j + 12) * .35); spot(bx, by, s, col, .28); t.lineWidth = Math.max(2, s * .16); t.strokeStyle = col; t.beginPath(); t.arc(bx, by, s, 0, 7); t.stroke(); spot(bx - s * .34, by - s * .38, s * .22, '#ffffff', .95); } });
  else if (B === 12) {                             // leather with a seam on both sides
    line(tileOf(t, 'skin', o.c), 1); walk(w * .2, (x, y, a, n) => { if (n) o._q = (o._q || []).concat([[x - Math.cos(a) * w * .14, y - Math.sin(a) * w * .14, a]]).slice(-3); t.lineWidth = w * .05; for (const [sx, sy, g] of o._q || []) { const cs = Math.cos(g), sn = Math.sin(g), u = w * .055; for (const d of [1.5, 0]) { t.strokeStyle = d ? tint(C, '#2a0f1a', .5) : tint(C, '#fff3dc', .78); t.beginPath(); for (const k of [-1, 1]) { const v = k * w * .385 + d, X0 = sx - sn * v, Y0 = sy + cs * v; t.moveTo(X0 - cs * u, Y0 - sn * u); t.lineTo(X0 + cs * u, Y0 + sn * u); } t.stroke(); } } });
  }
  else if (B === 13) { if (!end) {                 // scales, always in the same places on the paper
    const g = w * .34, r = w * .5; t.strokeStyle = tint(C, '#1a0f3a', .34); t.lineWidth = w; t.beginPath(); t.moveTo(ax, ay); t.lineTo(X + .1, Y); t.stroke();
    for (let b = Math.floor((Math.min(ay, Y) - w) / (g * .62)); b <= (Math.max(ay, Y) + w) / (g * .62); b++) for (let a = Math.floor((Math.min(ax, X) - w) / g); a <= (Math.max(ax, X) + w) / g; a++) { const x = (a + (b & 1 ? .5 : 0)) * g, y = b * g * .62, q = Math.max(0, Math.min(1, ((x - ax) * (X - ax) + (y - ay) * (Y - ay)) / (len * len || 1))); if (Math.hypot(x - ax - (X - ax) * q, y - g * .3 - ay - (Y - ay) * q) > r - g * .3) continue; const k = brnd(a * 57 + b * 131); t.fillStyle = tint(C, '#1a0f3a', .34); t.beginPath(); t.arc(x, y - g * .08, g * .56, 0, Math.PI); t.fill(); t.fillStyle = k < .5 ? C : k < .8 ? tint(C, '#ffffff', .18) : tint(C, '#ffffff', .36); t.beginPath(); t.arc(x, y - g * .1, g * .49, 0, Math.PI); t.lineTo(x - g * .3, y - g * .6); t.lineTo(x + g * .3, y - g * .6); t.closePath(); t.fill(); t.strokeStyle = tint(C, '#ffffff', .6); t.lineWidth = g * .07; t.beginPath(); t.arc(x, y - g * .12, g * .34, 1.9, 2.9); t.stroke(); }
  } }
  else if (B === 8) { let m = 1, l = 0; while (m < i && l < w * 1.7) { const a = at(i - m), b = at(i - m - 1); l += Math.hypot(a[0] - b[0], a[1] - b[1]); m++; } line(C, 1); line(tint(C, '#ffffff', .4), .62, m); line('#ffffff', .24, m + 1); }
  else if (B === 9) walk(w * .12, (x, y, a, n) => { const D = [[], [], []]; for (let j = 0; j < 11; j++) { const r = Math.pow(R(n, j), .75) * w * .56, q = R(n, j + 20) * 6.3, k = R(n, j + 40); D[k < .3 ? 0 : k < .8 ? 1 : 2].push(x + Math.cos(q) * r, y + Math.sin(q) * r, 1.2 + k * k * w * .055); } t.globalAlpha = .9; D.forEach((d, j) => { if (!d.length) return; t.fillStyle = j === 1 ? C : j ? tint(C, '#2a0f4a', .25) : tint(C, '#ffffff', .4); t.beginPath(); for (let v = 0; v < d.length; v += 3) { t.moveTo(d[v] + d[v + 2], d[v + 1]); t.arc(d[v], d[v + 1], d[v + 2], 0, 7); } t.fill(); }); t.globalAlpha = 1; });
  else if (B === 10) scatter(.52, .76, .62, (n, s) => { t.rotate((brnd(n + 4) - .5) * 1.2); if (brnd(n + 2) < .55) { t.fillStyle = C; for (let j = 0; j < 5; j++) { const g = j * Math.PI * .4; t.beginPath(); t.arc(Math.cos(g) * s * .55, Math.sin(g) * s * .55, s * .42, 0, 7); t.fill(); } t.fillStyle = o.c === 2 ? '#ff8a1f' : '#ffd93b'; t.beginPath(); t.arc(0, 0, s * .34, 0, 7); t.fill(); } else { heartPath(t, s * .8); t.fillStyle = tint(C, '#ffffff', .25); t.fill(); } });
  else if (B === 11) walk(w * .24, (x, y, a, n) => {   // knitting: two columns of stitches
    spot(x, y, w * .46, tint(C, '#2a0f4a', .34)); if (n) { const q = [x - Math.cos(a) * w * .2, y - Math.sin(a) * w * .2, a]; o._q = (o._q || []).concat([q]).slice(-3); }
    for (const [sx, sy, g] of o._q || []) for (const v of [-1, 1]) { const f = g - v * .62; t.fillStyle = v < 0 ? tint(C, '#ffffff', .22) : C; t.beginPath(); for (const k of [-1, 1]) { const d = k * w * .23 + v * w * .1, ex = sx - Math.sin(g) * d, ey = sy + Math.cos(g) * d; t.moveTo(ex + Math.cos(f) * w * .19, ey + Math.sin(f) * w * .19); t.ellipse(ex, ey, w * .19, w * .085, f, 0, 7); } t.fill(); }
  });
  else line(o.e ? '#000' : o.pat ? patternPaint(t,o.pat,o.c) : C, 1);
}
const ONCE = new Set([6, 10]);                 // brushes that can paint a saved stroke in one go
/* only a touch, no stroke */
function brushTap(t, o) {
  const [x, y] = o.p, w = o.w, C = CO(o.c), B = o.t || 0; t.lineCap = 'round';
  if (B === 5) RAIN.forEach((c, j) => { t.fillStyle = c; t.beginPath(); t.arc(x, y, w * .56 * (1 - j / 6.4), 0, 7); t.fill(); });
  else if (B === 1 || B === 9 || B === 3 || B === 7) for (let i = 1; i < (B === 1 ? 7 : 5); i++) { const a = i * 1.7; brush(t, { ...o, p: [Math.round(x + Math.cos(a) * w * .1), Math.round(y + Math.sin(a) * w * .1)], _k: i * 5, _n: 0 }, 0); }
  else if (B === 11) for (const k of [-1, 0, 1]) for (const v of [-1, 1]) { t.save(); t.translate(x + k * w * .24, y); t.translate(0, v * w * .13); t.rotate(v * -.62); t.fillStyle = v < 0 ? mix(C, '#ffffff', .22) : C; t.beginPath(); t.ellipse(0, 0, w * .19, w * .09, 0, 0, 7); t.fill(); t.restore(); }
}
// A tap fills the shape and keeps the character of the selected brush.
// Use the region bounds so the same print survives a change of screen.
function stampDetail(t, [x,y,X,Y], b, c) {
  if (b === 2 || b === 4 || b === 12) return; // already textured
  if (b === 5) {
    const ramp = t.createLinearGradient(x+8,y+8,X-8,Y-8);
    RAIN.forEach((colour,i) => ramp.addColorStop(i/(RAIN.length-1),colour));
    t.fillStyle = ramp; t.fillRect(x,y,X-x,Y-y);
    return;
  }
  const w = Math.max(6, .84*(Math.min(X-x,Y-y)-16));
  const o = {c,t:b,w,p:[(x+X)/2,(y+Y)/2],_k:0,_n:0};
  t.save(); brush(t,o,0); brushTap(t,o); t.restore();
}
/* the colour with which an almost finished area is closed */
const brushFill = (t, b, c) => { const C = CO(c); return b === 2 ? tileOf(t, 'chalk', c) : b === 4 ? tileOf(t, 'glitter', c) : b === 12 ? tileOf(t, 'skin', c) : b === 13 ? mix(C, '#1a0f3a', .2) : b === 1 ? mix(C, '#ffffff', .38) : b === 3 ? mix(C, '#2a0f4a', .1) : b === 6 ? mix(C, '#ffffff', .68) : b === 10 ? mix(C, '#ffffff', .76) : b === 11 ? mix(C, '#2a0f4a', .2) : b === 7 ? mix(C, '#ffffff', .8) : b === 9 ? mix(C, '#ffffff', .72) : b === 5 ? '#fff1c4' : C; };

/* Paint that lives: glitter twinkles, bubbles rise, neon breathes. fx: a grid that remembers which brush lies where */
const LIVE = new Set([4, 5, 6, 7, 8, 10]), FXN = 420, FXP = Array.from({ length: FXN }, (_, i) => [((i * .61803) % 1) * 1000, (i + .5) / FXN * 1000, brnd(i * 3.3), brnd(i * 7.7)]);
const liveOf = (fx, sh) => { if (!fx) return []; const bg = sh ? regions(sh.pg).bg : -1; const out = []; FXP.forEach(([x, y, a, b]) => { const v = fx[Math.floor(y / 4) * 250 + Math.floor(x / 4)]; if (v && LIVE.has((v - 1) >> 3) && (!sh || sh.lab[Math.floor(y / 4) * 250 + Math.floor(x / 4)] !== bg)) out.push([x, y, a, b, (v - 1) >> 3, (v - 1) & 7]); }); return out; };
const drawLive = (c, L, at) => liveAt(c, L, at === undefined ? T : at);
function liveAt(c, L, T) {
  if (!L.length) return; c.save();
  for (const [x, y, a, b, k, col] of L) {
    const q = (T * (.45 + a * .5) + b * 7) % 1, up = Math.sin(q * Math.PI);
    if (k === 4) { if ((T * .5 + b * 5) % 3 > 1.6) continue; const s = (7 + a * 13) * up; c.fillStyle = a > .3 ? '#ffffff' : '#fff3a8'; c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); }
    else if (k === 5) { if (b > .5) continue; c.globalAlpha = up * .75; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 3 + a * 7, 0, 7); c.fill(); }
    else if (k === 6) { if (b > .4) continue; c.save(); c.translate(x, y); c.rotate(T * (a - .5) * 3); c.globalAlpha = up; starPath(c, 6 + a * 11); c.fillStyle = a > .5 ? '#ffffff' : '#ffd93b'; c.fill(); c.restore(); }
    else if (k === 7) { if (b > .7) continue; const s = 5 + a * 11, yy = y - q * 46, xx = x + Math.sin(T * 2 + b * 9) * 6; c.globalAlpha = up * .9; c.lineWidth = 2.5; c.strokeStyle = mix(COLORS[col], '#ffffff', .2); c.beginPath(); c.arc(xx, yy, s, 0, 7); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(xx - s * .35, yy - s * .35, s * .25, 0, 7); c.fill(); }
    else if (k === 8) { c.globalAlpha = (.5 + .5 * Math.sin(T * 3 + y * .012)) * .16; c.fillStyle = mix(COLORS[col], '#ffffff', .7); c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); }
    else if (k === 10) { if (b > .22) continue; c.save(); c.translate(x, y - q * 30); c.globalAlpha = up; heartPath(c, 8 + a * 9); c.fillStyle = mix(COLORS[col], '#ffffff', .1); c.fill(); c.restore(); }
    c.globalAlpha = 1;
  }
  c.restore();
}
/* a little scribble that shows what a brush does */
const icons = {};
function brushIcon(b, c, px) {
  const key = b + '|' + c + '|' + px; if (icons[key]) return icons[key]; if (Object.keys(icons).length > 400) for (const k in icons) delete icons[k]; const cv = newCanvas(px, px), x = cv.getContext('2d'); x.scale(px / 200, px / 200); x.lineCap = x.lineJoin = 'round';
  const o = { c, t: b, w: b === 5 ? 78 : 66, p: [], _k: 0, _n: 0 }, n = 22; for (let i = 0; i <= n; i++) { const q = i / n; o.p.push(38 + q * 124, 100 + Math.sin(q * 6.6 - .4) * 34 * (1 - q * .25)); brush(x, o, i); } brush(x, o, n, true);
  return icons[key] = cv;
}
