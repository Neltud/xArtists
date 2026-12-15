import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bounds} from '../public/game/city-map.mjs';
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
const start=source.indexOf('function naturalLandscape('),end=source.indexOf('function scenery()',start);
assert(start>=0&&end>start);
const {naturalLandscape,organicCommunityPlaza}=new Function(source.slice(start,end)+'\nreturn {naturalLandscape,organicCommunityPlaza}')();
function collect(build){const triangles=[],boxes=[];build({tri(...args){triangles.push(args)},box(...args){boxes.push(args)}});return {triangles,boxes};}
function upward([a,b,c,color]){
 assert([...a,...b,...c,...color].every(Number.isFinite));
 assert(color.every(v=>v>=0&&v<=1));
 const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
 assert(u[2]*v[0]-u[0]*v[2]>0);
}
test('natural landscape has bounded deterministic geometry and no intrusion into playable space',()=>{
 const a=collect(m=>naturalLandscape(m,bounds));
 assert.deepEqual(a,collect(m=>naturalLandscape(m,bounds)));
 assert(a.triangles.length>2700&&a.triangles.length<4000);
 assert.equal(a.boxes.length,14);
 for(const tri of a.triangles){
  upward(tri);
  assert(tri.slice(0,3).every(p=>p[2]<bounds.minZ||p[2]>bounds.maxZ));
 }
 for(const [x,y,z,w,h,d] of a.boxes){
  assert([x,y,z,w,h,d].every(Number.isFinite));
  assert(w>0&&h>0&&d>0&&z-d/2>bounds.maxZ);
 }
});
test('organic community plaza remains inside original site, with walkable upward geometry',()=>{
 const a=collect(organicCommunityPlaza);
 assert.equal(a.triangles.length,12);
 assert.equal(a.boxes.length,0);
 for(const tri of a.triangles){
  upward(tri);
  assert(tri.slice(0,3).every(p=>Math.abs(p[0])<=48&&p[2]>=52&&p[2]<=78&&p[1]===.006));
 }
});
test('scenery uses both landscape and plaza',()=>{
 const scenery=source.slice(end);
 assert(scenery.includes('naturalLandscape(m,bounds);'));
 assert(scenery.includes('organicCommunityPlaza(m);'));
});
