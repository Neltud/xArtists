// Fixed-step arcade contacts for the local city. Rendering never decides a hit.
import {CAR_RADIUS} from './city-motion.mjs';
import {slideMove} from './city-collision.mjs';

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
// A parked car is a continuous oriented capsule (no gaps between body discs).
const PARKED_HALF_LENGTH=1.05, WALK_RADIUS=.65;
function parkedAxle(car,x,z){
 const fx=Math.sin(car.heading),fz=-Math.cos(car.heading);
 const n=Math.max(-PARKED_HALF_LENGTH,Math.min(PARKED_HALF_LENGTH,(x-car.x)*fx+(z-car.z)*fz));
 return {x:x-car.x-fx*n,z:z-car.z-fz*n};
}
export function parkedCarDistance(car,x,z){
 const v=parkedAxle(car,x,z);
 return Math.hypot(v.x,v.z);
}
export function parkedCarBlocked(car,x,z,r=WALK_RADIUS){
 return parkedCarDistance(car,x,z)<BODY+r;
}
export function walkAroundParkedCar(from,dx,dz,car,worldBlocked){
 let p={x:from.x,z:from.z};
 const radius=BODY+WALK_RADIUS;
 let distance=parkedCarDistance(car,p.x,p.z);
 // Recover a saved/returned avatar already overlapping the mesh, at most
 // a quarter metre per simulation step, while respecting the world colliders.
 if(distance<radius){
  const v=parkedAxle(car,p.x,p.z);
  const a=distance>EPS?Math.atan2(v.z,v.x):car.heading;
  const amount=Math.min(.25,radius-distance+.001),minimum=distance;
  let best=p;
  const along=q=>Math.abs((q.x-car.x)*Math.sin(car.heading)-(q.z-car.z)*Math.cos(car.heading));
  let progress=along(p);
  for(let i=0;i<16;i++){
   const angle=a+i*Math.PI/8;
   const candidate=slideMove(p,Math.cos(angle)*amount,Math.sin(angle)*amount,
    (x,z)=>worldBlocked(x,z)||parkedCarDistance(car,x,z)<minimum-EPS);
   const d=parkedCarDistance(car,candidate.x,candidate.z);
   // If a wall blocks the outward normal, follow the axle toward an end
   // at equal clearance until the pedestrian can move outward again.
   const axial=along(candidate);
   if(d>distance+EPS||Math.abs(d-distance)<=EPS&&axial>progress+EPS){
    distance=d;progress=axial;best=candidate;
   }
  }
  p=best;
 }
 const minimum=Math.min(radius,distance);
 return slideMove(p,dx,dz,(x,z)=>worldBlocked(x,z)||parkedCarDistance(car,x,z)<minimum-EPS);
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
export function impactParticles(age,limit=9,severity=1){
 if(!Number.isFinite(age)||age<0||age>.58)return [];
 const strength=Math.max(.15,Math.min(1,Number.isFinite(severity)?severity:0));
 const count=Math.max(0,Math.min(12,Math.ceil(Math.min(12,Number.isFinite(limit)?Math.max(0,limit):0)*strength)));
 return Array.from({length:count},(_,i)=>{
  const a=i*2.399963,reach=age*(1.9+(i%3)*.65)*strength,y=.2+age*(1.6+i%4*.4)*strength-2.5*age*age;
  return {x:Math.cos(a)*reach,z:Math.sin(a)*reach,y:Math.max(.06,y),size:.035+(1-age/.58)*.07};
 });
}
