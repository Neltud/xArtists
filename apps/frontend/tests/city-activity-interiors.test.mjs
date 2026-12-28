import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {addActivityFurniture} from '../public/game/city-activity-furniture.mjs';
import {indoorServiceResident} from '../public/game/city-indoor-resident.mjs';
import {galleryFixtures,packArchitecturalLights} from '../public/game/city-architectural-light.mjs';
test('activity furniture preserves station footprints and bounded static geometry',()=>{
 let count=0;const kinds=new Set(),places=new Set();
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const room=roomFor(b,z),before=JSON.stringify(stationPoints(room));
  for(const o of room.objects){
   const boxes=[],m={box(...p){boxes.push(p)}};
   if(!addActivityFurniture(m,o,room,b))continue;
   count++;kinds.add(o.kind);places.add(b.id);
   assert(boxes.length>=4&&boxes.length<=30);
   for(const [x,y,z,w,h,d,c] of boxes){
    assert([x,y,z,w,h,d,...c].every(Number.isFinite));
    assert(Math.abs(x-o.x)+w/2<=o.w/2+1e-8);
    assert(Math.abs(z-o.z)+d/2<=o.d/2+1e-8);
    assert(y>=0&&y+h<=o.h+1e-8);
   }
  }
  assert.equal(JSON.stringify(stationPoints(room)),before);
 }
 console.log({count,kinds:kinds.size,places:places.size});
 assert(count>200);assert.equal(kinds.size,13);assert(places.size>=40);
});
test('service residents use a stable clear position and motion-reduced pose',()=>{
 let count=0;const places=new Set();
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const room=roomFor(b,z),p=indoorServiceResident(room,room.entry,2);
  if(!p)continue;
  count++;places.add(b.id);assert(!insideBlocked(room,p.x,p.z,.8));
  for(const q of [room.entry,room.exit,room.terminal,...(room.portals||[]),...stationPoints(room)].filter(Boolean))assert(Math.hypot(p.x-q.x,p.z-q.z)>2.25);
  const a=indoorServiceResident(room,{x:p.x+.5,z:p.z+.5},4),r=indoorServiceResident(room,room.entry,5,true);
  assert.equal(a.x,p.x);assert.equal(a.z,p.z);assert.equal(a.gesture,'listen');
  assert.equal(r.gesture,'none');assert.equal(r.seconds,0);
 }
 console.log({residents:count,places:places.size});
 assert(count>100);assert(places.size>=40);
});
test('night gain keeps the original four nearest lights, signs and night bounds',()=>{
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z),out=packArchitecturalLights(r,r.entry),night=packArchitecturalLights(r,r.entry,undefined,new Float32Array(16),{night:1});
  const ref=galleryFixtures(r).map(p=>({...p,score:((p.x-r.entry.x)**2+(p.z-r.entry.z)**2)/Math.sqrt(Math.abs(p.power)||1)})).sort((a,b)=>a.score-b.score).slice(0,4);
  for(let i=0;i<4;i++){const j=i*4,p=ref[i];assert.deepEqual(Array.from(out.slice(j,j+4)),Array.from(new Float32Array(p?[p.x,p.y,p.z,p.power]:[0,0,0,0])));
   assert.deepEqual(Array.from(night.slice(j,j+3)),Array.from(out.slice(j,j+3)));assert(Math.abs(night[j+3]-out[j+3]*1.18)<1e-6);
  }
 }
});
