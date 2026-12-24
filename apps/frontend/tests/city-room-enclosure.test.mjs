import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {addRoomEnclosure,formActive} from '../public/game/city-room-forms.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
const m=()=>({quads:[],quad(a,b,c,d,material){this.quads.push({points:[a,b,c,d],material})}});
test('immersive cutaway closure reaches ceiling and keeps actual front door apertures open',()=>{
 let enclosed=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z),mesh=m(),n=addRoomEnclosure(mesh,r,[.55,.52,.45],materialColor([.64,.53,.30],'metal'),materialColor);
  if(!formActive(r)||r.architecture){assert.equal(n,0);continue}
  enclosed++;assert(n>4&&n<=64);assert.equal(n,mesh.quads.length);
  assert(mesh.quads.some(q=>q.points.some(v=>Math.abs(v[1]-r.height)<1e-8)));
  for(const {points,material} of mesh.quads){
   assert(material.material.every(Number.isFinite));
   for(const v of points){assert(v.every(Number.isFinite));assert(v[1]>=0&&v[1]<=r.height);assert(Math.abs(v[0])<=r.width/2+.05&&Math.abs(v[2])<=r.depth/2+.05)}
  }
  for(const portal of [...r.portals,...(r.exit?[r.exit]:[])]){
   // A wall that intersects the actual forward plane and doorway centre
   // below its header would be a visual obstruction.
   const wallAcrossDoor=mesh.quads.some(({points:q})=>{
    const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),zs=q.map(v=>v[2]);
    return Math.max(...zs)>r.depth/2-.20&&Math.min(...zs)>r.depth/2-.21&&Math.min(...xs)<portal.x-.06&&Math.max(...xs)>portal.x+.06&&Math.min(...ys)<2.9;
   });
   assert(!wallAcrossDoor,b.id+':'+z+' door '+portal.x);
  }
 }
 assert(enclosed>=120);
});
