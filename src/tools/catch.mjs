// A child can tap the parachute, swipe through the treat or steer the drawing into it.
import assert from 'node:assert/strict';
import { Image } from '@napi-rs/canvas';
import { game } from './fake.mjs';

const g = game({w:390,h:844,Image});
const {G} = g, {Catch:C,Garden,Draw} = G;
const shot = name => { if (process.env.SHOTS) g.shot(process.env.SHOTS + '/catch-' + name + '.png'); };
const tapButton = id => {
  const b = G.scr.btns.find(b => b.id === id);
  assert.ok(b,id);
  g.tap(b.x,b.y);
};

function next() {
  for (let n = 0; !C.items.length && n < 70; n++) g.step(50);
  assert.ok(C.items.length, 'a treat appeared');
  return C.items[0];
}
function buttons() {
  const [close, garden] = C.btns;
  assert.ok(close.r > 20 && garden.r > 20);
  assert.ok(close.x - garden.x >= close.r + garden.r, 'separate tap targets');
  assert.ok(close.x + close.r <= G.W && garden.y >= garden.r);
}

g.step(320);
Draw.open('m_kit',true); g.step(440);
Draw.sh.catchUp(); Draw.pick(4); Draw.bucket = true;
const [px,py] = Draw.big();
g.tap(Draw.ox + px * Draw.u,Draw.oy + py * Draw.u);
g.step(350);
const painted = Draw.sh.ops.length;
assert.ok(painted);
tapButton('joy'); g.step(480);
tapButton('backToPaint'); g.step(400); Draw.sh.catchUp();
assert.equal(G.scr,Draw);
assert.equal(Draw.id,'m_kit');
assert.equal(Draw.sh.ops.length,painted);
tapButton('joy');
g.step(3250);
assert.equal(G.scr,C);
buttons();
assert.equal(C.n,0);
assert.equal(C.aim,next(), 'the hint follows a real treat');
shot('hint');
const fish = next();
g.tap(fish.x,fish.y-C.ts*.95); // parachute
g.step(300);
assert.equal(C.n,1);
const second = next();
g.drag([[second.x,second.y+C.ts],[second.x,second.y-1.5*C.ts]]); // both endpoints miss
g.step(370);
assert.equal(C.n,2);
for (let n = 3; n <= 9; n++) {
  const i = next();
  g.tap(i.x,i.y); g.step(420);
  assert.equal(C.n,n);
  assert.equal(C.pals.length,n < 6 ? 1 : 2);
  if (n === 3 || n === 6) shot('friends-' + n);
}
assert.equal(Garden.apples,0);
// Two simultaneous contacts at nine must not advance into the next round.
const [x,y] = C.mid();
C.items = [0,1].map(r => ({id:C.treat,x,y,fix:true,t:G.T-1,r}));
g.step(16);
assert.equal(C.n,10);
assert.equal(C.tot,10);
assert.equal(C.items.length,0);
assert.equal(new Set(C.pals.map(p => p.id)).size,3);
assert.equal(Garden.apples,1);
g.step(830);
shot('reward');
g.resize(320,568); g.step(450); buttons(); shot('phone');
assert.equal(C.n,10);
g.step(1650);
assert.equal(C.n,0);
assert.equal(C.tot,10);
assert.equal(Garden.apples,1);
g.btn(1);
assert.equal(G.scr,Garden);
assert.equal(Garden.id,'m_kit');
await Garden.image.decode(); g.step(420); shot('garden');
assert.equal(Garden.color,G.COLORS[4]);
g.tap(Garden.tray.x,Garden.tray.y);
g.step(360);
assert.equal(Garden.apples,0);
assert.ok(Garden.seeds.has('m_kit'));
G.go(G.Gallery);

// Free movement needs neither a jump nor an exact tap at the centre of a moving item.
for (const [w,h] of [[280,480],[844,390],[1024,768]]) {
  g.resize(w,h);
  G.playIt('m_ryb'); g.step(3250);
  buttons();
  assert.ok(C.free);
  assert.equal(C.n,0);
  shot(w);
  const i = next();
  g.tap(i.x,i.y + C.ts*.4); g.step(350);
  assert.equal(C.n,1);
  g.btn(0);
  assert.equal(G.scr,G.Gallery);
}
assert.deepEqual(g.err,[]);
console.log('Catch: tap, swipe, three friends, one garden reward, replay and navigation OK.');
