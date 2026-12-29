import {personality,locomotion,progress,progressRate} from './city-social.mjs';
// Seeded local intentions on actual authored pedestrian space. The crowd
// model still owns accepted movement and collision; this only supplies goals.
// No randomness from wall time, external AI, network, or graphics tier.
import {blocked,cityEntrances,roads,freeParcels} from './city-map.mjs';
import {neighborhoodSites} from './city-neighborhood-sites.mjs';
import {residentGoalSites} from './city-resident-goals.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(t,n)=>((t%n)+n)%n;
const finite=t=>Number.isFinite(t)?t:0;
const TAU=Math.PI*2;
function seedFor(id){
 let s=2166136261;
 for(const c of String(id))s=Math.imul(s^c.charCodeAt(0),16777619)>>>0;
 return s||1;
}
function rng(id){
 let s=seedFor(id);
 return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pointSegment=(p,a,b)=>{
 const dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz,t=d?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/d,0,1):0;
 return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);
};
const segments=roads.flatMap(r=>r.path.slice(1).map((b,i)=>({a:{x:r.path[i][0],z:r.path[i][1]},b:{x:b[0],z:b[1]},half:r.width/2+.63})));
const localProfiles=neighborhoodSites.map(([place,x,z,dx,dz],i)=>({id:'local-'+i,place,x,z,dx,dz}));
let plots;
export const LOCAL_MAX_WALK=.50,LOCAL_MAX_GOAL_RANGE=2.2;
const plans=new Map();
export function verifyLocalGoalSites(p){
 // Pre-filter once per resident, and keep only bounded, verified straight
 // walking segments. No all-city pathfinding on each fixed simulation step.
 const range=LOCAL_MAX_GOAL_RANGE+.1,neighbors=localProfiles.filter(q=>q.id!==p.id&&distance(p,q)<range+2.25);
 const nearbyRoads=segments.filter(l=>pointSegment(p,l.a,l.b)<range+l.half);
 const nearbyDoors=cityEntrances.filter(b=>distance(p,b.door)<range+3.3);
 const nearbyPlots=(plots??=freeParcels()).filter(q=>p.x>=q.rect[0]-range-.59&&p.x<=q.rect[2]+range+.59&&p.z>=q.rect[1]-range-.59&&p.z<=q.rect[3]+range+.59);
 const valid=q=>!blocked(q.x,q.z,.44)&&nearbyRoads.every(l=>pointSegment(q,l.a,l.b)>=l.half)&&
  nearbyDoors.every(b=>distance(q,b.door)>=3.19)&&nearbyPlots.every(v=>q.x<v.rect[0]-.59||q.x>v.rect[2]+.59||q.z<v.rect[1]-.59||q.z>v.rect[3]+.59)&&
  // Preserve other residents' authored patrol spaces and disjoint local
  // ownership near paired anchors. Dynamic crowd separation remains final.
  neighbors.every(n=>pointSegment(q,{x:n.x-n.dx,z:n.z-n.dz},{x:n.x+n.dx,z:n.z+n.dz})>=1.12&&distance(q,n)>=distance(q,p)+.84);
 const safe=q=>{
  const d=distance(p,q),steps=Math.ceil(d/.12);
  for(let i=0;i<=steps;i++){const f=steps?i/steps:0;if(!valid({x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f}))return false;}
  return true;
 };
 const angle=Math.atan2(p.dz,p.dx),candidates=[];
 // eight real directions, longest safe distance selected within local zone.
 // Short paths and authored endpoints remain available in tight promenades.
 for(let i=0;i<8;i++){
  const a=angle+i*TAU/8;
  for(const d of [2.2,1.55,1.0,.6]){
   const q={x:p.x+Math.cos(a)*d,z:p.z+Math.sin(a)*d};
   if(safe(q)){candidates.push(q);break;}
  }
 }
 for(const sign of [-1,1]){
  const q={x:p.x+p.dx*sign,z:p.z+p.dz*sign};
  if(safe(q)&&!candidates.some(v=>distance(v,q)<.08))candidates.push(q);
 }
 return candidates;
}
const heading=(a,b)=>Math.atan2(b.x-a.x,-(b.z-a.z)); // legacy path heading
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(t,0,1);
const smooth=u=>u*u*(3-2*u);
function localPlan(p){
 if(plans.has(p.id))return plans.get(p.id);
 // Authored, recomputed-by-test goal data avoids doing whole-map geometry
 // queries on a rendering frame when a district first comes into view.
 // If an anchor is changed, use the same bounded verifier as fallback.
 const row=residentGoalSites[Number(String(p.id).slice(6))];
 const goals=row&&row[0]===p.x&&row[1]===p.z&&row[2]===p.dx&&row[3]===p.dz
  ?row[4].map(([x,z])=>({x,z})):verifyLocalGoalSites(p);
 const traits=personality(p.id),{kind,pace}=locomotion(p);
 const maxRate={walk:1.5,bound:1.875,swim:1.71,glide:2}[kind];
 const random=rng(p.id+'-local-intention-v1'),legs=[];
 let total=0,last=-1,previousHeading=p.phase||0;
 // Every trip starts/ends at the same authored promenade anchor; pauses and
 // a different next destination break the previous synchronous sine patrol.
 for(let i=0;i<12&&goals.length;i++){
  let index=Math.floor(random()*goals.length);
  if(index===last&&goals.length>1)index=(index+1+Math.floor(random()*(goals.length-1)))%goals.length;
  last=index;
  const goal=goals[index],d=distance(p,goal),peak=Math.min(.5,.37+.07*random()+.055*traits.energy+.12*(pace-1)),travel=Math.max(1.6,maxRate*d/peak);
  const out=heading(p,goal),back=heading(goal,p),pause=.95+random()*3.2+.6*traits.patience,rest=1.6+random()*5.2+traits.curiosity;
  for(const phase of [
   {kind:'pause',a:p,b:p,duration:pause,from:previousHeading,to:out,gesture:i%3===0||traits.sociability<.25?'observe':'listen'},
   {kind:'walk',a:p,b:goal,duration:travel,from:out,to:out,gesture:'none'},
   {kind:'pause',a:goal,b:goal,duration:rest,from:out,to:back,gesture:i%3===1?'sketch':'observe'},
   {kind:'walk',a:goal,b:p,duration:travel,from:back,to:back,gesture:'none'}
  ]){legs.push({...phase,start:total,end:total+phase.duration,goal:index});total+=phase.duration;}
  previousHeading=back;
 }
 // Close the heading loop too, without a sudden spin at cycle wrap.
 if(legs.length)legs[0].from=previousHeading;
 const plan={kind,goals,legs,total,offset:random()*total};
 plans.set(p.id,plan);return plan;
}
export function localGoalPose(p,seconds){
 const plan=localPlan(p);
 if(!plan.total)return {x:p.x,z:p.z,moving:false,speed:0,facing:p.phase||0,gesture:'observe',intention:'pause'};
 const t=wrap(finite(seconds)+plan.offset,plan.total),leg=plan.legs.find(l=>t<l.end)??plan.legs.at(-1),u=clamp((t-leg.start)/leg.duration,0,1);
 const f=leg.kind==='walk'?progress(plan.kind,u):0,d=distance(leg.a,leg.b),speed=leg.kind==='walk'?progressRate(plan.kind,u)*d/leg.duration:0;
 return {x:leg.a.x+(leg.b.x-leg.a.x)*f,z:leg.a.z+(leg.b.z-leg.a.z)*f,moving:speed>.045,
  speed:speed>.045?speed:0,facing:turn(leg.from,leg.to,smooth(u)),gesture:speed>.045?'none':leg.gesture==='none'?'observe':leg.gesture,
  intention:leg.kind,goal:leg.goal};
}
// Expose only immutable diagnostics from the same validated plan for tests.
export function localGoalSummary(p){
 const plan=localPlan(p);
 return {goals:plan.goals.map(q=>({...q})),cycle:plan.total,pauses:plan.legs.filter(l=>l.kind==='pause').map(l=>l.duration),maxRange:LOCAL_MAX_GOAL_RANGE};
}
// Existing canonical city journeys keep their destinations and real route;
// vary each departure and arrival pause and pace over six visits.
export function journeyTiming(id,length,baseSpeed,baseDwell){
 const random=rng(id+'-journey-timing-v1'),legs=[];let total=0;
 for(let i=0;i<6;i++)for(const reverse of [false,true]){
  const dwell=baseDwell*(.72+.65*random()),speed=clamp(baseSpeed*(.92+.10*random()),.65,1.30);
  const ramp=Math.min(.85,length/Math.max(.001,speed)*.25),travel=length/speed+ramp;
  for(const leg of [{moving:false,reverse,duration:dwell,speed:0,ramp:0},{moving:true,reverse,duration:travel,speed,ramp}]){
   legs.push({...leg,start:total,end:total+leg.duration});total+=leg.duration;
  }
 }
 return {legs,total};
}
export function journeyPose(timing,seconds,offset=0,length){
 if(!timing.total)return {distance:0,moving:false,travelling:false,reverse:false,pace:0};
 const t=wrap(finite(seconds)+offset,timing.total),leg=timing.legs.find(l=>t<l.end)??timing.legs.at(-1);
 if(!leg.moving)return {distance:0,moving:false,travelling:false,reverse:leg.reverse,pace:0};
 const x=clamp(t-leg.start,0,leg.duration),r=leg.ramp,v=leg.speed,end=leg.duration;
 let d=x*v-r*v*.5,pace=v;
 if(x<r){d=.5*v*x*x/Math.max(.001,r);pace=v*x/Math.max(.001,r);}
 else if(x>end-r){const remaining=end-x;d=length-.5*v*remaining*remaining/Math.max(.001,r);pace=v*remaining/Math.max(.001,r);}
 return {distance:clamp(d,0,length),moving:pace>.035,travelling:true,reverse:leg.reverse,pace:pace>.035?pace:0};
}
