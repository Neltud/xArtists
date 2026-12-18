import test from 'node:test'
import assert from 'node:assert/strict'
import {cityBounds,worldBounds,continents,crossing,destinations,landAt,coastBlocked,addWorldGeography} from '../public/game/city-world.mjs'
import {buildings,modules,blocked,move,districtAt} from '../public/game/city-map.mjs'
import {findRoute,segmentClear} from '../public/game/city-motion.mjs'
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs'
import {moduleTarget} from '../public/game/module-host.mjs'
test('the authored city and all native service routes remain intact',()=>{
 assert.equal(modules.length,45);assert.equal(buildings.length,48)
 assert.equal(buildings.reduce((n,b)=>n+roomZonesFor(b).length,0),146)
 for(const b of buildings){
  assert(landAt(b.door.x,b.door.z),b.id);assert(!blocked(b.door.x,b.door.z),b.id)
  assert(moduleTarget(buildings,b.id),b.id)
  for(const zone of roomZonesFor(b))assert(roomFor(b,zone).terminal,b.id+':'+zone)
 }
 assert((worldBounds.maxX-worldBounds.minX)*(worldBounds.maxZ-worldBounds.minZ)>3*(cityBounds.maxX-cityBounds.minX)*(cityBounds.maxZ-cityBounds.minZ))
})
test('new destinations are on land and reachable by continuous walking routes',()=>{
 assert.equal(continents.length,2);assert.equal(destinations.length,6)
 for(const d of destinations){
  assert(!blocked(d.door.x,d.door.z),d.id)
  const route=findRoute({x:0,z:0},d.door)
  assert(route.length>1,d.id)
  for(let i=1;i<route.length;i++)assert(segmentClear(route[i-1],route[i]),d.id)
 }
 assert.equal(districtAt(245,0).name,'Elysia')
})
test('the water and ice boundary stop travel, bridge is continuously walkable',()=>{
 assert(landAt(185,0));assert(!blocked(185,0,2.2))
 assert(!landAt(185,20));assert(coastBlocked(185,20))
 assert(blocked(worldBounds.maxX,0));assert(blocked(0,worldBounds.minZ))
 assert(segmentClear({x:155,z:0},{x:225,z:0},2.2))
 const next=move({x:185,z:0},0,20,.65)
 assert(next.z<=crossing.maxZ-.65);assert(!blocked(next.x,next.z))
})
test('world geography produces bounded finite geometry',()=>{
 let vertices=0;const check=pts=>{assert(pts.flat().every(Number.isFinite));vertices+=pts.length}
 addWorldGeography({quad(a,b,c,d){check([a,b,c,d])},tri(a,b,c){check([a,b,c])},box(...a){check([a.slice(0,6)])},prism(...a){check([a.slice(0,5)])}})
 assert(vertices>100&&vertices<12000)
})

test('coastal detail retains distinct ocean, surf and ice material geometry',()=>{
 const faces=new Map(),add=(color)=>{const kind=color?.material?.[0];if(kind)faces.set(kind,(faces.get(kind)||0)+1)}
 addWorldGeography({quad(a,b,c,d,color){add(color)},tri(a,b,c,color){add(color)},box(){},prism(){}});
 const coastSegments=continents.reduce((n,c)=>n+c.rows.length-1,0);
 assert.equal(faces.get(8),1+2*coastSegments);assert.equal(faces.get(10),2*coastSegments);assert(faces.get(11)>100);
 assert(!landAt(185,20));assert(landAt(185,0));
})
