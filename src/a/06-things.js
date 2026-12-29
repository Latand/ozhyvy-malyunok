/* Small pictures: treats, buttons, the helping hand. Drawn with the same kit, on the same 1000 x 1000 sheet. */
const THING = {}; { const w = 44, t = (id, ...parts) => { THING[id] = { id, parts: parts.map((p, i) => ({ w, ...p, i, d: Array.isArray(p.d) ? p.d : [p.d] })) }; };
  t('fish', { d: G([250, 500], [70, 320], [70, 680]), f: '#5ec8ff' }, { d: S([210, 500], [430, 270], [720, 290], [920, 500], [720, 710], [430, 730]), f: '#7fdcff' }, { d: E(740, 450, 40), f: '#2d2440', no: 1 }, { d: L([520, 380], [570, 500], [520, 620]), ln: '#2f7fb5', w: 36 });
  t('carrot', { d: [S([470, 300], [330, 130], [420, 60], [530, 260]), S([530, 300], [560, 60], [680, 90], [580, 300])], f: '#56c94c' }, { d: S([300, 330], [500, 250], [700, 330], [620, 640], [500, 940], [380, 640]), f: '#ff9131' }, { d: [L([360, 470], [470, 480]), L([630, 600], [540, 610])], ln: '#c95f12', w: 34 });
  t('bone', { d: S([300, 420], [150, 330], [200, 190], [330, 210], [400, 320], [680, 600], [810, 660], [830, 800], [690, 850], [600, 710], [320, 440]), f: '#fff4dc', ln: '#c79b62' });
  t('berry', { d: S([500, 250], [780, 300], [830, 560], [500, 920], [170, 560], [220, 300]), f: '#ff4f6d' }, { d: S([500, 290], [300, 330], [330, 190], [500, 220], [670, 190], [700, 330]), f: '#4fbf4b', w: 34 }, { d: [E(380, 520, 22, 32), E(600, 500, 22, 32), E(490, 680, 22, 32)], f: '#ffe08a', no: 1 });
  t('apple', { d: S([500, 320], [720, 240], [880, 440], [780, 780], [600, 890], [500, 850], [400, 890], [220, 780], [120, 440], [280, 240]), f: '#ff5a4d' }, { d: L([500, 320], [530, 130]), ln: '#7a4a25', w: 50 }, { d: S([540, 220], [680, 90], [810, 130], [680, 250]), f: '#5fc75a', w: 30 });
  t('honey', { d: S([230, 330], [770, 330], [860, 560], [750, 870], [250, 870], [140, 560]), f: '#ffb52e' }, { d: R(200, 200, 600, 150, 60), f: '#fff1c4' }, { d: S([300, 350], [700, 350], [660, 470], [600, 450], [540, 600], [470, 470], [380, 500]), f: '#fff1c4', no: 1 });
  t('leaf', { d: S([140, 860, 1], [160, 420], [480, 140], [880, 120, 1], [860, 520], [580, 840]), f: '#6fd15b' }, { d: L([140, 860], [480, 520], [700, 310]), ln: '#2f8a3f', w: 36 });
  t('flower', { d: [0, 1, 2, 3, 4].map(i => E(500 + Math.sin(i * 1.2566) * 240, 500 - Math.cos(i * 1.2566) * 240, 175)), f: '#ff8cc6' }, { d: E(500, 500, 150), f: '#ffd84a' });
  t('cookie', { d: E(500, 500, 390), f: '#e8ab62' }, { d: [E(380, 370, 55), E(620, 340, 50), E(660, 590, 60), E(430, 650, 55), E(270, 540, 40)], f: '#7a4326', no: 1 });
  t('candy', { d: [G([320, 500], [90, 330], [90, 670]), G([680, 500], [910, 330], [910, 670])], f: '#ff9ad0' }, { d: E(500, 500, 250), f: '#ff5fa8' }, { d: [L([420, 300], [370, 500], [430, 700]), L([570, 300], [620, 500], [570, 700])], ln: '#ffffff', w: 44 });
  t('star', { d: S([500, 90], [610, 350], [890, 370], [680, 560], [750, 850], [500, 700], [250, 850], [320, 560], [110, 370], [390, 350]), f: '#ffd93b' });
  t('cheese', { d: G([100, 560], [780, 240], [900, 560]), f: '#ffe37a' }, { d: G([100, 560], [900, 560], [900, 800], [100, 800]), f: '#ffd042' }, { d: [E(330, 680, 60, 50), E(650, 690, 80, 60), E(700, 440, 50, 40)], f: '#e8a823', no: 1 });
  t('banana', { d: S([190, 180, 1], [300, 170, 1], [420, 480], [860, 640, 1], [850, 740, 1], [480, 830], [210, 560]), f: '#ffe04a' });
  t('mushroom', { d: S([400, 520], [600, 520], [660, 860], [500, 910], [340, 860]), f: '#fff1d6' }, { d: S([90, 560, 1], [180, 250], [500, 110], [820, 250], [910, 560, 1], [500, 620]), f: '#ff5a5a' }, { d: [E(330, 370, 70, 60), E(610, 300, 80, 65), E(720, 480, 50, 40)], f: '#fff', no: 1 });
  t('drop', { d: S([500, 80, 1], [780, 520], [720, 830], [500, 920], [280, 830], [220, 520]), f: '#5cc4ff' }, { d: E(400, 660, 45, 90, 15), f: '#d8f2ff', no: 1 });
  t('sheet', { d: G([230, 90], [610, 90], [790, 280], [790, 910], [230, 910]), f: '#ffffff', w: 46, ln: '#6a4fd0' }, { d: G([610, 90], [610, 280], [790, 280]), f: '#cfc3ff', w: 40, ln: '#6a4fd0' }, { d: [L([510, 460], [510, 740]), L([370, 600], [650, 600])], ln: '#3ec44b', w: 70 });
  t('undo', { d: A(520, 560, 300, 270, 215, 440), ln: '#6a4fd0', w: 110 }, { d: G([120, 250], [430, 330], [190, 560]), f: '#6a4fd0', ln: '#6a4fd0', w: 40 });
  t('redo', { d: { p: A(480, 560, 300, 270, 100, 325).p, z: false }, ln: '#6a4fd0', w: 110 }, { d: G([880, 250], [570, 330], [810, 560]), f: '#6a4fd0', ln: '#6a4fd0', w: 40 });
  t('zoom', { d: L([635, 633], [855, 860]), ln: '#6441bf', w: 147 }, { d: E(414, 407, 315), f: '#c9f2ff', ln: '#6441bf', w: 84 }, { d: [L([414, 250], [414, 564]), L([257, 407], [571, 407])], ln: '#6441bf', w: 83 });
  t('less', { d: L([635, 633], [855, 860]), ln: '#6441bf', w: 147 }, { d: E(414, 407, 315), f: '#c9f2ff', ln: '#6441bf', w: 84 }, { d: L([257, 407], [571, 407]), ln: '#6441bf', w: 83 });
  t('skip', { d: [G([110, 213], [485, 500], [110, 787]), G([489, 213], [864, 500], [489, 787])], f: '#a28aff', ln: '#542ba9', w: 56 });
  t('bucket', { d: G([72, 510], [470, 110], [839, 479], [436, 881]), f: '#8ccdff', ln: '#433287', w: 58 },
    { d: L([445, 861], [841, 473], [894, 506]), ln: '#433287', w: 76 },
    { d: L([319, 480], [192, 166], [236, 68], [406, 181]), ln: '#433287', w: 60 },
    { d: E(319, 480, 49), f: '#433287', ln: '#433287', w: 12 },
    { d: L([250, 606], [406, 755]), ln: '#d8faff', w: 58 });
  t('joy', { d: R(170, 620, 660, 270, 110), f: '#4b7bff', w: 40 }, { d: R(440, 330, 120, 380, 50), f: '#dfe6f5', w: 40, ln: DARKLINE }, { d: E(500, 270, 190), f: '#ff4b4b', w: 40 }, { d: E(435, 205, 50, 40), f: '#ffd0d0', no: 1 }, { d: E(700, 765, 58), f: '#ffd93b', w: 30 }, { d: E(290, 765, 40), f: '#7ff0a0', w: 30 });
  { const r = c => TF(c, 0, 0, 1, 40); t('pen', { d: r(R(400, 80, 200, 170, 60)), f: '#ff8cb8', w: 40 }, { d: r(G([400, 230], [600, 230], [600, 690], [400, 690])), f: '#ffc93b', w: 40 }, { d: r(G([400, 230], [600, 230], [600, 310], [400, 310])), f: '#cfd8e8', w: 36 }, { d: r(G([400, 690], [600, 690], [500, 940])), f: '#ffe6c2', w: 40, ln: '#b5822e' }, { d: r(G([465, 850], [535, 850], [500, 940])), f: '#2b9cff', w: 30 }); }
  t('brush', { d: S([560, 440], [640, 520], [900, 190], [890, 110], [810, 100]), f: '#ffb43b', w: 40, ln: '#a8641d' }, { d: S([470, 480], [530, 420], [650, 540], [590, 600]), f: '#dfe6f5', w: 38, ln: '#5b5480' }, { d: S([470, 480], [590, 600], [540, 760], [400, 840], [130, 850, 1], [240, 700], [300, 560]), f: '#ff5fb0', w: 40, ln: '#a3246a' }, { d: L([420, 600], [360, 700], [280, 780]), ln: '#ffd0ea', w: 40 });
  t('lessons', {d:L([115,620],[240,380],[500,225],[730,350],[865,620]),ln:'#7252d1',w:85},
    {d:E(130,646,106),f:'#ff6fb5',ln:'#b43473'}, {d:E(480,224,110),f:'#ffcf36',ln:'#c88620'},
    {d:E(870,651,104),f:'#42d1c6',ln:'#259c9a'});
  t('peek', {d:S([45,510],[242,292],[480,215],[736,286],[959,510],[746,713],[490,790],[235,711]),f:'#fff',ln:'#7046cc',w:64},
    {d:E(500,505,208),f:'#a87cff',ln:'#6443bd'}, {d:E(500,520,107),f:'#372475',no:1}, {d:E(445,433,53),f:'#fff',no:1});
  t('hand', { d: S([430, 60], [510, 90], [530, 180], [540, 430], [640, 420], [740, 450], [830, 520], [850, 680], [790, 860], [640, 950], [470, 930], [350, 820], [200, 620], [210, 540], [290, 530], [370, 610], [350, 180], [360, 90]), f: '#ffe0c2', w: 40, ln: '#8a4b34' });
}
const thingCache = {};
function thing(ctx, id, x, y, s, rot = 0, alpha = 1) {              // s = size in points, drawn round its middle
  const px = Math.ceil(s * DPR / 16) * 16, key = id + px; let cv = thingCache[key];
  if (!cv) { cv = thingCache[key] = newCanvas(px, px); const c = cv.getContext('2d'); c.scale(px / 1000, px / 1000); drawPic(c, THING[id], 'ready'); }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(cv, -s / 2, -s / 2, s, s); ctx.restore();
}
const FONT = '"Shantell","ShantellLatin","Comic Sans MS",system-ui,sans-serif';
function word(ctx, s, x, y, size, col = '#fff', al = 'center', max) { ctx.font = `700 ${size}px ${FONT}`; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillStyle = col; if (max) { const w = ctx.measureText(s).width; if (w > max) ctx.font = `700 ${size * max / w}px ${FONT}`; } ctx.fillText(s, x, y); }
function rbox(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const disc = (ctx, x, y, r, f) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if (f) { ctx.fillStyle = f; ctx.fill(); } };
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3), back = t => { t = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* round white button with a picture on it */
function roundBtn(ctx, x, y, s, id, press, ring) {
  const k = press ? .92 : 1; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); disc(ctx, 0, s * .045, s / 2, 'rgba(40,20,60,.28)'); disc(ctx, 0, 0, s / 2, '#fff'); if (ring) { ctx.lineWidth = s * .06; ctx.strokeStyle = ring; ctx.beginPath(); ctx.arc(0, 0, s / 2 - s * .03, 0, 7); ctx.stroke(); }
  if (id === 'x') { ctx.strokeStyle = '#6a4fd0'; ctx.lineWidth = s * .13; ctx.lineCap = 'round'; const q = s * .17; ctx.beginPath(); ctx.moveTo(-q, -q); ctx.lineTo(q, q); ctx.moveTo(q, -q); ctx.lineTo(-q, q); ctx.stroke(); } else thing(ctx, id, 0, 0, s * .68);
  ctx.restore();
}

/* sparks and confetti */
const Fx = { a: [],
  burst(x, y, n = 14, col, sp = 220) { for (let i = 0; i < n; i++) { const t = Math.random() * 6.28, v = sp * (.4 + Math.random() * .8); Fx.a.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - sp * .4, c: col ? (Array.isArray(col) ? col[i % col.length] : col) : COLORS[i % 8], r: 4 + Math.random() * 5, l: 1, g: 420, q: Math.random() * 6 }); } if (Fx.a.length > 260) Fx.a.splice(0, Fx.a.length - 260); },
  rain(w, n = 60) { for (let i = 0; i < n; i++) Fx.a.push({ x: Math.random() * w, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 60, vy: 120 + Math.random() * 120, c: COLORS[i % 7], r: 5 + Math.random() * 5, l: 2.6, g: 60, q: Math.random() * 6 }); },
  draw(ctx, dt) { Fx.a = Fx.a.filter(p => (p.l -= dt) > 0); for (const p of Fx.a) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.q += dt * 6; ctx.save(); ctx.globalAlpha = Math.min(1, p.l * 2); ctx.translate(p.x, p.y); ctx.rotate(p.q); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2 * Math.abs(Math.cos(p.q)), p.r, p.r * Math.abs(Math.cos(p.q)) + 1); ctx.restore(); } },
};
