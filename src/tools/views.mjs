// node tools/views.mjs — delayed IndexedDB, tab changes and bitmap ownership.
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {code} from '../build.mjs';

const calls=[], timers=new Set(), cache={
  get(id) { const req={id};calls.push(req);return req; },
  getAll() { throw Error('previews must not be read in bulk'); },
  clear() {}
};
const open={result:{transaction:()=>({objectStore:()=>cache})}};
const self={indexedDB:{open:()=>open},createImageBitmap:async b=>b};
const {V,B,A,Sheet,sheetPic}=new Function('self','document','Path2D','setTimeout','clearTimeout',code()+`
  scr=Gallery;Gallery.sect=sectOf('z_dyno');return {V:Views,B:Box,A:Gallery,Sheet,sheetPic};
`)(self,{createElement:()=>createCanvas(1,1)},Path2D,f=>{timers.add(f);return f},f=>timers.delete(f));
const id='z_dyno', ops=[{m:1,w:56,c:1,p:Array.from({length:6000},(_,i)=>400+i%120)}];
B.s[id]={t:1,o:ops,d:1,pt:2};
assert.ok(!V.cheap(ops));
V.open();open.onsuccess();assert.equal(V.db,open.result);assert.equal(calls.length,0);
const sig=V.sig(ops), row=()=>({id,sig,d:1,box:{x:0,y:0,w:1000,h:1000},k:1,ink:{},small:{}});
const bit=(width=16)=>{const v=createCanvas(width,width);v.close=()=>{v.closed=true};return v};
async function result(data) { const r=calls.at(-1);r.result=data;await r.onsuccess(); }

// Twenty frames ask for one preview, resulting in a single keyed read.
for(let i=0;i<20;i++)assert.equal(V.pic(id,64),null);
assert.deepEqual(calls.map(q=>q.id),[id]);
const thumb=bit();
await result({...row(),small:thumb});
assert.equal(V.pic(id,64).width,64);assert.ok(thumb.closed);
assert.deepEqual(V.rows[id],{sig,d:1});assert.equal(V.thumbs.size,0);
let deferred;
self.createImageBitmap=()=>new Promise(done=>{deferred=done});
V.pic(id,64);
const late=bit(), decode=result(row()), section=A.sect;
A.sect=section===0?1:0;
V.pace(8);deferred(late);await decode;
assert.ok(late.closed);assert.equal(V.thumbs.size,0);
A.sect=section;

// If the picture is opened during the lookup, use the same read for layers.
self.createImageBitmap=async b=>b;
const count=calls.length;
V.pic(id,64);V.fetch(id);V.fetch(id);
assert.equal(calls.length,count+1);
const ink=bit();
await result({...row(),ink});
assert.ok(V.handy(id));assert.equal(V.L[0].ink,ink);
V.drop(V.L.pop());assert.ok(ink.closed);

// Failed or superseded decodes must release even the successfully decoded layer.
const one=bit();
self.createImageBitmap=async b=>{if(!b.ok)throw Error('broken layer');return b.ok};
V.fetch(id);await result({...row(),ink:{ok:one},pc:{}});
assert.ok(one.closed);assert.ok(!V.pending[id]);delete V.rows[id];
self.createImageBitmap=async b=>b;
const duplicate=bit(), winner=bit();
V.fetch(id);V.add({id,sig,ink:winner});await result({...row(),ink:duplicate});
assert.ok(duplicate.closed);assert.equal(V.of(id,ops).ink,winner);
V.drop(V.L.pop());

// A timeout, cache miss or a stale signature falls back to deferred drawing.
for (const answer of ['timeout',undefined,{...row(),sig:'stale'}]) {
  delete V.rows[id];V.pic(id,64);
  if(answer==='timeout')for(const f of timers)f();else await result(answer);
  assert.equal(V.pic(id,64),null);assert.equal(V.next().id,id);assert.equal(timers.size,0);
}
V.clear();V.pic(id,64);assert.equal(V.next().id,id);
console.log('Lazy preview reads, decode ownership, tab changes, timeouts and deferred recovery passed.');

// A cached, finished tracing uses the original tints without replaying the
// entire finger path. Mutating its old sheet cannot change the saved snapshot.
for (const name of ['z_dyno','n_obriy','r_kit']) {
  const sh=new Sheet(name,.75,undefined,2);
  const paths=sh.st.flatMap((s,i)=>s.runs.map(r=>({
    s:i,w:16,...(sh.mode==='dark'?{b:i%5}:{c:i%5}),p:r.p.flat().map(Math.round)
  })));
  const points=Array.from({length:2800},(_,i)=>Math.round(470+70*Math.sin(i*.08)));
  paths.push({m:1,w:67,c:1,p:points});
  sh.play(paths);
  B.s[name]={d:1,t:8,o:sh.ops,pt:2};
  V.keep(name,sh);
  const v=V.L[0];assert.ok(v.coverage);
  assert.notEqual(sh.dc,v.coverage.dc);
  assert.notEqual(sh.st[0].runs[0].cov,v.coverage.cov[0][0]);
  sh.dc.fill(0);sh.st[0].runs[0].cov.forEach(q=>{if(q)q.x=0;});sh.free();
  const original=Sheet.prototype.details;
  let calls=0;
  Sheet.prototype.details=function(...a){calls++;return original.apply(this,a);};
  for (const size of [172,425]) {
    calls=0;
    const pixels=v=>sheetPic(name,size,false,false,v).getContext('2d').getImageData(0,0,size,size).data;
    const a=pixels(v);assert.equal(calls,0);
    const b=pixels({...v,coverage:null});assert.ok(calls>0);
    assert.equal(Buffer.compare(Buffer.from(a.buffer),Buffer.from(b.buffer)),0,name+' '+size+'px');
  }
  Sheet.prototype.details=original;
  V.drop(V.L.pop());assert.equal(v.coverage,null);
}
console.log('Tinted thumbnails match full replay pixel for pixel without rescanning detail strokes.');

// Exercise both the pixel budget and the count limit without allocating a
// tablet-sized bitmap. Eviction must release the snapshot and both layers.
const layer=width=>({width,height:width,close(){this.closed=true;}});
const add=(id,size)=>V.add({id,sig,ink:layer(size),pc:layer(size),coverage:{dc:new Uint8Array(10)}});
const large=add(1,1600);
add(2,1600);
assert.equal(V.L.length,1);assert.ok(large.ink.closed && large.pc.closed);assert.equal(large.coverage,null);
for(let n=3;n<13;n++)add(n,8);
assert.equal(V.L.length,8);while(V.L.length)V.drop(V.L.pop());
console.log('Bitmap and coverage eviction passed.');
