import test from 'node:test';import assert from 'node:assert/strict';
import {createStreetCrowd,museumAudience} from '../public/game/city-crowd.mjs';import {streetPopulation} from '../public/game/city-life.mjs';import {blocked,buildings} from '../public/game/city-map.mjs';import {gatheringResidents} from '../public/game/city-street-gatherings.mjs';import {stadiumFans} from '../public/game/city-stadium-place.mjs';
const step=1/30,angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
test('real authored street paths walk facing accepted motion, maintain smooth turns and real travel',()=>{
 const museum=buildings.find(b=>b.id==='museum'),venue=buildings.find(b=>b.id==='venues'),c=createStreetCrowd();let prev=new Map(),moving=0,backward=0,ghost=0,total=0;
 for(let i=0;i<1800;i++){
  const t=i*step,people=c.sample(t,[...streetPopulation(t),...museumAudience(museum.door,t,blocked),...gatheringResidents(t,blocked),...stadiumFans(venue,t,blocked)],{blocked});
  for(const p of people){const old=prev.get(p.id);if(!old)continue;const dx=p.x-old.x,dz=p.z-old.z,d=Math.hypot(dx,dz);total+=d;
   assert(d<=1.75*step+1e-8,`${p.id}: jump ${d}`);assert(angle(p.facing,old.facing)<=5*step+1e-8,`${p.id}: turn`);assert(!blocked(p.x,p.z,.40),p.id);
   if(p.moving&&d<.001)ghost++;if(d>.008){moving++;if((Math.sin(p.facing)*dx+Math.cos(p.facing)*dz)/d<-.5)backward++;}
  }prev=new Map(people.map(p=>[p.id,p]));
 }
 assert(moving>40000&&total>900,'real residents are not frozen');assert(backward/moving<.005,`${backward}/${moving} backward samples`);assert.equal(ghost,0);
});
test('blocked resident stops gait, then catches up on the same route without snapping or crossing a player',()=>{
 const c=createStreetCrowd();let previous=null,ghost=0,stopped=0,final=null;
 for(let i=0;i<=300;i++){const t=i*step,base={id:'citizen-test',x:0,z:4-t,facing:0,moving:true,speed:.55},r=c.sample(t,[base],{pedestrian:t<6?{x:0,z:0}:null})[0];
  if(previous){const d=Math.hypot(r.x-previous.x,r.z-previous.z);assert(d<=1.75*step+1e-8);if(d<.001){if(r.moving)ghost++;else stopped++;}}
  if(t<6)assert(Math.hypot(r.x,r.z)>=.72-1e-6);previous=r;final=r;
 }
 assert(stopped>60);assert.equal(ghost,0);assert(final.z<-5.8,'resident resumes route after release');assert(angle(final.facing,Math.PI)<.01,'north-facing mesh');
});
test('repeated or slightly older time reads cannot reverse the shared crowd pose',()=>{
 const c=createStreetCrowd(),p={id:'citizen-test',x:3,z:0,facing:0,moving:true,speed:.55};const a=c.sample(2,[p]);const b=c.sample(2+step,[{...p,z:-step}]);assert.notStrictEqual(a,b);assert.strictEqual(c.sample(2,[p]),b);assert.strictEqual(c.sample(2+step,[p]),b);
});
