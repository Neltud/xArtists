// Independent deterministic, replayable decorative traffic for the film only.
// Reuses the city's real road collider and queue solver, never the live state.
import {createStreetTraffic} from './city-visuals.mjs';
import {blockedVehicle} from './city-map.mjs';
const STEP=.1, END=28, WARMUP=12;
const angle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export function createFilmTraffic(){
 const sim=createStreetTraffic(),frames=[];
 let tick=0;
 const advance=()=>{sim.step(tick*STEP,STEP,'normal');const values=sim.current.map(c=>({...c,color:[...c.color],braking:sim.braking(c.id),signal:sim.signal(c.id)}));frames.push(values);tick++;};
 return function sample(seconds,eye,actor){
  if(!Number.isFinite(seconds)||seconds<0||seconds>=END||!Array.isArray(eye)||!eye.every(Number.isFinite)||!actor||![actor.x,actor.z].every(Number.isFinite))return [];
  const index=(seconds+WARMUP)/STEP,i=Math.floor(index),u=index-i;
  while(frames.length<=i+1)advance();
  const next=new Map(frames[i+1].map(c=>[c.id,c]));
  const vehicles=[];
  for(const a of frames[i]){
   const b=next.get(a.id);
   if(!b)continue;
   const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;
   if(blockedVehicle(x,z,2.2)||Math.hypot(x-actor.x,z-actor.z)<4.5||Math.hypot(x-eye[0],z-eye[2])>72)continue;
   vehicles.push({...a,color:[...a.color],x,z,heading:angle(a.heading,b.heading,u)});
  }
  return vehicles;
 };
}
