import test from 'node:test';
import assert from 'node:assert/strict';
import {shoppingSites,shoppingRoom} from '../public/game/city-shopping.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {interiorFor,insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {retailInterior} from '../public/game/city-retail-interiors.mjs';
import {addMallArchitecture,addMallVault,mallUnits} from '../public/game/city-mall.mjs';
import {signPixels} from '../public/game/city-retail.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
test('four retail programs display different real fixture geometry with collision and safe access',()=>{
 const seen=new Set();
 for(const s of shoppingSites){
  const r=shoppingRoom(s,interiorFor(buildings.find(b=>b.id===s.service)));
  const geometry=[];
  if(r.mallScene){let tris=0;const m={box(...a){geometry.push(a.slice(0,6));tris+=10},prism(x,y,z,r,h,c,n=12){geometry.push([x,y,z,r,h]);tris+=3*n},quad(...a){geometry.push(a.slice(0,4));tris+=2},tri(...a){geometry.push(a.slice(0,3));tris++}};
   assert(addMallArchitecture(m,r,signPixels,materialColor));assert(addMallVault(m,r,materialColor));assert.equal(mallUnits.length,8);assert(tris>6500&&tris<13000,'mall actual geometry '+tris);
   for(const p of [r.entry,r.exit,r.terminal,...stationPoints(r),...mallUnits.map(q=>q.desk)])assert(!insideBlocked(r,p.x,p.z));
   const json=JSON.stringify(geometry);assert(!seen.has(json));seen.add(json);continue;
  }
  assert.equal(r.fixtures.length,s.id==='book-hall'?8:4);
  retailInterior({box:(...a)=>geometry.push(a.slice(0,6)),prism:(...a)=>geometry.push(a.slice(0,5))},r,c=>c);
  assert(geometry.length>40&&geometry.length<420);const json=JSON.stringify(geometry);assert(!seen.has(json));seen.add(json);
  for(const f of r.fixtures){assert(insideBlocked(r,f.x,f.z));assert(Math.abs(f.x)+f.w/2<r.width/2);assert(Math.abs(f.z)+f.d/2<r.depth/2)}
  for(const p of [r.entry,r.exit,r.terminal,...stationPoints(r)])assert(!insideBlocked(r,p.x,p.z),s.id+' '+JSON.stringify(p));
 }
});
