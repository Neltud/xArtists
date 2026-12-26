import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {formContains,roomForm} from '../public/game/city-room-forms.mjs';
test('all 128 generic convex room plans (library uses bespoke rectangular geometry) have unique convex physical footprints, safe entry, portal, terminal and stations',()=>{
 const seen=new Set(),types=new Set();
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z),f=r.form;if(!f)continue;
  const key=b.id+'/'+z;
  assert(!seen.has(JSON.stringify(f.points)),key+' duplicate');seen.add(JSON.stringify(f.points));types.add(f.family);
  for(const a of f.points)assert(formContains(f,...a),key+' nonconvex');
  for(const p of [r.entry,r.terminal,...r.portals,...stationPoints(r)])assert(!insideBlocked(r,p.x,p.z),key+' blocked '+JSON.stringify(p));
  for(const o of r.objects)for(const dx of [-o.w/2,o.w/2])for(const dz of [-o.d/2,o.d/2])assert(formContains(f,o.x+dx,o.z+dz),key+' object outside');
  assert(insideBlocked(r,-r.width/2+.56,-r.depth/2+.56),key+' clipped corner');
  // Flood on a .25m grid must reach each interactable target.
  const h=.25, cell=(x,z)=>[Math.round(x/h),Math.round(z/h)],queue=[cell(r.entry.x,r.entry.z)],visited=new Set(queue.map(String));
  for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const [x,z]=queue[i],a=x+dx,c=z+dz,k=a+','+c;
   if(!visited.has(k)&&!insideBlocked(r,a*h,c*h)){visited.add(k);queue.push([a,c]);}
  }
  for(const p of [r.terminal,...r.portals,...stationPoints(r)])assert(queue.some(([x,z])=>Math.hypot(x*h-p.x,z*h-p.z)<.6),key+' no path '+JSON.stringify(p));
 }
 assert.equal(seen.size,128);assert.equal(types.size,7);
});
test('retail and continuous floor plans are not silently reshaped',()=>{
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z);
  if(r.architecture)assert.equal(roomForm(r),null);
  assert.equal(roomForm({...r,retail:true}),null);
 }
});
