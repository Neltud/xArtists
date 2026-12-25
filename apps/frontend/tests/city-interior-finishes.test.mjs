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
   for(const v of quad.slice(0,-1)){assert(v.every(Number.isFinite));assert(Math.abs(v[0])<=r.width/2+1e-8&&Math.abs(v[2])<=r.depth/2+1e-8,b.id+z+' bounds');if(kind==='floor')assert(v[1]>=0&&v[1]<.004);else assert(v[1]>=r.height-(r.assemblyDome?2.95:r.id==='market'&&r.zone==='hall'?.84:.12)&&v[1]<=r.height);if(r.form&&!r.retail&&!r.architecture)assert(formContains(r.form,v[0],v[2],0),b.id+z+' shape')}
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

const areaXZ=q=>Math.abs(q.reduce((n,a,i)=>{const b=q[(i+1)%q.length];return n+a[0]*b[2]-a[2]*b[0];},0))/2;
test('clipped real slabs cover every shaped floor to the architectural edge without increasing the old mesh budget',()=>{
 let rooms=0,min=100,totalFloor=0,totalClipped=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z);if(!usesNewFloorFinish(r))continue;
  const a=m(),count=addInteriorFloorFinish(a,r,b),surface=a.geometry.map(f=>f.slice(0,-1)).filter(f=>f.every(p=>Math.abs(p[1]-.0025)<1e-8));
  const boundary=(r.form?.points||[[-r.width/2,-r.depth/2],[r.width/2,-r.depth/2],[r.width/2,r.depth/2],[-r.width/2,r.depth/2]]).map(([x,z])=>[x,0,z]);
  const A=areaXZ(boundary),C=surface.reduce((n,f)=>n+areaXZ(f),0),coverage=C/A*100;
  assert(count<=154&&a.geometry.length<=162);assert(a.geometry.reduce((n,f)=>n+f.length-3,0)<=324);
  assert(coverage>=97.5&&coverage<=100,b.id+':'+z+' '+coverage);
  for(const f of surface){assert(areaXZ(f)>1e-7,b.id+' degenerate floor detail');for(const p of f)assert(!r.form||formContains(r.form,p[0],p[2],.00199));}
  // Every surface is contained in the original architectural polygon, and
  // every triangle/quad is consistently upward-facing (clockwise x/z).
  for(const f of surface){const a=f[0],b=f[1],c=f[2];assert((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0);}
  if(r.form){rooms++;min=Math.min(min,coverage);totalFloor+=A;totalClipped+=C;}
 }
 assert.equal(rooms,128);console.log('actual clipped shaped floors',rooms,'min coverage',min,'area coverage',100*totalClipped/totalFloor);
});
