import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIAL,materialColor,scaleMaterial,luxuryProfile,luxuryFinish,addLuxuryFacade,addLuxuryInterior,shadowCasters,urbanLandmarks,addLuxuryLandscape,addFountainEffects,createLuxuryAmbience} from '../public/game/city-luxury.mjs';
import {buildings,districts,bounds,parcels,blocked,gardenSites,nearbyGardenKiosk} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
import {roomFor,roomZones} from '../public/game/city-rooms.mjs';
import {roomFinish} from '../public/game/city-visuals.mjs';
test('six distinct finish profiles and explicit finite material descriptors',()=>{
 assert.equal(new Set(districts.map(d=>luxuryProfile(d.id).style)).size,6);
 for(const [kind,id] of Object.entries(MATERIAL)){const c=materialColor([.3,.5,.9],kind);assert.equal(c.material[0],id);assert.deepEqual(scaleMaterial(c,.5).material,c.material);assert(c.material.every(Number.isFinite))}
});
test('48 facades and 144 interiors stay inside their original collision envelopes',()=>{
 let faces=0,rooms=0;
 for(const b of buildings){
  let count=0;addLuxuryFacade({box(x,y,z,w,h,d,c){assert([x,y,z,w,h,d,...c,...c.material].every(Number.isFinite));assert(w>0&&h>0&&d>0);assert(Math.abs(x-b.x)+w/2<=b.w/2+.001);assert(Math.abs(z-b.z)+d/2<=b.depth/2+.001);assert(y>=0&&y+h<=b.height+.001);count++}},b);assert(count>20);faces++;
  for(const zone of roomZones){const room=roomFor(b,zone);let n=0;addLuxuryInterior({box(x,y,z,w,h,d,c){assert([x,y,z,w,h,d,...c,...c.material].every(Number.isFinite));assert(Math.abs(x)+w/2<=room.width/2+.001);assert(Math.abs(z)+d/2<=room.depth/2+.001);assert(y>=0&&y+h<=room.height+.001);n++}},room,b);assert(n>=10);assert(luxuryFinish(b.group,roomFinish(b.group)).floor.material);rooms++}
 }assert.equal(faces,48);assert.equal(rooms,144);
});
test('shadow uniforms are finite and bounded to eight casters, including player',()=>{
 const player={x:0,z:0},rows=shadowCasters(buildings,null,player);assert.equal(rows.length,32);assert(rows.every(Number.isFinite));assert(Math.abs(rows[2]-.29)<.00001);assert(shadowCasters(buildings,null,{x:NaN,z:0}).every(x=>x===0));
});

test('six walkable gardens avoid plots, have real collisions and accessible service kiosks',()=>{
 const points=urbanLandmarks(districts,bounds);assert.equal(points.length,6);
 for(const p of points){
  assert(p.z+p.depth/2<bounds.maxZ&&p.z-p.depth/2>bounds.minZ);
  assert(!parcels.some(q=>q.rect[0]<p.x+p.w/2&&q.rect[2]>p.x-p.w/2&&q.rect[1]<p.z+p.depth/2&&q.rect[3]>p.z-p.depth/2));
  assert(blocked(p.x,p.z)&&blocked(p.kiosk.x,p.kiosk.z)&&!blocked(p.approach.x,p.approach.z));
  assert(blocked(p.approach.x,p.approach.z,2.2));
  assert.equal(nearbyGardenKiosk(p.approach).id,p.id);
  assert(buildings.some(b=>b.id===p.service));assert(findRoute({x:0,z:0},p.approach).length>1);
 }
 assert.equal(gardenSites.length,6);for(const b of buildings)assert(!blocked(b.door.x,b.door.z));
 let staticCount=0,signQuads=0;addLuxuryLandscape({tri(){},box(){staticCount++},prism(){staticCount++},quad(){signQuads++}},districts,bounds);assert(staticCount>120&&staticCount<850);assert(signQuads>0&&signQuads<1500);
 const collect=(seconds,reduced,performance)=>{const a=[];addFountainEffects({prism(...args){a.push(args)}},points,points[0],seconds,reduced,performance);return a};
 assert.equal(collect(0,false,true).length,0);assert.equal(collect(0,false,false).length,9);assert.deepEqual(collect(0,true,false),collect(10,true,false));
});
test('ambient controller fails closed when Web Audio is unavailable',async()=>{const audio=createLuxuryAmbience(undefined);assert.equal(await audio.toggle(),false);audio.update({player:{x:0,z:0},paused:false});audio.silence();assert.equal(await audio.stop(),false)});

test('garden crowns have closed, non-degenerate tufts within the old triangle budget',()=>{
 const edges=new Map();
 let count=0;
 addLuxuryLandscape({box(){},prism(){},quad(){},tri(a,b,c,color){
  if(color.material?.[0]!==MATERIAL.foliage)return;
  count++;
  assert.deepEqual(color.material,[MATERIAL.foliage,1.8,.85]);
  const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
  assert(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6);
  for(const [p,q] of [[a,b],[b,c],[c,a]]){
   const key=p.join(',')+'|'+q.join(',');
   assert(!edges.has(key));
   edges.set(key,q.join(',')+'|'+p.join(','));
  }
 }},districts,bounds);
 assert.equal(count,gardenSites.length*4*7*24);
 for(const reverse of edges.values())assert(edges.has(reverse));
});
