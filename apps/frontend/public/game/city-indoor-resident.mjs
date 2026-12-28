import {insideBlocked,stationPoints} from './city-life.mjs';
import {artDirection} from './city-place-art-direction.mjs';
// Pick a static safe service-side anchor once per room. Animate the existing
// character rig, not another NPC system or a second per-frame collision loop.
const anchors=new WeakMap();
export function indoorServiceResident(room,player,seconds=0,reduced=false){
 if(!room||!artDirection(room.id)||room.retail||room.mallScene||room.lunarScene||room.archiveScene||room.materialScene||room.id==='museum')return null;
 let anchor=anchors.get(room);
 if(anchor===undefined){
  const stations=stationPoints(room),avoid=[room.entry,room.exit,room.terminal,...(room.portals||[]),...stations].filter(Boolean);
  const candidates=[[-3.4,.85],[3.4,.85],[-3.7,3.8],[3.7,3.8],[-4.5,-.4],[4.5,-.4],[-3.4,-3.6],[3.4,-3.6]];
  anchor=candidates.map(([x,z])=>({x,z})).find(p=>!insideBlocked(room,p.x,p.z,.8)&&avoid.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>2.25))||null;
  anchors.set(room,anchor);
 }
 if(!anchor)return null;
 const art=artDirection(room.id),phase=room.id.length*.77,t=Number.isFinite(seconds)?seconds:0,dx=player?.x-anchor.x,dz=player?.z-anchor.z;
 const near=Number.isFinite(dx)&&Number.isFinite(dz)&&Math.hypot(dx,dz)<3;
 // Continuous idle motion with no walking or obstruction of the service point.
 const facing=near?Math.atan2(dx,dz):.35+(reduced?0:.18*Math.sin(t*.4+phase));
 const technical=room.objects.some(o=>['rack','scanner','console','press'].includes(o.kind));
 return {...anchor,color:art.trim,phase,facing,gesture:reduced?'none':near?'listen':technical?'sketch':'observe',seconds:reduced?0:t};
}
