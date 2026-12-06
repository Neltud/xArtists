// Deterministic gameplay helpers. No network, wallet, payments or authoritative state.
import {bounds,blocked,move} from './city-map.mjs';
export const CAR_RADIUS=2.2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const approach=(a,b,max)=>a+clamp(b-a,-max,max);
export function drive(car,throttle,steer,brake,dt){
 dt=clamp(Number.isFinite(dt)?dt:0,0,.05);
 throttle=clamp(Number.isFinite(throttle)?throttle:0,-1,1);
 steer=clamp(Number.isFinite(steer)?steer:0,-1,1);
 const desired=brake?0:throttle>=0?throttle*22:throttle*7;
 let speed=approach(car.speed,desired,(brake?28:throttle?9:4)*dt);
 let heading=car.heading;
 if(Math.abs(speed)>.12)heading+=steer*Math.sign(speed)*(1.7-.85*Math.min(1,Math.abs(speed)/22))*dt;
 heading=Math.atan2(Math.sin(heading),Math.cos(heading));
 const dx=Math.sin(heading)*speed*dt,dz=-Math.cos(heading)*speed*dt;
 const p=move(car,dx,dz,CAR_RADIUS);
 if(Math.hypot(p.x-car.x-dx,p.z-car.z-dz)>.001)speed=0;
 return {...p,speed,heading};
}
export function readCheckpoint(raw){
 const fallback={player:{x:0,z:0},car:{x:5,z:0,heading:Math.PI/2,speed:0},yaw:.65};
 try{
  const c=JSON.parse(raw);
  if(!c||!c.player||!c.car)return fallback;
  const valid=(p,r)=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&!blocked(p.x,p.z,r);
  if(!valid(c.player,.65)||!valid(c.car,CAR_RADIUS))return fallback;
  return {player:{x:c.player.x,z:c.player.z},car:{x:c.car.x,z:c.car.z,heading:Number.isFinite(c.car.heading)?Math.atan2(Math.sin(c.car.heading),Math.cos(c.car.heading)):Math.PI/2,speed:0},yaw:Number.isFinite(c.yaw)?Math.atan2(Math.sin(c.yaw),Math.cos(c.yaw)):.65};
 }catch{return fallback}
}
export function segmentClear(a,b,r=.75){
 const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.5));
 for(let i=0;i<=n;i++){const t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r))return false}
 return true;
}
// Grid route, cardinal edges, collision-tested endpoints. Cached static walkability.
const step=2, x0=bounds.minX+2,z0=bounds.minZ+2,NX=Math.floor((bounds.maxX-2-x0)/step)+1,NZ=Math.floor((bounds.maxZ-2-z0)/step)+1;
const pos=i=>({x:x0+(i%NX)*step,z:z0+Math.floor(i/NX)*step});
const grids=new Map();
function grid(r){
 if(grids.has(r))return grids.get(r);
 const g=Uint8Array.from({length:NX*NZ},(_,i)=>{const p=pos(i);return blocked(p.x,p.z,r)?0:1});
 grids.set(r,g);return g;
}
function snap(p,g,r){
 const x=Math.round((p.x-x0)/step),z=Math.round((p.z-z0)/step);
 let best=-1,dist=Infinity;
 for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
  const a=x+dx,b=z+dz;if(a<0||b<0||a>=NX||b>=NZ)continue;
  const i=b*NX+a;if(!g[i])continue;
  const q=pos(i),d=Math.hypot(p.x-q.x,p.z-q.z);
  if(d<dist&&segmentClear(p,q,r)){best=i;dist=d}
 }
 return best;
}
export function findRoute(start,goal,vehicle=false){
 const r=vehicle?CAR_RADIUS:.75;
 if(![start.x,start.z,goal.x,goal.z].every(Number.isFinite)||blocked(start.x,start.z,r)||blocked(goal.x,goal.z,r))return [];
 if(segmentClear(start,goal,r))return [{...start},{...goal}];
 const g=grid(r),s=snap(start,g,r),t=snap(goal,g,r);if(s<0||t<0)return [];
 const prev=new Int32Array(g.length).fill(-1),q=new Int32Array(g.length);let head=0,tail=0;q[tail++]=s;prev[s]=s;
 while(head<tail&&prev[t]<0){const u=q[head++],x=u%NX,z=Math.floor(u/NX);
  for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){if(a<0||b<0||a>=NX||b>=NZ)continue;const v=b*NX+a;if(!g[v]||prev[v]>=0||!segmentClear(pos(u),pos(v),r))continue;prev[v]=u;q[tail++]=v}
 }
 if(prev[t]<0)return [];
 const path=[{...goal}];for(let i=t;i!==s;i=prev[i])path.push(pos(i));path.push(pos(s),{...start});path.reverse();
 // Simplify conservatively, without changing collision clearance.
 const result=[path[0]];let i=0;
 while(i<path.length-1){let j=Math.min(i+24,path.length-1);while(j>i+1&&!segmentClear(path[i],path[j],r))j--;result.push(path[j]);i=j}
 return result;
}
export function routeLength(path){return path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.z-path[i].z),0)}

/** Camera-relative direction to the next safe segment; no straight-line shortcut through walls. */
export function navigationCue(player,route,yaw,vehicle=false){
 if(!player||![player.x,player.z,yaw].every(Number.isFinite)||!Array.isArray(route)||route.length<2)return null
 const radius=vehicle?CAR_RADIUS:.75
 const next=route.slice(1).find(p=>Math.hypot(p.x-player.x,p.z-player.z)>1.3)
 if(!next||!segmentClear(player,next,radius))return null
 const dx=next.x-player.x,dz=next.z-player.z
 const angle=Math.atan2(Math.sin(Math.atan2(dx,-dz)+yaw),Math.cos(Math.atan2(dx,-dz)+yaw))
 const sector=(Math.round(angle/(Math.PI/4))+8)%8
 return {direction:['↑','↗','→','↘','↓','↙','←','↖'][sector],distance:Math.round(Math.hypot(dx,dz))}
}
