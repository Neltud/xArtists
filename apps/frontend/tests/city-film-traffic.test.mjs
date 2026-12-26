import test from 'node:test';
import assert from 'node:assert/strict';
import {createFilmTraffic} from '../public/game/city-film-traffic.mjs';
import {heistCinematicPose} from '../public/game/city-heist-cinematic.mjs';
import {buildings,blockedVehicle,roads} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
const trading=buildings.find(b=>b.id==='trading'),museum=buildings.find(b=>b.id==='museum'),args={trading,museum,tradingRoom:roomFor(trading,'hall'),museumRoom:roomFor(museum,'hall')};
const pose=t=>heistCinematicPose(t,args);
test('first shot actually crosses the boulevard, reaches original walk join, no ground collider',()=>{
 const a=pose(0),b=pose(8.5),c=pose(18);
 assert(a.eye[1]>=25&&a.eye[2]>30&&a.center[2]>-2);assert(b.eye[2]<-22&&b.eye[1]>=17);assert(c.eye[1]<3);
 assert(Math.hypot(...pose(18-1e-5).eye.map((v,i)=>v-c.eye[i]))<.002);
});
test('all replayed fleet samples follow real roads, independent and deterministic after seeking',()=>{
 const sample=createFilmTraffic(),other=createFilmTraffic();let max=0,moved=0,previous=new Map(),finance=[];
 for(let i=0;i<280;i++){
  const t=i*.1,p=pose(t),cars=sample(t,p.eye,p.actor);max=Math.max(max,cars.length);
  assert(cars.length<=12);assert.equal(new Set(cars.map(c=>c.id)).size,cars.length);
  for(const c of cars){
   assert(!blockedVehicle(c.x,c.z,2.2));assert(Math.hypot(c.x-p.actor.x,c.z-p.actor.z)>=4.5);
   assert(c.color.length===3&&Number.isFinite(c.heading));
   if(c.id===100){const north=roads.find(r=>r.id==='art-north'),[a,b]=north.path.slice(6,8);assert(Math.abs(c.z-(a[1]+(b[1]-a[1])*(c.x-a[0])/(b[0]-a[0])))<1e-8);finance.push(c.x)}
   const a=previous.get(c.id);if(a){const d=Math.hypot(c.x-a.x,c.z-a.z);assert(d<=.521);if(d>.01)moved++}
  }
  previous=new Map(cars.map(c=>[c.id,c]));
 }
 assert(max>=3&&moved>50);assert(Math.min(...finance)<29.3&&Math.max(...finance)>36.1);
 for(const t of [26.789,1.234,15.2,0,9.7]){const p=pose(t);assert.deepEqual(sample(t,p.eye,p.actor),other(t,p.eye,p.actor))}
 const p=pose(1);const mutable=sample(1,p.eye,p.actor);assert(mutable.length);mutable[0].color[0]=99;assert.notEqual(sample(1,p.eye,p.actor)[0].color[0],99);
 for(const t of [28,72,-1,NaN])assert.deepEqual(sample(t,p.eye,p.actor),[]);
 assert.deepEqual(sample(1,[0,NaN,0],p.actor),[]);
});
