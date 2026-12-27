/* Pattern numbers are part of saved drawings. One tile spans 96 picture units,
   so the same repeat works for the bucket and strokes at any zoom. */
const PATTERNS = ['dots', 'stripes', 'hearts', 'stars', 'flowers', 'waves', 'checks', 'diamonds'];
const patternTiles = new Map();
function patternTile(id, c) {
  const base = CO(c), key = id + ':' + base;
  if (patternTiles.has(key)) return patternTiles.get(key);
  const cv = newCanvas(96, 96), t = cv.getContext('2d');
  const [r,g,b] = rgb(base), bright = .24*r*r + .65*g*g + .11*b*b > 181*181;
  const ink = bright ? mix(base, r > b ? '#77153f' : '#30206a', .82) : mix(base, '#ffffff', .96);
  const soft = mix(base, ink, .48);
  t.fillStyle = base; t.fillRect(0, 0, 96, 96);
  t.lineJoin = 'round';
  // Repeat motifs crossing an edge on the opposite edge too.
  function rows(draw) {
    for (let y = -24; y < 96; y += 48) for (let x = y === 24 ? 24 : 0; x <= 96; x += 48) {
      t.save(); t.translate(x, y); t.fillStyle = ink; draw(); t.restore();
    }
  }
  function star(points, radius, inner) {
    t.beginPath();
    for (let i = 0; i < 2*points; i++) {
      const a = i*Math.PI/points, s = i%2 ? inner : radius;
      t.lineTo(Math.sin(a)*s, -Math.cos(a)*s);
    }
    t.closePath(); t.fill();
  }
  switch (PATTERNS[id-1]) {
    case 'dots':
      for (let y = 12; y < 96; y += 24) for (let x = 12; x < 96; x += 24) {
        const big = (x+y)%48 === 24;
        disc(t, x, y, big ? 10 : 5.5, big ? ink : soft);
      }
      break;
    case 'stripes':
      for (let i = 0; i <= 192; i += 48) {
        t.strokeStyle = ink; t.lineWidth = 14;
        t.beginPath(); t.moveTo(-10,i+10); t.lineTo(i+10,-10); t.stroke();
        t.strokeStyle = soft; t.lineWidth = 5;
        t.beginPath(); t.moveTo(-10,i+34); t.lineTo(i+34,-10); t.stroke();
      }
      break;
    case 'hearts':
      rows(() => {
        t.beginPath(); t.moveTo(0,15);
        t.bezierCurveTo(-32,-5,-10,-23,0,-9);
        t.bezierCurveTo(10,-23,32,-5,0,15); t.fill();
        disc(t, -8,-6, 3,soft);
        disc(t, 0,24, 4.5,soft);
      });
      break;
    case 'stars':
      rows(() => {
        star(5,18,8.8);
        t.strokeStyle = ink; t.lineWidth = 2.8; t.stroke();
        t.translate(0,24); t.fillStyle = bright ? '#ef598d' : '#ffdc52'; star(4,8,3);
      });
      break;
    case 'flowers':
      rows(() => {
        for (let i = 0; i < 6; i++) {
          t.rotate(Math.PI/3); disc(t,0,-10.6,7,ink);
        }
        disc(t,0,0,6.8,base); disc(t,0,0,5,bright ? '#ffffff' : '#ffdb39');
      });
      break;
    case 'waves':
      for (let i = 0; i <= 96; i += 16) {
        t.strokeStyle = i%32 ? soft : ink; t.lineWidth = i%32 ? 5 : 9;
        t.beginPath(); t.moveTo(-48,i);
        for (let x = -48; x < 144; x += 48) {
          t.bezierCurveTo(x+8,i-8,x+16,i-8,x+24,i);
          t.bezierCurveTo(x+32,i+8,x+40,i+8,x+48,i);
        }
        t.stroke();
      }
      break;
    case 'checks':
      for (let y = 0; y < 96; y += 24) for (let x = 0; x < 96; x += 24) {
        t.fillStyle = x%48 ? (y%48 ? ink : soft) : (y%48 ? soft : base);
        t.fillRect(x,y,24,24);
      }
      break;
    case 'diamonds':
      rows(() => {
        star(4,21,14.85); t.fillStyle = base; star(4,10,5);
        t.translate(0,24); t.fillStyle = soft; star(4,7,4.95);
      });
      break;
  }
  // A custom colour picker can produce arbitrarily many distinct swatches.
  if (patternTiles.size >= 80) patternTiles.delete(patternTiles.keys().next().value);
  patternTiles.set(key,cv);
  return cv;
}

// Paint in sheet coordinates. The same pattern covers a stroke, a later
// dab, the bucket and its replay, independent of the dirty rectangle.
const paperPatterns = new WeakMap();
function patternPaint(ctx,id,c) {
  const tile = patternTile(id,c);
  if (!paperPatterns.has(tile)) paperPatterns.set(tile,ctx.createPattern(tile,'repeat'));
  return paperPatterns.get(tile);
}
