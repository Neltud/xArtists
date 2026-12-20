// Fixed-step arcade contacts for the local city. Rendering never decides a hit.
import {CAR_RADIUS} from './city-motion.mjs';

const EPS=1e-8, PERSON=.48, BODY=1.15;
export const NPC_RADIUS=1.6;
export const TRAFFIC_IMPACT_COOLDOWN=.4;
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const forward=(car,n)=>({x:car.x+Math.sin(car.heading)*n,z:car.z-Math.cos(car.heading)*n});
export const impactSpeedFactor=condition=>condition<=0?0:condition<35?.44:condition<65?.72:1;

export function sweepDiscs(a0,a1,b0,b1,radius){
 const x=a0.x-b0.x,z=a0.z-b0.z,u=(a1.x-a0.x)-(b1.x-b0.x),v=(a1.z-a0.z)-(b1.z-b0.z);
 const c=x*x+z*z-radius*radius,d=x*u+z*v,n=u*u+v*v;
 if(![c,d,n].every(Number.isFinite)||n<EPS||d>=0)return null;
 const disc=d*d-n*c;
 if(disc<0)return null;
 const time=c<=0?0:(-d-Math.sqrt(disc))/n;
 if(time<0||time>1)return null;
 const nx=x+u*time,nz=z+v*time,length=Math.hypot(nx,nz)||1;
 return {time,normal:{x:nx/length,z:nz/length}};
}

// Three overlapping discs follow the car's visible long body without a wide invisible side wall.
export function carPersonContact(car0,car1,person0,person1){
 let first=null;
 for(const n of [0,1.05,-1.05]){
  const hit=sweepDiscs(person0,person1,forward(car0,n),forward(car1,n),BODY+PERSON);
  if(hit&&(!first||hit.time<first.time))first=hit;
 }
 return first;
}
// Sweep the two moving car centres on the same simulation step.
export function carTrafficContact(car0,car1,npc0,npc1,dt){
 if(!Number.isFinite(dt)||dt<=0)return null;
 const hit=sweepDiscs(car0,car1,npc0,npc1,CAR_RADIUS+NPC_RADIUS);
 if(!hit)return null;
 const relativeSpeed=Math.hypot((car1.x-car0.x)-(npc1.x-npc0.x),(car1.z-car0.z)-(npc1.z-npc0.z))/dt;
 const severity=Math.min(1,relativeSpeed/22);
 return {...hit,relativeSpeed,speedFactor:.5-.3*severity,yieldSeconds:.8+.7*severity};
}
export function firstTrafficContact(car0,car1,before,now,dt){
 let first=null;
 for(let i=0;i<Math.min(before.length,now.length);i++){
  const hit=carTrafficContact(car0,car1,before[i],now[i],dt);
  if(hit&&(!first||hit.time<first.time))first={...hit,index:i};
 }
 return first;
}
export function trafficFeedbackReady(time,last){
 return time-last>=TRAFFIC_IMPACT_COOLDOWN-EPS;
}
export function stopAt(from,to,hit){
 return hit?lerp(from,to,Math.max(0,hit.time-.035)):to;
}
export function impactLoss(kind,speed){
 if(!Number.isFinite(speed)||speed<2.1)return 0;
 return kind==='person'?Math.min(28,Math.round(4+speed*2.7)):Math.min(32,Math.round(2+speed*1.7));
}
export function damageCondition(condition,amount){
 return Math.max(0,Math.min(100,condition-Math.max(0,amount)));
}
export function impactParticles(age,limit=9){
 if(age<0||age>.58)return [];
 return Array.from({length:limit},(_,i)=>{
  const a=i*2.399963,reach=age*(1.9+(i%3)*.65),y=.2+age*(1.6+i%4*.4)-2.5*age*age;
  return {x:Math.cos(a)*reach,z:Math.sin(a)*reach,y:Math.max(.06,y),size:.035+(1-age/.58)*.07};
 });
}
