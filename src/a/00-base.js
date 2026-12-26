/* «Оживи малюнок». A drawing game: trace, colour, draw with stars, then play with what you drew. */
const free = (...a) => { for (const c of a) if (c) c.width = c.height = 0; };
/* a picture whose pixels are the screen's pixels, laid down unscaled at the device pixel x, y; sx.. = only this part of it. Copying is about four times cheaper than scaling, even by a hair */
const lay1 = (c, im, x = 0, y = 0, sx = 0, sy = 0, w = im.width, h = im.height) => { if (w < 1 || h < 1) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(im, sx, sy, w, h, x, y, w, h); c.restore(); };
/* one pixel, read from a tiny copy: reading from a big picture itself can move it from the graphics card to the processor for good */
const pixel = (cv, x, y) => { const t = newCanvas(1, 1), c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(cv, x, y, 1, 1, 0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; free(t); return d; };
const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
