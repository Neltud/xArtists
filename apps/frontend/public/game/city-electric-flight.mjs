// Fictional local game mode, no real-world automotive or aviation capability.
// Keep vehicle footprints on the existing wide-road corridor and never let
// horizontal flight bypass doors, buildings, pedestrian territories or limits.
import {CAR_RADIUS} from './city-motion.mjs';
export const ELECTRIC_HOVER_HEIGHT=5.0,ELECTRIC_CROSSING_HEIGHT=3.0;
const R=CAR_RADIUS+.25,MAX_SPEED=10,RISE=2.1,DESCENT=1.65;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const approach=(a,b,s)=>a+clamp(b-a,-s,s);
export const electricGround=()=>({phase:'ground',height:0,notice:''});
export const electricInFlight=s=>s?.phase==='climb'||s?.phase==='cruise'||s?.phase==='landing';
export function electricFlightCorridor(roads,blocked,ground=()=>0){
 const sections=roads.filter(r=>r.type==='avenue'&&r.width/2>R).flatMap(r=>r.path.slice(1).map((b,i)=>{
  const a=r.path[i],dx=b[0]-a[0],dz=b[1]-a[1];return {a,dx,dz,limit:r.width/2-R,len:dx*dx+dz*dz};
 }).filter(s=>s.len>0));
 return p=>{
  if(!finite(p)||blocked(p.x,p.z,R))return false;
  const y=ground(p);if(!Number.isFinite(y)||Math.abs(y)>.035)return false;
  return sections.some(({a,dx,dz,limit,len})=>{
   const t=clamp(((p.x-a[0])*dx+(p.z-a[1])*dz)/len,0,1);
   return Math.hypot(p.x-a[0]-dx*t,p.z-a[1]-dz*t)<=limit;
  });
 };
}
export function electricFlightLandingClear(p,traffic,residents){
 return finite(p)&&Array.isArray(traffic)&&Array.isArray(residents)&&
  traffic.every(v=>finite(v)&&Math.hypot(v.x-p.x,v.z-p.z)>5.8)&&
  residents.every(v=>finite(v)&&Math.hypot(v.x-p.x,v.z-p.z)>3.3);
}
export function electricFlightSweep(a,b,clear){
 if(!finite(a)||!finite(b)||!clear(a))return false;
 const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.20));
 for(let i=1;i<=n;i++)if(!clear({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}))return false;
 return true;
}
export function electricFlightToggle(state,car,clear,landingClear){
 if(!finite(car)||!Number.isFinite(car.speed))return state;
 if(state.phase==='landing')return {...state,phase:'climb',notice:''};
 if(Math.abs(car.speed)>.8)return {...state,notice:'Freine avant de changer de mode'};
 if(!clear(car))return {...state,notice:'Rejoins une grande avenue dégagée'};
 if(!landingClear(car))return {...state,notice:'Sol occupé, attends une zone libre'};
 if(state.phase==='ground')return {phase:'climb',height:0,notice:''};
 if(state.phase==='climb'||state.phase==='cruise')return {...state,phase:'landing',notice:''};
 return state;
}
export function stepElectricFlight(state,car,dt,{throttle=0,steer=0,brake=false,clear,landingClear}){
 const s={...state},v={...car};
 if(!electricInFlight(s)||!finite(v)||!Number.isFinite(v.heading)||!Number.isFinite(v.speed)||!Number.isFinite(s.height)||!Number.isFinite(dt)||dt<=0)return {state:s,car:v};
 dt=clamp(dt,0,.05);
 if(s.phase==='landing'&&(!clear(v)||!landingClear(v))){
  s.phase='climb';s.notice='Sol occupé, remontée de sécurité';
 }
 if(s.phase==='climb'){
  v.speed=0;s.height=Math.min(ELECTRIC_HOVER_HEIGHT,s.height+RISE*dt);
  if(s.height===ELECTRIC_HOVER_HEIGHT)s.phase='cruise';
 }else if(s.phase==='landing'){
  v.speed=0;s.height=Math.max(0,s.height-DESCENT*dt);
  if(s.height===0)Object.assign(s,electricGround());
 }else{
  s.height=ELECTRIC_HOVER_HEIGHT;
  const turn=Number.isFinite(steer)?clamp(steer,-1,1):0, thrust=Number.isFinite(throttle)?clamp(throttle,-1,1):0;
  v.heading=Math.atan2(Math.sin(v.heading+turn*1.35*dt),Math.cos(v.heading+turn*1.35*dt));
  v.speed=approach(v.speed,brake?0:thrust*(thrust<0?4.5:MAX_SPEED),(brake?21:8)*dt);
  const next={x:v.x+Math.sin(v.heading)*v.speed*dt,z:v.z-Math.cos(v.heading)*v.speed*dt};
  if(electricFlightSweep(v,next,clear)){
   Object.assign(v,next);
   if(s.notice!=='Sol occupé, remontée de sécurité')s.notice='';
  }else{v.speed=0;s.notice='Limite du couloir aérien · tourne pour revenir';}
 }
 v.braking=!!brake||s.phase!=='cruise';v.signal=0;
 return {state:s,car:v};
}
// Raise only vertices emitted for the player's car. Normals stay invariant
// under this translation; no NPC mesh or static geometry is touched.
export function elevateElectricMesh(mesh,start,height){
 if(!Number.isFinite(height)||height<=0)return;
 for(let i=start+1;i<mesh.p.length;i+=3)mesh.p[i]+=height;
}
