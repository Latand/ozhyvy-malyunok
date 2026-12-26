/* «Оживи малюнок». A drawing game: trace, colour, draw with stars, then play with what you drew. */
const free = (...a) => { for (const c of a) if (c) c.width = c.height = 0; };
const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
