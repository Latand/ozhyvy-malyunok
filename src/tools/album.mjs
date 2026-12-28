// node tools/album.mjs — storage migration, cold/warm previews, editing and eviction.
import assert from 'node:assert/strict';
import { game } from './fake.mjs';

const A = 'r_kyt', B = 'm_kit', C = 'r_dim', key = id => 'ozhyvy-2:' + id;
const { Box: codec } = game().G;
const old = { t: 1, d: 0, o: [{w: 26, r: 1, c: 5, p: '400 500 414 511'}] };
const draft = codec.pack({ t: 4, d: 0, o: [], q: [{ c: 3, w: 21, p: [400,400,412,410] }], q1: 1 });
const store = { ['ozhyvy-1:' + A]: JSON.stringify(old), [key(B)]: draft };
const g = game({ w: 780, h: 540, store });
const { Box, Draw, Gallery, go, sheetPic, SECT } = g.G;
assert.ok(Box.s[B]._raw && Box.has(B) && Box.finished(B));
assert.deepEqual(Box.get(A).o[0].p, [400, 500, 414, 511]);
const newer = codec.pack({t: 9, d: 0, o: [{w: 21, r: 1, c: 3, p: [400, 400, 412, 410], v2: 1}]});
const read = {result: [{id: B, t: 2, v: newer}, {id: C, t: 9, v: newer}]};
const writes = [];
const open = {result: {transaction: () => ({objectStore: () => ({getAll: () => read, put: v => writes.push(v)})})}};
g.self.indexedDB = {open: () => open};
Box.open(); open.onsuccess(); read.onsuccess(); Box.flush();
assert.equal(Box.pack(Box.s[B]), draft);
assert.ok(Box.s[C]._raw && Box.has(C) && !Box.finished(C));
assert.deepEqual(writes.map(v => v.id).sort(), [B, A].sort());
assert.deepEqual(codec.unpack(writes.find(v => v.id === A).v).o[0].p, [400,500,414,511]);
Box.idb = null;

for (const id of [A, B, C]) {
  Draw.open(id, true);
  assert.equal(Draw.stage, 2);
  const n = Draw.sh.ops.length;
  const pt = k => [Draw.ox + (420 + k * 12) * Draw.u, Draw.oy + 510 * Draw.u];
  Draw.pick(0); g.down(...pt(0)); g.move(...pt(1)); g.up(...pt(2));
  const after = Draw.sh.ops.length;
  assert.ok(after > n);
  Draw.undo(); assert.equal(Draw.sh.ops.length, n);
  Draw.redo(); assert.equal(Draw.sh.ops.length, after);
  Box.flush(); Box.release(id);
  assert.equal(Box.s[id], Draw.rec);
  go(Gallery);
  const saved = store[key(id)];
  assert.equal(Box.unpack(saved).o.length, after);
  assert.ok(sheetPic(id, 180, true).width === 180);
  Box.release(id);
  assert.equal(Box.s[id]._raw, saved);
  assert.equal(Box.pack(Box.get(id)), saved);
  const loaded = game({w:780,h:540,store:{...store}});
  loaded.G.Draw.open(id);
  assert.equal(loaded.G.Draw.stage, 2);
  assert.equal(loaded.G.Draw.sh.ops.length, after);
  assert.equal(loaded.G.Draw.sh.pg.modern === true, id !== A);
  assert.ok(loaded.G.sheetPic(id, 180, true).width === 180);
  assert.deepEqual(loaded.err, []);
}
// Repeated tab changes must not keep the entire album as decoded arrays and canvases.
for (const sect of [...SECT.keys(), 0]) {
  Gallery.sect = sect; Gallery.t0 = -10; g.step(64);
  const allowed = SECT[sect].ids;
  for (const k in Gallery.pics) if (!k.startsWith('tab')) assert.ok(allowed.includes(k.split('|')[0].replace(/^-/, '')));
  for (const id of [A, B, C]) if (!allowed.includes(id)) assert.ok(Box.s[id]._raw);
}
assert.deepEqual(g.err, []);
console.log('Album: old and current saves, migration, undo/redo, eviction, reload and all gallery sections passed.');

// Opening a template during a cold restore must not date an empty painting
// ahead of the one still on disk. An early real stroke keeps both versions.
for (const action of ['template','paint','chooser','away']) {
  const t=game({w:680,h:460}), {Box:B,Draw:D,Chooser:C,Gallery:A,go}=t.G;
  const saved={t:11,d:1,o:[{c:1,f:3,bkg:1,v2:1,v3:1}]};
  const raw=B.pack(saved), writes=[], reads=[];
  const open={result:{transaction:()=>({objectStore:()=>({
    getAll:(from,n)=>{const q={from,n};reads.push(q);return q;}, put:v=>writes.push(v)
  })})}};
  t.self.indexedDB={open:()=>open};
  t.self.IDBKeyRange={lowerBound:(id,exclusive)=>({id,exclusive})};
  B.open();open.onsuccess();
  assert.equal(reads[0].n,8);
  if(action==='chooser')C.open('r_kyt');
  else {
    D.open('r_kyt',true);
    if (action==='paint') {
      D.pick(4);D.bucket=true;const [x,y]=D.big();
      t.tap(D.ox+x*D.u,D.oy+y*D.u);
      assert.ok(D.sh.ops.at(-1).f);
    }
    if (action==='away') go(A,true);
  }
  reads[0].result=Array.from({length:8},(_,i)=>({id:'gone'+i}));
  reads[0].onsuccess();
  assert.deepEqual(reads[1].from,{id:'gone7',exclusive:true});
  reads[1].result=[{id:'r_kyt',t:11,v:raw}];reads[1].onsuccess();B.flush();
  const row=B.get('r_kyt');
  if(action==='paint') {
    assert.equal(row.o.at(-1).c,4);assert.equal(row.q[0].c,1);
    assert.equal(B.unpack(writes.at(-1).v).q[0].c,1);
  } else {
    assert.deepEqual(row.o,B.unpack(raw).o);assert.equal(writes.length,0);
    if(action==='chooser')assert.ok(C.painted);
    if(action==='template'){
      D.open('r_kyt',false,true);assert.equal(D.stage,0);assert.ok(D.sh.st.length);
      D.fresh();assert.equal(D.stage,2);assert.equal(D.sh.ops[0].c,1);
    }
  }
  const id='r_obriy';
  B.s[id]=B.header(B.pack({t:2,d:0,q:saved.o,q1:1,o:[{s:0,c:4,w:18,p:[44,44,88,88]}]}));
  assert.ok(B.finished(id));B.read(id);assert.ok(B.finished(id));
  assert.deepEqual(t.err,[]);
}
console.log('Cold template, older painting, early input, late chooser and batched restore passed.');
