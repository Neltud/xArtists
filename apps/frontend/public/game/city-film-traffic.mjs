// Independent deterministic, replayable decorative traffic for the film only.
// Reuses the city's real road collider and queue solver, never the live state.
import {createStreetTraffic} from './city-visuals.mjs';
import {blockedVehicle,roads} from './city-map.mjs';
const STEP=.1, END=28, WARMUP=12;
// The finance district's north street is narrow and protected at the Bourse
// entrance. A single scenic car advances along its western, tested clear arc;
// it stops well before the pedestrian approach instead of crossing the door.
const north=roads.find(r=>r.id==='art-north'),[A,B]=north.path.slice(6,8);
const northPoint=x=>({x,z:A[1]+(B[1]-A[1])*(x-A[0])/(B[0]-A[0])});
const financeHeading=Math.atan2(B[0]-A[0],A[1]-B[1]);
const financeCar=t=>{
 const u=Math.min(1,Math.max(0,(t-11)/9)),e=u*u*(3-2*u);
 return {...northPoint(29.2+7*e),heading:financeHeading,id:100,color:[.72,.74,.77],braking:u>.65&&u<1,signal:0};
};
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
  const near=financeCar(seconds);
  if(!blockedVehicle(near.x,near.z,2.2)&&Math.hypot(near.x-actor.x,near.z-actor.z)>=4.5&&Math.hypot(near.x-eye[0],near.z-eye[2])<=72){
   if(vehicles.length>=12)vehicles.sort((a,b)=>Math.hypot(a.x-eye[0],a.z-eye[2])-Math.hypot(b.x-eye[0],b.z-eye[2])).length=11;
   vehicles.push(near);
  }
  return vehicles;
 };
}
