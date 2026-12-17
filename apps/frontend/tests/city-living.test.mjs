import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,roads,blocked,nearest,gardenSites,parcels} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
import {pedestrians} from '../public/game/city-life.mjs';
import {trafficAt} from '../public/game/city-visuals.mjs';

test('authored parcels vary in size and all 48 canonical entrances remain reachable',()=>{
 assert.equal(buildings.length,48);
 assert(new Set(buildings.map(b=>b.w+'x'+b.depth)).size>=20);
 assert(new Set(buildings.map(b=>b.z)).size>=15);
 for(const b of buildings){
  assert(blocked(b.x,b.z),b.id);
  assert(!blocked(b.door.x,b.door.z),b.id);
  assert.equal(nearest(b.door)?.building.id,b.id);
  assert(findRoute({x:0,z:0},b.door).length>0,b.id);
  for(const other of buildings)if(b!==other)assert(Math.abs(other.x-b.x)>=(other.w+b.w)/2||Math.abs(other.z-b.z)>=(other.depth+b.depth)/2,b.id+'/'+other.id);
 }
});
test('winding road network and garden parcels remain distinct',()=>{
 assert(roads.length>=8);
 assert(roads.some(r=>r.path.slice(1).some((p,i)=>p[0]!==r.path[i][0]&&p[1]!==r.path[i][1])));
 for(const g of gardenSites)assert(!parcels.some(p=>p.rect[0]<g.x+g.w/2&&p.rect[2]>g.x-g.w/2&&p.rect[1]<g.z+g.depth/2&&p.rect[3]>g.z-g.depth/2),g.id);
});
test('decorative traffic and pedestrians follow the new boulevard without collisions',()=>{
 for(let t=0;t<=240;t+=.25){
  for(const car of trafficAt(t))assert(!blocked(car.x,car.z,1.9),'car '+t);
  for(const person of pedestrians(t))assert(!blocked(person.x,person.z,.3),'pedestrian '+t);
 }
});
