import test from 'node:test'
import assert from 'node:assert/strict'
import {shoppingSites,nearbyShopping,shoppingEntry,shoppingRoom,addShoppingBuilding} from '../public/game/city-shopping.mjs'
import {buildings,exhibitionSites,roads,blocked,parcels,gardenSites,bounds,nearest} from '../public/game/city-map.mjs'
import {roomFor,nearMuseumExit} from '../public/game/city-rooms.mjs'
import {insideBlocked,nearTerminal,stationPoints} from '../public/game/city-life.mjs'
import {materialColor} from '../public/game/city-luxury.mjs'
import {signPixels} from '../public/game/city-retail.mjs'
import {moduleTarget} from '../public/game/module-host.mjs'
const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
test('four new shops preserve canonical buildings, plots, gardens and approach collision',()=>{
 assert.equal(shoppingSites.length,4);assert.equal(buildings.length,48)
 for(const s of shoppingSites){
  const rect=[s.x-s.w/2,s.z-s.depth/2,s.x+s.w/2,s.z+s.depth/2]
  assert(rect[0]>bounds.minX&&rect[2]<bounds.maxX&&rect[1]>bounds.minZ&&s.door.z+1<bounds.maxZ)
  assert(!parcels.some(p=>overlaps(rect,p.rect)))
  assert(!gardenSites.some(g=>overlaps(rect,[g.x-g.w/2,g.z-g.depth/2,g.x+g.w/2,g.z+g.depth/2])))
  assert(blocked(s.x,s.z));assert(!blocked(s.door.x,s.door.z));assert.equal(nearest(s.door),null)
  assert.equal(nearbyShopping(s.door),s);assert(moduleTarget(buildings,s.service))
  const z=s.z+s.depth/2
  assert.equal(shoppingEntry({x:s.x,z:z+1},{x:s.x,z:z+.8}),s)
  assert.equal(shoppingEntry({x:s.x,z:z+.8},{x:s.x,z:z+1}),null)
  assert.equal(shoppingEntry({x:s.x+2,z:z+1},{x:s.x+2,z:z+.8}),null)
 }
})
test('shop rooms have independent dimensions, clear central aisle, accessible exit and terminal',()=>{
 for(const s of shoppingSites){
  const b=buildings.find(b=>b.id===s.service),r=shoppingRoom(s,roomFor(b))
  assert.equal(r.id,s.service);assert.equal(r.title,s.name);assert.equal(r.quest,null);assert.deepEqual(r.portals,[])
  assert(!nearMuseumExit(r,r.entry));assert(nearMuseumExit(r,r.exit));assert(nearTerminal(r,r.terminal))
  if(!r.mallScene)for(let z=r.terminal.z;z<=r.exit.z;z+=.1)assert(!insideBlocked(r,0,z),s.id+' central aisle');else{for(let z=-11.4;z<=11.4;z+=.1)assert(!insideBlocked(r,7.8,z),s.id+' broad side aisle')}
  for(const p of stationPoints(r))assert(!insideBlocked(r,p.x,p.z),s.id+' station '+p.id)
  for(const o of r.objects)assert(insideBlocked(r,o.x,o.z))
 }
})
test('shop geometry finite and within bounded mesh budget',()=>{
 for(const s of shoppingSites){
  let count=0;const point=(x,y,z)=>assert([x,y,z].every(Number.isFinite))
  const m={box(x,y,z,w,h,d,c){point(x,y,z);assert(w>0&&h>0&&d>0);assert(c.material);count+=12},prism(x,y,z,r,h,c,n){point(x,y,z);assert(r>0&&h>0);count+=n*3},quad(...a){a.slice(0,4).forEach(p=>point(...p));count+=2}}
  addShoppingBuilding(m,s,materialColor,signPixels);assert(count>300&&count<(s.id==='stage-hall'?1600:1500),s.id)
 }
})
test('shops leave exhibitions, their entrances and access roads clear',()=>{
 for(const site of shoppingSites){
  const clear=(x,z,r)=>Math.abs(site.x-x)>site.w/2+r||Math.abs(site.z-z)>site.depth/2+r
  for(const e of exhibitionSites){
   assert(clear(e.x,e.z,3),site.id)
   assert(clear(e.door.x,e.door.z,2),site.id)
  }
  for(const road of roads)for(let i=1;i<road.path.length;i++){
   const [x,z]=road.path[i-1],[u,v]=road.path[i]
   const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*4))
   for(let j=0;j<=steps;j++)assert(clear(x+(u-x)*j/steps,z+(v-z)*j/steps,road.width/2+.25),site.id+' '+road.id)
  }
 }
})

test('book-hall adapts the canonical library service into its own small room, with no inherited geometry or station coordinates',()=>{
 const s=shoppingSites.find(q=>q.id==='book-hall'),b=buildings.find(b=>b.id===s.service),base=roomFor(b),r=shoppingRoom(s,base);
 assert(base.libraryScene);assert.equal(base.width*base.depth,952);
 assert.equal(r.libraryScene,false);assert.equal(r.architecture,undefined);assert.equal(r.form,undefined);
 // The pilot intentionally authors three independent positions; no inherited canonical library data.
 assert.equal(r.stationLocations.length,3);assert.notDeepEqual(r.stationLocations,base.stationLocations);
 assert.deepEqual(stationPoints(r).map(q=>q.id),['book-hall:0','book-hall:1','book-hall:2']);
 for(const [i,o] of r.objects.entries())assert.deepEqual(r.stationLocations[i],{x:o.x-Math.sign(o.x)*1.45,z:o.z});
 assert(r.objects.every(o=>o.libraryRole===undefined));assert.equal(r.id,s.service);assert.equal(r.fixtures.length,8);
 assert.deepEqual(r.fixtures.filter(f=>['premium-lounge-chair','premium-potted-plant'].includes(f.kind)).map(f=>[f.kind,f.x,f.z,f.w,f.d,f.h]),[['premium-lounge-chair',-2.35,2.65,1,1,1.05],['premium-potted-plant',-1.75,-1.7,.85,.85,1.75]]);
 assert.deepEqual(r.fixtures.filter(f=>f.kind==='premium-rear-library').map(f=>[f.x,f.z,f.w,f.d,f.h]),[[-3.6,-5.15,3.2,.9,3.4],[.1,-5.15,3.2,.9,3.4]]);
 assert.deepEqual(r.terminal,{x:5.325,z:0});assert.deepEqual([r.wallScreen.width,r.wallScreen.height],[2.2,1.1]);
 assert.deepEqual([r.objects[0].x,r.objects[0].z],[-2.7,.1]);
 for(const p of [r.entry,r.exit,r.terminal,...stationPoints(r)])assert(!insideBlocked(r,p.x,p.z),'retail station '+JSON.stringify(p));
 assert.deepEqual([r.width,r.depth],[s.w-.36,s.depth-.36]);assert(moduleTarget(buildings,s.service));
});
