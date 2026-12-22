// Fixed-size, local analytic reflection proxies and oriented traffic shadow/light sources.
// No extra render pass, scene capture, texture or collision mutation.
import {luxuryProfile} from './city-luxury.mjs';
export const REFLECTOR_LIMIT=6;
export const TRAFFIC_LIGHT_LIMIT=4;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const edgeDistance=(b,p)=>Math.hypot(Math.max(0,Math.abs(b.x-p.x)-b.w*.5),Math.max(0,Math.abs(b.z-p.z)-b.depth*.5));
export function packVehicleLighting(buildings,vehicles,focus,enabled=true){
 const bounds=new Float32Array(REFLECTOR_LIMIT*4),facades=new Float32Array(REFLECTOR_LIMIT*4),traffic=new Float32Array(TRAFFIC_LIGHT_LIMIT*4);
 if(!enabled||!finite(focus))return {bounds,facades,traffic};
 buildings.filter(b=>finite(b)&&[b.w,b.depth,b.height].every(n=>Number.isFinite(n)&&n>0)&&edgeDistance(b,focus)<66)
  .sort((a,b)=>edgeDistance(a,focus)-edgeDistance(b,focus)).slice(0,REFLECTOR_LIMIT).forEach((b,i)=>{
   const p=luxuryProfile(b.group);
   bounds.set([b.x,b.z,b.w*.5,b.depth*.5],i*4);
   facades.set([Math.min(90,b.height),...p.stone],i*4);
  });
 vehicles.filter(v=>finite(v)&&Number.isFinite(v.heading)&&range(v,focus)<32)
  .sort((a,b)=>range(a,focus)-range(b,focus)).slice(0,TRAFFIC_LIGHT_LIMIT).forEach((v,i)=>{
   traffic.set([v.x,v.z,Math.cos(v.heading),Math.sin(v.heading)],i*4);
  });
 return {bounds,facades,traffic};
}
