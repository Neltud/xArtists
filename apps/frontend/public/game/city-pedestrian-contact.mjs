// Local, non-violent body separation. Positions come from the same resident
// poses used by the renderer; no damage, rewards, or network state.
export const PEDESTRIAN_CLEARANCE=.72;
const EPS=1e-6,RECOVERY_STEP=.06;
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(p,dx,dz)=>({x:p.x+dx,z:p.z+dz});
function firstHit(from,to,people){
 const dx=to.x-from.x,dz=to.z-from.z,n=dx*dx+dz*dz;
 if(n<EPS*EPS)return null;let first=null;
 for(const p of people){
  const x=from.x-p.x,z=from.z-p.z,actual=Math.hypot(x,z);
  // A saved/approaching resident can begin overlapped. Permit escape, not
  // a deeper overlap. Exact coincident centres are handled by recovery.
  const radius=Math.min(PEDESTRIAN_CLEARANCE,actual),c=x*x+z*z-radius*radius,d=x*dx+z*dz;
  if(d>=-EPS)continue;
  const disc=d*d-n*c;if(disc<0)continue;
  const t=Math.max(0,(-d-Math.sqrt(disc))/n);if(t>1||first&&t>=first.t)continue;
  const nx=x+dx*t,nz=z+dz*t,len=Math.hypot(nx,nz);
  if(len>EPS)first={t,x:nx/len,z:nz/len};
 }
 return first;
}
function recover(from,people,blocked,dx,dz){
 const overlapping=people.filter(p=>distance(from,p)<PEDESTRIAN_CLEARANCE-EPS);
 if(!overlapping.length)return from;
 const nearest=overlapping.reduce((a,b)=>distance(from,a)<distance(from,b)?a:b);
 const initial=distance(from,nearest);
 const angle=initial>EPS?Math.atan2(from.z-nearest.z,from.x-nearest.x):Math.atan2(dz,dx);
 const amount=Math.min(RECOVERY_STEP,PEDESTRIAN_CLEARANCE-initial+EPS);
 let best=from,score=initial;
 for(let i=0;i<16;i++){
  const a=angle+i*Math.PI/8,q=point(from,Math.cos(a)*amount,Math.sin(a)*amount);
  if(blocked(q.x,q.z)||blocked((q.x+from.x)/2,(q.z+from.z)/2))continue;
  if(people.some(p=>distance(q,p)<Math.min(PEDESTRIAN_CLEARANCE,distance(from,p))-EPS))continue;
  const d=Math.min(...overlapping.map(p=>distance(q,p)));
  if(d>score+EPS){best=q;score=d}
 }
 return best;
}
function stop(from,to,hit){
 if(!hit)return to;
 const d=distance(from,to),t=Math.max(0,hit.t-EPS/Math.max(EPS,d));
 return point(from,(to.x-from.x)*t,(to.z-from.z)*t);
}
export function avoidCitizenBodies(from,to,citizens,worldBlocked=()=>false){
 if(!valid(from)||!valid(to))return from;
 const dx=to.x-from.x,dz=to.z-from.z,reach=Math.hypot(dx,dz)+PEDESTRIAN_CLEARANCE+RECOVERY_STEP;
 const people=Array.isArray(citizens)?citizens.filter(p=>valid(p)&&distance(from,p)<=reach):[];
 if(!people.length)return to;
 const start=recover(from,people,worldBlocked,dx,dz),target=point(start,dx,dz),hit=firstHit(start,target,people);
 if(!hit){
  // The caller handles the authored door/room movement; only recovery may
  // add a displacement, and it may not move through a wall.
  if(start!==from&&worldBlocked(target.x,target.z))return start;
  return target;
 }
 const safe=stop(start,target,hit),rx=target.x-safe.x,rz=target.z-safe.z,normal=Math.min(0,rx*hit.x+rz*hit.z);
 const tangent=point(safe,rx-normal*hit.x,rz-normal*hit.z);
 const slide=stop(safe,tangent,firstHit(safe,tangent,people));
 if(worldBlocked(slide.x,slide.z)||worldBlocked((slide.x+safe.x)/2,(slide.z+safe.z)/2))return safe;
 return slide;
}
