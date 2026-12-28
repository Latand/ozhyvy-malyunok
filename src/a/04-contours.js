/* A saved k:2 means a ready-made outline, k:3 adds details to traced ink, k:4 uses ink alone.
   Keep one immutable map per transition, shared with undo, previews and play.
   Compute from points at a fixed scale, never from device pixels or a WebP. */
const drawnPages = new WeakMap();
function drawnPage(sheet, mark) {
  if (drawnPages.has(mark)) return drawnPages.get(mark);
  const base = colourPage(sheet.pic);
  const page = { id: base.id, parts: base.parts, modern: true, least: mark.v3 ? 25 : 40 };
  if (mark.k === 4) page.freehand = true;
  page.walls = c => {
    c.lineCap = c.lineJoin = 'round';
    for (const o of sheet.ops) {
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
    if (mark.k === 4) return;
    // Use the same visible fine lines underneath the strokes on the page.
    const details = lineSheet(base, RN, '#000000', p => !p.s, false, null, .8);
    c.drawImage(details, 0, 0, 1000, 1000); free(details);
  };
  regions(page); delete page.walls;
  drawnPages.set(mark, page); return page;
}
