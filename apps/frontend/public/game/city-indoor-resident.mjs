import {personality} from './city-social.mjs';
import {insideBlocked,stationPoints} from './city-life.mjs';
import {artDirection} from './city-place-art-direction.mjs';
// One resident on a checked service-side patrol. No second crowd system or
// navigation mesh: reuse the existing room collision and protected station points.
const rooms=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const candidates=[[-3.4,.85],[3.4,.85],[-3.7,3.8],[3.7,3.8],[-4.5,-.4],[4.5,-.4],[-3.4,-3.6],[3.4,-3.6],[-5,2.1],[5,2.1],[-2.8,4.5],[2.8,4.5]];
export function indoorServiceRoute(room){
 if(!room||!artDirection(room.id)||room.retail||room.mallScene||room.lunarScene||room.archiveScene||room.materialScene||room.id==='museum')return null;
 const stations=stationPoints(room),avoid=[room.entry,room.exit,room.terminal,...(room.portals||[]),...stations].filter(Boolean);
 const safe=p=>!insideBlocked(room,p.x,p.z,.8)&&avoid.every(q=>distance(p,q)>2.25);
 const points=candidates.map(([x,z])=>({x,z})).filter(safe),anchor=points[0];
 if(!anchor)return null;
 const nearest=p=>stations.reduce((a,b)=>!a||distance(p,b)<distance(p,a)?b:a,null)?.id;
 const segment=(a,b)=>{
  const n=Math.ceil(distance(a,b)/.15);
  for(let i=0;i<=n;i++){const f=i/n;if(!safe({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}))return false;}
  return true;
 };
 // Favor a second workstation, not an arbitrary doorway or service terminal.
 const alternatives=points.slice(1).filter(p=>distance(anchor,p)>=1.7&&segment(anchor,p)).sort((a,b)=>Number(nearest(b)!==nearest(anchor))-Number(nearest(a)!==nearest(anchor))||distance(anchor,b)-distance(anchor,a));
 return alternatives.length?[anchor,alternatives[0]]:[anchor];
}
export function indoorServiceResident(room,player,seconds=0,reduced=false){
 if(!room)return null;
 let state=rooms.get(room);
 if(state===undefined){
  const route=indoorServiceRoute(room);
  state=route?{traits:personality('guide-'+room.id),route,x:route[0].x,z:route[0].z,target:1,dwell:2.6,last:null,facing:.35}:null;
  rooms.set(room,state);
 }
 if(!state)return null;
 const art=artDirection(room.id),phase=room.id.length*.77,t=Number.isFinite(seconds)?seconds:0;
 const dt=state.last===null?0:Math.min(.12,Math.max(0,t-state.last));
 state.last=t;
 const near=player&&Number.isFinite(player.x)&&Number.isFinite(player.z)&&distance(player,state)<3;
 let walking=false,goalFacing=.35+.18*Math.sin(t*.4+phase);
 if(near)goalFacing=Math.atan2(player.x-state.x,player.z-state.z);
 else if(!reduced&&state.route.length>1){
  state.dwell=Math.max(0,state.dwell-dt);
  if(!state.dwell){
   const goal=state.route[state.target],dx=goal.x-state.x,dz=goal.z-state.z,len=Math.hypot(dx,dz),step=Math.min(len,(.72+.13*state.traits.energy)*dt);
   if(len>.001){
    goalFacing=Math.atan2(dx,dz);
    const p={x:state.x+dx/len*step,z:state.z+dz/len*step};
    if(step>0&&!insideBlocked(room,p.x,p.z,.8)&&(!player||!Number.isFinite(player.x)||!Number.isFinite(player.z)||distance(p,player)>1.1)){
     state.x=p.x;state.z=p.z;walking=true;
    }
   }
   if(distance(state,goal)<.002){state.target=1-state.target;state.dwell=2.4+1.4*state.traits.curiosity;}
  }
 }
 if(!reduced&&dt>0){const diff=Math.atan2(Math.sin(goalFacing-state.facing),Math.cos(goalFacing-state.facing));state.facing+=Math.max(-5*dt,Math.min(5*dt,diff));}
 // Consumers (renderer, collision and contact shading) can read repeatedly at
 // the same simulation time without advancing the resident a second time.
 if(dt===0&&state.pose&&state.reduced===reduced)return state.pose;
 const technical=room.objects.some(o=>['rack','scanner','console','press'].includes(o.kind));
 state.reduced=reduced;
 return state.pose={x:state.x,z:state.z,color:art.trim,phase,facing:state.facing,walking,speed:walking?.65:0,gesture:reduced||walking?'none':near?'listen':technical?'sketch':'observe',seconds:reduced?0:t};
}
