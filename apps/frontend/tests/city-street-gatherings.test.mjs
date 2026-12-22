import test from 'node:test';
import assert from 'node:assert/strict';
import {blocked,blockedVehicle,roads,buildings} from '../public/game/city-map.mjs';
import {addStreetGatherings,gatheringResidents,streetGatherings,streetGatheringDialogue} from '../public/game/city-street-gatherings.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
const offset=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz)));
 return Math.hypot(p.x-(a[0]+t*dx),p.z-(a[1]+t*dz));
};
test('four street circles are outside carriageways: 12 reachable social actors stay clear of solid planters',()=>{
 for(const s of streetGatherings){
  assert(blocked(s.x,s.z,.65));
  assert(blockedVehicle(s.x,s.z,2.2));
  assert(buildings.some(b=>b.id===s.destination));
  for(const r of roads)for(let i=1;i<r.path.length;i++){
   assert(offset(s,r.path[i-1],r.path[i])> r.width/2+1.05,r.id+' versus '+s.id);
  }
 }
 for(let time=0;time<48;time+=.5){
  const crowd=gatheringResidents(time,blocked);
  assert.equal(crowd.length,12);
  for(const p of crowd){
   assert(!blocked(p.x,p.z,.65));
   for(const r of roads)for(let i=1;i<r.path.length;i++){
    assert(offset(p,r.path[i-1],r.path[i])>r.width/2,r.id+' versus '+p.id);
   }
  }
 }
});
test('sessions are deterministic; arrivals move continuously and dialogue describes actual gestures',()=>{
 const at=t=>gatheringResidents(t,blocked);
 assert.deepEqual(at(-1),at(47));
 const ds=new Set(),gestures=new Set();
 for(let time=0;time<48;time+=.25){
  const a=at(time),b=at(time+.25);
  for(const [i,p] of a.entries()){
   assert(Math.hypot(p.x-b[i].x,p.z-b[i].z)<.14);gestures.add(p.gesture);
   const d=streetGatheringDialogue(p);assert.equal(d.destination,p.destination);ds.add(d.text);
  }
 }
 assert(gestures.has('talk')&&gestures.has('none')&&gestures.has('observe')&&gestures.has('sketch'));
 assert(ds.size>=5);
});
test('static curved geometry fits a small, bounded browser budget',()=>{
 let faces=0;
 addStreetGatherings({prism(x,y,z,r,h,c,n,R){assert([x,y,z,r,h,...c,n,R??r].every(Number.isFinite));faces+=3*n}},materialColor);
 assert(faces>500&&faces<1800);
});
