import test from 'node:test';
import assert from 'node:assert/strict';
import {shoppingSites,shoppingRoom} from '../public/game/city-shopping.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {interiorFor,insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {retailInterior} from '../public/game/city-retail-interiors.mjs';
test('four retail programs display different real fixture geometry with collision and safe access',()=>{
 const seen=new Set();
 for(const s of shoppingSites){
  const r=shoppingRoom(s,interiorFor(buildings.find(b=>b.id===s.service)));
  assert.equal(r.fixtures.length,4);const geometry=[];
  retailInterior({box:(...a)=>geometry.push(a.slice(0,6)),prism:(...a)=>geometry.push(a.slice(0,5))},r,c=>c);
  assert(geometry.length>40&&geometry.length<420);const json=JSON.stringify(geometry);assert(!seen.has(json));seen.add(json);
  for(const f of r.fixtures){assert(insideBlocked(r,f.x,f.z));assert(Math.abs(f.x)+f.w/2<r.width/2);assert(Math.abs(f.z)+f.d/2<r.depth/2)}
  for(const p of [r.entry,r.exit,r.terminal,...stationPoints(r)])assert(!insideBlocked(r,p.x,p.z),s.id+' '+JSON.stringify(p));
 }
});
