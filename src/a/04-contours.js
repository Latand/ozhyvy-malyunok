/* A saved k:2 means a ready-made outline, k:3 uses traced ink (plus template details unless hand), k:4 is freehand.
   Keep one immutable map per transition, shared with undo, previews and play.
   Compute from points at a fixed scale, never from device pixels or a WebP. */
// Keep only the canvas edge on hand-detailed landscape paintings. Their
// foreground often consists entirely of open paths ending at the horizon.
function templateLayer(pic, mark, px, col, only) {
  if (mark.k === 4 || (mark.hand && !pic.fullSheet)) return null;
  const page = colourPage(pic), full = mark.k === 2;
  if (mark.hand) {
    const frame = p => p.role === 'frame' && (!only || only(p));
    if (!page.parts.some(frame)) return null;
    return lineSheet(page, px, col, null, false, frame, 1.5);
  }
  return lineSheet(page, px, col, full ? null : p => !p.s, false, only, full ? 1 : .8);
}
const drawnPages = new WeakMap();
function drawnPage(sheet, mark) {
  if (drawnPages.has(mark)) return drawnPages.get(mark);
  const base = colourPage(sheet.pic);
  const page = { id: base.id, parts: base.parts, modern: true, least: mark.v3 ? 25 : 40 };
  if (mark.k === 4) page.freehand = true;
  page.walls = c => {
    c.lineCap = c.lineJoin = 'round';
    let legacy;
    for (const o of sheet.ops) {
      // If an older picture was continued with a pencil, only its previously
      // uncovered fragments count as barriers. Never restore the whole stencil.
      if (o.m && o.p && mark.hand) {
        legacy ||= Object.assign(Object.create(sheet), {
          c, k: RN / 1000, mute: 1, dry: false, stencil: null, qu: null, only: null
        });
        legacy.details({ ...o, b:undefined, c:'#000000' }, 0, o.p.length);
        continue;
      }
      if (!o.p || !o.p.length || o.m || o.l) continue;
      const guide = o.guide && sheet.st[o.s] && traceGuide(sheet.st[o.s], o.guide, o.a, o.fit);
      const at = i => guide ? guide(o.p[i], o.p[i+1]) : [o.p[i], o.p[i+1]];
      let [x, y] = at(0);
      c.lineWidth = o.b === undefined ? o.w : o.w * .8;
      c.strokeStyle = o.e ? '#fff' : '#000';
      c.beginPath(); c.moveTo(x, y);
      if (o.p.length === 2) c.lineTo(x + .1, y);
      for (let i = 2; i < o.p.length; i += 2) {
        const [a, b] = at(i);
        c.quadraticCurveTo(x, y, (x+a)/2, (y+b)/2); x = a; y = b;
      }
      c.lineTo(x, y); c.stroke();
    }
    const details = templateLayer(sheet.pic, mark, RN, '#000000');
    if (!details) return;
    c.drawImage(details, 0, 0, 1000, 1000); free(details);
  };
  regions(page); delete page.walls;
  drawnPages.set(mark, page); return page;
}
