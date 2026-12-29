// Touch the actual language badge, read the labels sent to Skia and reload a saved drawing.
import assert from 'node:assert/strict';
import {game} from './fake.mjs';

const store = {}, key = 'ozhyvy-language';
const g = game({w:390,h:800,store}), {G} = g;
const {Gallery:A, Draw:D, MuseumPlay:M} = G;
const ctx = g.main.getContext('2d'), fillText = ctx.fillText, seen = new Set();
ctx.fillText = function(text,...args) {
  seen.add(String(text));
  return fillText.call(this,text,...args);
};
const tap = id => {
  const b = G.scr.btns.find(b=>b.id===id);
  assert.ok(b && b.x>0 && b.x<G.W && b.y>0 && b.y<G.H,id);
  g.tap(b.x,b.y);
};
function expect(...labels) {
  for (const s of labels) assert.ok(seen.has(s),s+' missing from '+[...seen].join(', '));
  if (G.language==='en') {
    for (const s of seen) if (s!=='УКР') assert.doesNotMatch(s,/\p{Script=Cyrillic}/u);
  }
  seen.clear();
}

g.step(420);
assert.equal(G.language,'uk');
expect('EN','малюнки','котик');
assert.equal(M.works.a_pearl.title,'Дівчина з перловою сережкою');
for (const text of ['Drawings','Малюнки']) assert.ok(ctx.measureText(text).actualBoundingBoxAscent>0,text);
for (const [w,h] of [[320,580],[844,390],[1024,700],[390,800]]) {
  g.resize(w,h);g.step(240);
  tap('language');g.step(64);
  assert.equal(G.language,'en');assert.equal(store[key],'en');
  assert.equal(M.works.a_pearl.title,'Girl with a Pearl Earring');
  seen.clear();
  tap('language');g.step(64);
  assert.equal(G.language,'uk');assert.equal(store[key],'uk');
  expect('EN','малюнки');
}
const badge=A.btns.find(b=>b.id==='language');
g.down(badge.x,badge.y);g.step(80);seen.clear();g.up(badge.x,badge.y);
assert.deepEqual(Object.keys(G.englishPictures).sort(),Object.keys(G.PICS).sort());
for (const [i,s] of G.SECT.entries()) {
  assert.match(s.en,/[a-z]/);
  A.sect=i;g.step(112);
  expect(s.en,'УКР');
  for (const id of s.ids) {
    assert.match(G.pictureName(id),/[a-z]/i);
    assert.doesNotMatch(G.pictureName(id),/\p{Script=Cyrillic}/u);
  }
}
A.sect=0;g.step(120);
G.Chooser.open('m_kit');g.step(350);
expect('play','trace','colour in');
tap('brush');g.step(350);D.sh.catchUp();
tap('lessons');g.step(120);expect('Trace','Join the dots','Memory','Colour in');
tap('study5');g.step(100);tap('patterns');g.step(120);expect('Plain','Hearts','Diamonds');
tap('pattern0');g.step(100);
D.bucket=true;D.pick(3);
const [x,y]=D.big();g.tap(D.ox+x*D.u,D.oy+y*D.u);g.step(320);
assert.ok(D.sh.ops.at(-1)?.f);
G.go(A);g.step(420);G.Box.flush(true);
const picture=JSON.stringify(G.Box.get('m_kit').o);
tap('language');g.step(120);
assert.equal(G.language,'uk');
assert.equal(JSON.stringify(G.Box.get('m_kit').o),picture);
assert.equal(G.pictureName('m_kit'),'котик');
tap('language');g.step(100);
const reload=game({w:390,h:800,store});
assert.equal(reload.G.language,'en');
assert.ok(reload.G.Box.get('m_kit').o.at(-1)?.f);
const link=game({store,search:'?v=2&lang=uk',hash:'#museum'});
assert.equal(link.G.language,'uk');assert.equal(link.G.Gallery.lay().S.slug,'museum');
assert.equal(store[key],'en');
assert.equal(game({search:'?lang=en'}).G.language,'en');
assert.equal(game({search:'?lang=other'}).G.language,'uk');
assert.deepEqual(g.err,[]);
console.log('Both languages, '+G.SECT.length+' sections, '+Object.keys(G.PICS).length+' titles, tools, links and saved colour OK');
