import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {formContains} from '../public/game/city-room-forms.mjs';
import {addInteriorFloorFinish,usesNewFloorFinish,addInteriorCeiling,ceilingVisible,interiorFinishProfile} from '../public/game/city-interior-finishes.mjs';
const m=()=>({geometry:[],tri(a,b,c,material){this.geometry.push([a,b,c,material])},quad(a,b,c,d,material){this.geometry.push([a,b,c,d,material])}});
test('146 original room plans retain distinct, bounded finish profiles and existing authored collections',()=>{
 const seen=new Set();let enhanced=0,authored=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z),p=interiorFinishProfile(r,b);
  assert(!seen.has(p.seed),'duplicate profile '+r.id+z);seen.add(p.seed);
  const a=m(),c=m();const floor=addInteriorFloorFinish(a,r,b),roof=addInteriorCeiling(c,r,b);
  if(r.archiveScene||r.libraryScene){assert.equal(floor,0);assert.equal(roof,0);authored++;continue}
  if(r.materialScene){assert.equal(floor,0);assert(roof>0);authored++;continue}
  assert(floor>0&&floor<=154, b.id+z+' floor');assert(r.assemblyDome?roof===160:roof>0&&roof<=30,b.id+z+' roof');assert(a.geometry.length<=162);assert(c.geometry.length<=(r.assemblyDome?432:260));
  for(const [kind,g] of [['floor',a.geometry],['roof',c.geometry]])for(const quad of g){
   const mat=quad.at(-1);assert(mat.every(Number.isFinite));assert(mat.material?.every(Number.isFinite));
   for(const v of quad.slice(0,-1)){assert(v.every(Number.isFinite));assert(Math.abs(v[0])<=r.width/2+1e-8&&Math.abs(v[2])<=r.depth/2+1e-8,b.id+z+' bounds');if(kind==='floor')assert(v[1]>=0&&v[1]<.004);else assert(v[1]>=r.height-(r.assemblyDome?2.95:.12)&&v[1]<=r.height);if(r.form&&!r.retail&&!r.architecture)assert(formContains(r.form,v[0],v[2],0),b.id+z+' shape')}
  }
  const again=m();addInteriorFloorFinish(again,r,b);assert.deepEqual(a.geometry,again.geometry);enhanced++;
 }
 assert.equal(seen.size,146);assert.equal(enhanced,143);assert.equal(authored,3);assert.equal(enhanced+authored,146);
});
test('ceilings never obstruct a wide view, exterior camera, stair, inspection or authored vault',()=>{
 for(const b of buildings){const r=roomFor(b,'hall');const eye=[0,1.72,0];assert(ceilingVisible(r,eye));
  for(const bad of [[0,r.height+.1,0],[r.width,1.7,0],[0,1.7,r.depth],null])assert(!ceilingVisible(r,bad));
  for(const opt of [{wide:true},{stair:true},{inspection:true}])assert(!ceilingVisible(r,eye,opt));
 }
 assert(!ceilingVisible(null,[0,1.7,0]));assert(!ceilingVisible({...roomFor(buildings[0]),archiveScene:true},[0,1.7,0]));
});

test('staggered parquet clips edge planks and leaves only millimetre-scale joints',()=>{
 const r={id:'test-rect',zone:'hall',width:10,depth:12,height:5},b={id:r.id,group:'create'},a=m();
 assert(usesNewFloorFinish(r));assert(!usesNewFloorFinish({...r,archiveScene:true}));
 const n=addInteriorFloorFinish(a,r,b);assert(n<=154&&n>30);
 const rows=new Map();
 for(const q of a.geometry){const xs=q.slice(0,4).map(v=>v[0]),zs=q.slice(0,4).map(v=>v[2]);const z=Math.min(...zs);if(!rows.has(z))rows.set(z,[]);rows.get(z).push([Math.min(...xs),Math.max(...xs)])}
 for(const row of rows.values()){row.sort((a,b)=>a[0]-b[0]);assert(Math.abs(row[0][0]+5)<.004);assert(Math.abs(row.at(-1)[1]-5)<.004);for(let i=1;i<row.length;i++)assert(Math.abs(row[i][0]-row[i-1][1])<.008)}
});
