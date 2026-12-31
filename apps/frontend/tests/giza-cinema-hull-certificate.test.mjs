import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SPHINX_ASSETS,SPHINX_ANCHOR,decodeSphinxGeometry} from '../public/game/heritage/giza/sphinx-geometry.mjs';
import {SPHINX_VIEW_HULL,cinemaFrame,project,visibilityAt} from '../public/game/heritage/giza/cinema-framing.mjs';
const read=f=>readFileSync(new URL('../public/game/heritage/giza/'+f,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const h=JSON.parse(read('assets/sphinx/cinema-view-hull.json')),d=JSON.parse(read('terrain.json'));
test('certificate exact source hashes, every LOD vertex belongs to corresponding x bin, all 64 outward corners match runtime and actual projection',()=>{
 assert.deepEqual(h.anchor,SPHINX_ANCHOR);assert.deepEqual(h.hull,SPHINX_VIEW_HULL);
 assert.equal(h.paddingMeters,.18);assert.equal(h.boxes.length,8);assert.equal(h.hull.length,64);
 const frames=[390/844,960/800].map(a=>cinemaFrame(d,1,a)), counts=Array(h.bins).fill(0);
 const margins=frames.map(f=>({aspect:f.aspect,maxAbsNdcX:0,maxAbsNdcY:0,fov:f.fov,eye:f.eye}));
 const globalLo=[Infinity,Infinity,Infinity],globalHi=[-Infinity,-Infinity,-Infinity];
 let total=0;const actual=h.boxes.map(()=>({lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}));
 for(const [id,a] of Object.entries(SPHINX_ASSETS)){
  const b=read('assets/sphinx/'+a.file);assert.equal(sha(b),a.sha256);assert.deepEqual(h.verifiedAssets.find(r=>r.id===id),{id,file:a.file,sha256:a.sha256,vertices:a.vertices});
  const g=decodeSphinxGeometry(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),id);
  for(let i=0;i<g.positions.length;i+=3){
   const q=Array.from(g.positions.slice(i,i+3),(v,k)=>v+SPHINX_ANCHOR[k]),bin=Math.min(h.bins-1,Math.floor((q[0]-h.modelBounds.lo[0])/((h.modelBounds.hi[0]-h.modelBounds.lo[0])/h.bins)));
   const box=h.boxes[bin];counts[bin]++;total++;assert(q.every((v,k)=>v>=box.lo[k]&&v<=box.hi[k]));
   q.forEach((v,k)=>{globalLo[k]=Math.min(globalLo[k],v);globalHi[k]=Math.max(globalHi[k],v);actual[bin].lo[k]=Math.min(actual[bin].lo[k],v);actual[bin].hi[k]=Math.max(actual[bin].hi[k],v)});
   frames.forEach((f,j)=>{const p=project(f.eye,f.yaw,f.pitch,f.fov,f.aspect,q);assert(p&&Math.abs(p.x)<.9&&Math.abs(p.y)<.9);margins[j].maxAbsNdcX=Math.max(margins[j].maxAbsNdcX,Math.abs(p.x));margins[j].maxAbsNdcY=Math.max(margins[j].maxAbsNdcY,Math.abs(p.y));});
  }
 }
 assert.equal(total,h.vertexCount);assert.equal(total,52073);assert.deepEqual(counts,h.boxVertexCounts);assert.deepEqual({lo:globalLo,hi:globalHi},h.modelBounds);assert.deepEqual(actual,h.boxes);
 for(let i=0;i<h.bins;i++){const {lo,hi}=h.boxes[i],q=h.hull.slice(8*i,8*i+8);for(let k=0;k<3;k++){assert(Math.min(...q.map(v=>v[k]))<=lo[k]-.18);assert(Math.max(...q.map(v=>v[k]))>=hi[k]+.18);}}
 frames.forEach(f=>{const v=visibilityAt(d,f.eye);assert(v.sphinx.head&&v.sphinx.body&&v.sphinx.visibleFraction===1);assert(v.pyramids.filter(p=>f.pyramids.includes(p.id)).every(p=>p.apex&&p.lowVisible));});
 console.log('exact hull model certificate',JSON.stringify({total,counts,margins}));
});
