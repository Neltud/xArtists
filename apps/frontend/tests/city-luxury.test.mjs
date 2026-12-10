import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIAL,materialColor,scaleMaterial,luxuryProfile,luxuryFinish,addLuxuryFacade,addLuxuryInterior,shadowCasters} from '../public/game/city-luxury.mjs';
import {buildings,districts} from '../public/game/city-map.mjs';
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
