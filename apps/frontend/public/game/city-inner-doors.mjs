import {museumDoorFrame,museumDoorCoordinates,museumDoorOpening,museumDoorStep,addMuseumDoorLeaves} from './city-museum-doors.mjs';
import {roomFor} from './city-rooms.mjs';
import {insideBlocked} from './city-life.mjs';
import {materialColor} from './city-luxury.mjs';
// Private, local simulation. The door opens for proximity, not wallet/key/mission state.
const hash=s=>[...s].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
export const innerDoorKey=(room,p)=>room.zone+':'+p.to;
export function innerDoorProfile(room,p){
 const seed=hash(room.id+':'+innerDoorKey(room,p)),n=seed%6,colors=[[.61,.39,.22],[.48,.67,.67],[.63,.43,.31],[.67,.55,.31],[.44,.51,.73],[.55,.44,.60]];
 return {seed,style:n,tint:colors[n].map((v,i)=>Math.min(.94,v+((seed>>>(i*7+6))&31)*.003)),trim:seed%2?[.75,.59,.35]:[.48,.55,.63]};
}
export const innerDoorFrame=(room,p,continuous=false)=>continuous?museumDoorFrame(room,p):{x:p.x,z:room.depth/2-.16,nx:0,nz:1,tx:-1,tz:0};
export function innerApproach(room,p,at,continuous=false){
 const f=innerDoorFrame(room,p,continuous),q=museumDoorCoordinates(f,at);
 return Math.abs(q.across)<=1.05&&q.out>=-3.1&&q.out<=.2;
}
export function innerDoorNear(room,at,continuous=false){return (room.portals||[]).find(p=>innerApproach(room,p,at,continuous))||null}
export function innerDoorOpening(open,dt,active,reduce){return museumDoorOpening(open,dt,active,reduce)}
export function innerDoorStep(room,p,from,to,opening,continuous=false){
 if(continuous)return museumDoorStep(room,p,from,to,opening);
 const f=innerDoorFrame(room,p),a=museumDoorCoordinates(f,from),b=museumDoorCoordinates(f,to),edge=-.62;
 if(b.out<=a.out||b.out<edge||Math.abs(b.across)>1.12)return {point:to,crosses:false};
 if(opening===1&&Math.abs(b.across)<=.58)return {point:to,crosses:true,offset:b.across};
 const correction=b.out-Math.max(a.out,edge-.005);
 return {point:{x:to.x-f.nx*correction,z:to.z-f.nz*correction},crosses:false};
}
export function innerDoorArrival(b,room,p,offset=0){
 const next=roomFor(b,p.to),back=next.portals.find(q=>q.to===room.zone);if(!back)return null;
 // Arrive just INSIDE the matched receiving leaf; opposite-facing local axes.
 const spawn={x:back.x+Math.max(-.52,Math.min(.52,offset)),z:next.depth/2-1.10};
 return !insideBlocked(next,spawn.x,spawn.z)?{room:next,portal:back,spawn}:null;
}
export function addInnerDoorFrame(m,room,p,continuous=false){
 const f=innerDoorFrame(room,p,continuous),a=innerDoorProfile(room,p),trim=materialColor(a.trim,'metal'),base=materialColor(a.tint,'wood');
 const box=(across,y,out,w,h,d,c)=>m.box(f.x+f.tx*across+f.nx*out,y,f.z+f.tz*across+f.nz*out,f.nx?d:w,h,f.nx?w:d,c);
 for(const side of [-1,1]){
  box(side*1.24,0,0,.24,3.2,.30,base);box(side*1.24,.08,-.13,.14,3.12,.10,trim);
  box(side*1.35,0,0,.12,.27,.39,trim);
 }
 box(0,3.12,0,2.72,.18,.36,base);box(0,3.3,0,2.80,.08,.42,trim);
 const n=2+a.style;for(let i=0;i<n;i++)box((i-(n-1)/2)*.24,3.18,-.21,.09,.10+.01*(a.seed%5),.05,trim);
 box(0,.01,-.4,2.1,.025,.75,trim);
}
export function addInnerDoorLeaves(m,room,p,opening,continuous=false){
 const a=innerDoorProfile(room,p);addMuseumDoorLeaves(m,innerDoorFrame(room,p,continuous),opening,a.tint,a);
}
