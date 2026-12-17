// Two-level museum stair pilot. The corridor plan uses a dedicated connector
// scene with doorway-local rebasing; height changes only by walking the stairs.
import {roomFor} from './city-rooms.mjs';
import {materialColor} from './city-luxury.mjs';
export const STAIR_PILOT='museum';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function stairPlan(building){
 if(building?.id!==STAIR_PILOT)return null;
 const hall=roomFor(building,'hall'),upper=roomFor(building,'upper'),portal=hall.portals.find(p=>p.to==='upper');
 const corridor=hall.architecture==='museum-corridor',front=corridor?0:hall.depth/2,lowerX=corridor?0:portal.x;
 const rise=4.8,steps=28,tread=.32,start=corridor?3:hall.width/2+1,end=start+steps*tread,upperX=corridor?end+3:end+upper.width/2+1.5,upperZ=(hall.depth-upper.depth)/2;
 const vestibules=[{x:lowerX,z:front-2.3,zone:'hall'},{x:upperX,z:front-2.3,zone:'upper'}];
 // One union of walkable floor rectangles; no artificial wall at rectangle seams.
 const rects=[
  [lowerX-1.42,front-3.85,lowerX+1.42,front+3.45],
  [lowerX-1.42,front+.10,start,front+3.45],
  [start,front+.10,end,front+3.45],
  [end,front+.10,upperX+1.42,front+3.45],
  [upperX-1.42,front-3.85,upperX+1.42,front+3.45]
 ];
 const offsets=corridor?{hall:[-portal.x,0,front-2.3-portal.z],upper:[upperX-upper.entry.x,rise,front-2.3-upper.entry.z]}:null;
 return {hall,upper,front,start,end,upperX,upperZ,rise,steps,tread,vestibules,rects,offsets};
}
export function roomOffset(plan,zone){
 return plan.offsets?.[zone]??(zone==='upper'?[plan.upperX,plan.rise,plan.upperZ]:[0,0,0]);
}
export function stairWorld(plan,zone,p){
 const [x,y,z]=roomOffset(plan,zone);return {x:p.x+x,z:p.z+z,y};
}
export function stairLocal(plan,zone,p){
 const [x,,z]=roomOffset(plan,zone);return {x:p.x-x,z:p.z-z};
}
const inside=(r,x,z)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3];
export function stairWalkable(plan,x,z,r=.48){
 if(!plan||![x,z,r].every(Number.isFinite)||r<0)return false;
 const contains=(x,z)=>plan.rects.some(a=>inside(a,x,z));
 if(!contains(x,z))return false;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!contains(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
 // Frame opening is 2.64 m; keep the player clear of the arch posts.
 if(Math.abs(z-(plan.front-.16))<.18+r){
  const v=plan.vestibules.find(v=>Math.abs(x-v.x)<1.5);
  if(v&&Math.abs(x-v.x)>1.30-r)return false;
 }
 return true;
}
export function stairHeight(plan,x){
 if(!Number.isFinite(x)||!plan)return 0;
 if(x<plan.start)return 0;if(x>=plan.end)return plan.rise;
 return clamp(Math.floor((x-plan.start)/plan.tread)+1,0,plan.steps)*plan.rise/plan.steps;
}
export function stairMove(plan,p,dx,dz){
 if(!p||![p.x,p.z,dx,dz].every(Number.isFinite)||!stairWalkable(plan,p.x,p.z))return p;
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));let x=p.x,z=p.z;
 // Reject unreasonable input rather than running a huge sweep.
 if(n>128)return {x,z};
 for(let i=0;i<n;i++){if(stairWalkable(plan,x+dx/n,z))x+=dx/n;if(stairWalkable(plan,x,z+dz/n))z+=dz/n}
 return {x,z};
}
export function stairLanding(plan,p){
 if(!plan||!p||![p.x,p.z].every(Number.isFinite))return null;
 return plan.vestibules.find(v=>Math.abs(v.x-p.x)<.80&&p.z>=v.z-.65&&p.z<=v.z+.35)?.zone||null;
}
export function stairEntryAllowed(plan,zone,p){
 if(!plan||!['hall','upper'].includes(zone))return false;
 const world=stairWorld(plan,zone,p),v=plan.vestibules.find(v=>v.zone===zone);
 return Math.abs(world.x-v.x)<=.80&&Math.abs(world.z-v.z)<=1.05&&stairWalkable(plan,world.x,world.z);
}
export function addStairGeometry(mesh,plan){
 const marble=materialColor([.72,.69,.65],'marble'),metal=materialColor([.68,.54,.32],'metal'),lamp=materialColor([.98,.85,.58],'light');
 const {front,start,end,upperX,steps,tread,rise}=plan,z=front+1.775,lowerX=plan.vestibules[0].x;
 const floor=(x0,x1,z0,z1,h)=>mesh.box((x0+x1)/2,h-.16,(z0+z1)/2,x1-x0,.16,z1-z0,marble);
 floor(lowerX-1.42,lowerX+1.42,plan.offsets?front-3.85:front,front+3.45,0);
 floor(lowerX+1.42,start,front+.10,front+3.45,0);
 floor(end,upperX-1.42,front+.10,front+3.45,rise);
 floor(upperX-1.42,upperX+1.42,plan.offsets?front-3.85:front,front+3.45,rise);
 for(let i=0;i<steps;i++){
  const h=(i+1)*rise/steps,x=start+(i+.5)*tread;
  mesh.box(x,-.16,z,tread,h+.16,3.35,marble);
  mesh.box(start+i*tread+.022,h+.002,z,.044,.008,3.24,metal);
  if(i%4===0)for(const edge of [front+.15,front+3.40]){
   mesh.box(x,h,edge,.09,1.05,.10,metal);mesh.box(x,h+1.05,edge,.20,.06,.20,lamp);
  }
  for(const edge of [front+.15,front+3.40])mesh.box(x,h+1.04,edge,tread+.008,.075,.09,metal);
 }
 // Outer landing edges, with openings on both vestibules.
 for(const [x0,x1,h] of [[lowerX-1.42,start,0],[end,upperX+1.42,rise]]) {
  mesh.box((x0+x1)/2,h+.98,front+3.40,x1-x0,.08,.10,metal);
  for(let x=x0+.15;x<x1;x+=1.3)mesh.box(x,h,front+3.40,.08,.98,.08,metal);
 }
}
// Append two static room meshes and the physical connector in the same frame.
export function appendTranslatedMesh(target,source,offset){
 const start=target.p.length;
 while(target.mat.length<start)target.mat.push(0);
 for(let i=0;i<source.p.length;i+=3){
  target.p.push(source.p[i]+offset[0],source.p[i+1]+offset[1],source.p[i+2]+offset[2]);
  target.c.push(source.c[i],source.c[i+1],source.c[i+2]);
  target.mat.push(source.mat?.[i]||0,source.mat?.[i+1]||0,source.mat?.[i+2]||0);
 }
 for(const item of source.normalOverrides||[])(target.normalOverrides??=[]).push({start:start+item.start,normals:item.normals});
}
