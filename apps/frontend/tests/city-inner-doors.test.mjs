import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {insideBlocked,insideMove} from '../public/game/city-life.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {treasureSpot} from '../public/game/city-treasure.mjs';
import {museumWorld} from '../public/game/city-museum-world.mjs';
import {innerDoorProfile,innerDoorFrame,innerDoorNear,innerDoorOpening,innerDoorStep,innerDoorArrival,addInnerDoorFrame,addInnerDoorLeaves} from '../public/game/city-inner-doors.mjs';
test('all 196 authored portal faces: approach, finite unique identity, closed barrier, actual open threshold and matched inner landing',()=>{
 const seen=new Set(),meshes=new Set();let local=0,shared=0,loot=0;
 assert.equal(innerDoorOpening(1,.55,false),0);assert.equal(innerDoorOpening(0,0,true,true),1);
 for(const b of buildings){const continuous=!!museumWorld(b);for(const zone of roomZonesFor(b)){const r=roomFor(b,zone);const t=treasureSpot(r);if(t){loot++;assert(!innerDoorNear(r,t,continuous));}
  for(const p of r.portals){
   const f=innerDoorFrame(r,p,continuous),edge=continuous?(p.side?-.57:-1.19):-.62,at=(out,across=0)=>({x:f.x+f.nx*out+f.tx*across,z:f.z+f.nz*out+f.tz*across});
   const profile=innerDoorProfile(r,p);assert(!seen.has(profile.seed));seen.add(profile.seed);
   const rows=[],m={box(...a){assert(a.slice(0,6).every(Number.isFinite));rows.push(a)},quad(...a){assert(a.slice(0,4).flat().every(Number.isFinite));rows.push(a)}};addInnerDoorFrame(m,r,p,continuous);addInnerDoorLeaves(m,r,p,0,continuous);assert(rows.length>30&&rows.length<150);const sig=JSON.stringify(rows);assert(!meshes.has(sig));meshes.add(sig);
   assert.equal(innerDoorNear(r,at(-2),continuous)?.to,p.to,b.id+':'+zone+':'+p.to);
   assert(!innerDoorStep(r,p,at(edge-.02),at(edge+.02),0,continuous).crosses);
   assert(innerDoorStep(r,p,at(edge-.02),at(edge+.02),innerDoorOpening(0,.55,true),continuous).crosses);
   assert(!innerDoorStep(r,p,at(edge-.02,.85),at(edge+.02,.85),1,continuous).crosses);
   if(continuous){shared++;continue;}
   local++;assert(!insideBlocked(r,at(edge-.02).x,at(edge-.02).z),b.id+':'+zone+':'+p.to+' threshold');
   const next=innerDoorArrival(b,r,p,.3);assert(next,b.id+':'+zone+':'+p.to+' receiving');
   assert.equal(next.portal.to,zone);assert(!insideBlocked(next.room,next.spawn.x,next.spawn.z));assert(innerDoorNear(next.room,next.spawn)?.to===zone);
   assert(innerDoorArrival(b,next.room,next.portal,-.3)?.room.zone===zone);
  }
 }}
 assert.equal(seen.size,196);assert.equal(meshes.size,196);assert.equal(loot,96);assert.equal(shared,24);assert.equal(local,172);
});
