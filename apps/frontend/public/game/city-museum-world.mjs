// Shared museum world coordinates. Room-local service coordinates remain intact.
import {roomFor,roomZonesFor,continuousModule} from './city-rooms.mjs';
import {insideBlocked} from './city-life.mjs';
const R=.48, W=1.12;
export function museumWorld(building){
 if(building?.id!=='museum')return continuousModule(building)?moduleWorld(building):null;
 const rooms=Object.fromEntries(roomZonesFor(building).map(z=>[z,{room:roomFor(building,z)}]));
 Object.assign(rooms.hall,{x:0,y:0,z:0,turn:0});
 const hall=rooms.hall.room,doors=hall.portals;
 const west=doors.filter(d=>d.side===-1);
 const westGap=(rooms[west[0].to].room.width+rooms[west[1].to].room.width)/2+2;
 const mid=(west[0].z+west[1].z)/2;
 const links={};
 for(const d of doors){
  const r=rooms[d.to],upper=d.to==='upper',side=d.side;
  const front=side===-1?-13:upper?19.5:9.5;
  const z=side===-1?mid+Math.sign(d.z-mid)*westGap/2:d.z;
  Object.assign(r,{x:front+side*r.room.depth/2,y:upper?4.8:0,z,turn:side===1?Math.PI/2:-Math.PI/2});
  const a={x:d.x,z:d.z},b=toMuseum(r,r.room.entry),points=[a];
  if(side===-1)points.push({x:-9,z:a.z},{x:-9,z:b.z});
  points.push({x:b.x,z:b.z});
  const rects=[];
  for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i];
   rects.push([Math.min(p.x,q.x)-W,Math.min(p.z,q.z)-W,Math.max(p.x,q.x)+W,Math.max(p.z,q.z)+W]);
  }
  links[d.to]={zone:d.to,points,rects,vestibules:[{...a,zone:'hall'},{x:b.x,z:b.z,zone:d.to}],rise:r.y,steps:upper?28:0,tread:.32,start:8,end:16.96};
 }
 return {rooms,links};
}
// Generic straight corridor and east staircase, sized to the actual room dimensions.
// No teleport: the same shared coordinate frame drives doors, collision and rendering.
export function moduleWorld(building){
 if(!continuousModule(building))return null;
 const rooms=Object.fromEntries(roomZonesFor(building).map(z=>[z,{room:roomFor(building,z)}]));
 Object.assign(rooms.hall,{x:0,y:0,z:0,turn:0});
 const hall=rooms.hall.room,links={};
 for(const d of hall.portals){
  const r=rooms[d.to],side=d.side,upper=d.to==='upper',rise=upper?hall.height:0;
  const steps=upper?Math.ceil(rise/.18):0,tread=.32,start=hall.width/2+1.6,end=start+tread*steps;
  // Front walls have a generous landing before and after the steps.
  const front=upper?end+2.8:-(hall.width/2+4.4);
  Object.assign(r,{x:front+side*r.room.depth/2,y:rise,z:d.z,turn:side*Math.PI/2});
  const a={x:d.x,z:d.z},b=toMuseum(r,r.room.entry),points=[a,{x:b.x,z:b.z}];
  const rects=[[Math.min(a.x,b.x)-W,a.z-W,Math.max(a.x,b.x)+W,a.z+W]];
  links[d.to]={zone:d.to,points,rects,vestibules:[{...a,zone:'hall'},{x:b.x,z:b.z,zone:d.to}],rise,steps,tread,start,end};
 }
 return {rooms,links};
}
// This rotation maps the gallery's front (+z) toward the central corridor.
export function toMuseum(frame,p){
 const c=Math.cos(frame.turn),s=Math.sin(frame.turn);
 return {x:frame.x+c*p.x-s*p.z,y:frame.y+(p.y??0),z:frame.z+s*p.x+c*p.z};
}
export function fromMuseum(frame,p){
 const c=Math.cos(frame.turn),s=Math.sin(frame.turn),x=p.x-frame.x,z=p.z-frame.z;
 return {x:c*x+s*z,z:-s*x+c*z,y:(p.y??frame.y)-frame.y};
}
export function connectorHeight(link,x){
 if(!link.steps||x<link.start)return 0;
 return Math.min(link.rise,(Math.floor((x-link.start)/link.tread)+1)*link.rise/link.steps);
}
export function connectorWalkable(link,x,z,r=R){
 if(!link||![x,z,r].every(Number.isFinite)||r<0)return false;
 const contains=(x,z)=>link.rects.some(a=>x>=a[0]&&x<=a[2]&&z>=a[1]&&z<=a[3]);
 if(!contains(x,z))return false;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!contains(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
 return true;
}
export function connectorMove(link,p,dx,dz){
 if(!p||![dx,dz].every(Number.isFinite)||!connectorWalkable(link,p.x,p.z))return p;
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));if(n>128)return p;
 let {x,z}=p;
 for(let i=0;i<n;i++){if(connectorWalkable(link,x+dx/n,z))x+=dx/n;if(connectorWalkable(link,x,z+dz/n))z+=dz/n}
 return {x,z};
}
export function connectorLanding(world,link,p){
 for(const v of link.vestibules){
  if(Math.hypot(v.x-p.x,v.z-p.z)>.64)continue;
  const frame=world.rooms[v.zone],local=fromMuseum(frame,p);
  if(!insideBlocked(frame.room,local.x,local.z))return v.zone;
 }
 return null;
}
export function appendMuseumMesh(target,source,frame){
 const start=target.p.length,c=Math.cos(frame.turn),s=Math.sin(frame.turn);
 while(target.mat.length<start)target.mat.push(0);
 for(let i=0;i<source.p.length;i+=3){
  const p=toMuseum(frame,{x:source.p[i],y:source.p[i+1],z:source.p[i+2]});
  target.p.push(p.x,p.y,p.z);target.c.push(...source.c.slice(i,i+3));target.mat.push(source.mat?.[i]||0,source.mat?.[i+1]||0,source.mat?.[i+2]||0);
 }
 for(const item of source.normalOverrides??[]){
  const normals=new Float32Array(item.normals.length);
  for(let i=0;i<normals.length;i+=3){const x=item.normals[i],z=item.normals[i+2];normals.set([c*x-s*z,item.normals[i+1],s*x+c*z],i)}
  (target.normalOverrides??=[]).push({start:start+item.start,normals});
 }
}
export function addMuseumConnectors(mesh,world){
 const stone=[.65,.59,.52],brass=[.77,.62,.40];
 const floor=(x0,z0,x1,z1,y)=>{if(x1>x0&&z1>z0)mesh.box((x0+x1)/2,y-.15,(z0+z1)/2,x1-x0,.15,z1-z0,stone)};
 for(const link of Object.values(world.links)){
  if(!link.steps){for(const r of link.rects)floor(...r,0);continue}
  const [x0,z0,x1,z1]=link.rects[0],z=(z0+z1)/2;
  floor(x0,z0,link.start,z1,0);floor(link.end,z0,x1,z1,link.rise);
  for(let i=0;i<link.steps;i++){
   const x=link.start+(i+.5)*link.tread,h=(i+1)*link.rise/link.steps;
   mesh.box(x,-.15,z,link.tread,h+.15,z1-z0,stone);
   for(const edge of [z0+.05,z1-.05]){mesh.box(x,h+1,edge,link.tread+.01,.06,.09,brass);if(i%4===0)mesh.box(x,h,edge,.08,1,.08,brass)}
  }
 }
}
