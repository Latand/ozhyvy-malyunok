# How to draw a picture for «Оживи малюнок»

A drawing game for children of 4 to 8. She traces a picture along its solid outline, or colours it in, or draws it with stars on a black sheet; then the picture comes alive, blinks, and she plays with it.
The pictures must look like the work of a good picture-book illustrator, not like icons made of ellipses.
Read `a/01-art.js` (the drawing kit) and `art/hero.js` first: the hero is the quality bar and the family look.

See your work (run from `src/`):
- `node tools/big.mjs art/FILE.js id[,id] NAME.png` : finished picture, large. Look at every picture this way.
- `node tools/look.mjs art/hero.js,art/FILE.js NAME.png - 6 260` : side by side with the hero, gallery size.
- `node tools/preview.mjs art/FILE.js NAME.png [ids]` : ready | what is traced, by step | colouring areas | dark sheet, with WARN lines.

## What makes it beautiful
- A real silhouette: fur tufts at cheeks, chest, elbows, tail tip; ears with character; a neck, shoulders, haunches, paws with toes; hands with fingers. Slightly irregular organic curves (S with many points), not bare ellipses and tubes. A pose with life: tilt of the head, one paw up, a curl in the tail.
- Markings and materials: two or three `on` patches per creature (blaze, muzzle, belly, socks, stripes, spots, scales, wing pattern, tail tip), fur ticks, inner-ear fur, knitted scarf, petals, shingles, wood grain.
- One charming accessory or attribute where it suits (bow, scarf, flower, hat, bell, backpack), part of the creature, `keep: 1`.
- A face with charm: big sparkling eyes set LOW and WIDE on a big head, small nose, small mouth close under it, blush. Different expressions between pictures: joy, curiosity, slyness, sleepiness. Never scary, dead-eyed or adult.
- Light and shade come by themselves: gradient `f` to `f2` (f2 a bit deeper and warmer or cooler, not just darker), a cel shadow at the lower right, light at the upper left, coloured outline. Do not draw your own black outlines.
- A colour scheme per picture: 2 or 3 harmonising hues plus a light one. Clean, warm, varied between pictures; no greys, no mud; not everything orange.
- Detail in clusters with calm areas between, so the picture still reads in one second as a 130 px thumbnail.
- Everything original. Never resemble a known cartoon, film, game or toy character, brand mascot or app icon.

## Rules of the sheet
- Sheet 1000 x 1000. The subject fills it: about 50..950 on its longer side, centred. ONE subject per picture, no ground, grass or background objects, except the horizon pictures.
- Joints overlap properly: no gaps, no floating limbs, no stray slivers.
- `parts` are painted back to front. Fields:
  - `d`: one helper call or an array of them; `f` fill, `f2` lower colour of the gradient;
  - `s`: the tracing step (1, 2, 3 ... in the order a child would draw: head, ears, body, legs, tail). A part WITHOUT `s` is not traced, it appears by itself;
  - `n: 'name'` names a part, `on: 'name'` = this detail lies on that part and is clipped inside it, painted under its outline. Patches, stripes, belly, inner fur: always `on`. Patches on have no outline unless you give `w`. `on` parts are never traced and never cover anything;
  - `w` line width (default 13, 9 for open lines), `ln` line colour (default a deep shade of the fill);
  - `tap: 1` (open lines) thin at both ends like a brush, `tap: 2` thick at the start: use for mouths, fur, whiskers, claws, folds;
  - `no: 1` = blush, shine, no outline; `solid: 1` = small dark thing such as a nose; `flat: 1` = no shading;
  - `keep: 1` = accessory that keeps its own colours when she draws the creature in hers (bow, scarf, bell, hat, flower).
- When she traces, `s` parts take HER colours and the details lie over them: light patches become a light tint, dark ones a darker shade. So a picture must not depend on the exact hues.
- 4 to 7 steps, every step at least 250 long as printed. Long smooth curves that a small finger can follow. A few tufts (3 to 5 points per outline) are welcome, but no tight zigzags all round and no traced loops smaller than about 70 across. Small things go without `s`.
- Several shapes in one step (both ears, all legs) are one part with an array in `d`, or parts sharing the same `s`.
- Helpers: S closed smooth curve through points (a point `[x,y,1]` is a sharp corner), L open line, G polygon with straight sides, E ellipse, A arc, R rounded rectangle, M mirror about x=500, TF move/scale/turn. The kit has names of its own at top level, so wrap your file in `{ ... }` and keep your helpers inside.
- `eyes: [{x,y,r,c,k,lash}]`: c = iris colour, saturated; r 40..70 for most, k = height ratio; `lash: 1|-1` only when it suits; `shut: 1` for closed eyes (not on something that must play awake). Drawn on top, they blink and follow the finger by themselves. Never draw eyes as parts. Kinds: none = big round eye with iris; `t: 'bead'` = one dark shiny bead without white (r 22..38, good for small-eyed, gentle or realistic animals; `c` tints its lower edge); `t: 'sleepy'` = big eye with a half-lowered lid (`lid` = lid colour); `t: 'joy'` = laughing closed arches; `shut: 1` = sleeping. Vary size, spacing, height and kind between pictures: no two neighbours with the same face. You may give eyebrows as `tap` lines.
- All pictures, including colouring pages (`r_`), need `s` steps. Every closed area that a child would colour is at least 60 across (WARN prints smaller ones; an `on` patch WITHOUT `w` is still a line on the black-and-white sheet, 8 wide, so it makes areas too), 8 to 18 areas. A few tiny ones (claws, highlights) are fine if they are lines or `solid`. Lines must really close.
- Keep `id`, `name`, `play`, `treat` and the fields named in your task exactly as in the old file in `art/`.
- Side views face right (except where your task says otherwise) and carry `side: 1` beside `name`, so the creature turns when it walks the other way.
- `mode: 'dark'` (dark sheet, drawn with stars) or `mode: 'paint'` (black and white gallery preview and legacy save support) overrides the theme set by the id prefix. Every theme supports tracing, colouring and play.
- `play`: `walk` (runs on the ground), `fly`, `swim`; `treat`: fish, carrot, bone, berry, apple, honey, leaf, flower, cookie, candy, star, cheese, banana, mushroom, drop.

## How to work
Draw, render LARGE, look hard as an illustrator (anatomy, charm, obviously THAT animal, no broken overlaps), fix, repeat. At least three rounds per picture; most first versions are not good enough. Compare with the hero side by side. Never settle for "ellipses with a face".
