// The city is the only actor, input, collision, routing and persistence authority.
// This module opens/cleans a replaceable visual view and evaluates local interactions.
import {bookshopRole,bookshopSelection,bookshopDescription,bookshopFeedback,newBookshopState,BOOKSHOP_FOREGROUND_FIXTURES} from '../city-bookshop-pilot.mjs';
import {stationPoints,insideBlocked,nearTerminal} from '../city-life.mjs';
import {nearMuseumExit} from '../city-rooms.mjs';
const known=Object.freeze(['bookshop-atlas','bookshop-memo','bookshop-forma']);
export const PREMIUM_BOOKSHOP_ID='book-hall';
export function premiumRoomValid(room){
 return bookshopRole(room)&&room.id==='editions'&&room.width===13.64&&room.depth===11.64&&Math.abs(room.height-4.85)<1e-8&&room.objects?.length===3&&
 room.objects.every((o,i)=>o.kind===known[i]&&Math.abs(o.x-[-2.7,3.8,3.8][i])<1e-8&&Math.abs(o.z-[.10,-2.75,1.55][i])<1e-8)&&
 room.stationLocations?.length===3&&room.fixtures?.length===8&&room.fixtures.filter(f=>f.kind==='premium-rear-library').length===2&&
 BOOKSHOP_FOREGROUND_FIXTURES.every(p=>room.fixtures.filter(f=>f.kind===p.kind&&['x','z','w','d','h','side'].every(k=>f[k]===p[k])).length===1)&&
 room.terminal?.x===5.325&&room.terminal?.z===0&&room.wallScreen?.width===2.2&&room.wallScreen?.height===1.1;
}
export const PREMIUM_ENTRY_VIEW=Object.freeze({yaw:.72,pitch:-.24});
export function portraitVerticalFov(aspect,horizontal=58,cap=96){
 return Math.min(cap,Math.atan(Math.tan(horizontal*Math.PI/360)/aspect)*360/Math.PI);
}
export function cameraPose({player,yaw,pitch=0,jump=0,aspect=1.6,portraitHorizontal=58,portraitCap=96}){
 if(![player?.x,player?.z,yaw,pitch,jump,aspect].every(Number.isFinite)||aspect<=0)return null;
 const e=Math.max(-1.05,Math.min(1.05,pitch)),eye=[player.x,Math.min(4.44,1.65+Math.max(0,jump)),player.z],h=Math.cos(e);
 return {eye,center:[eye[0]-Math.sin(yaw)*h,eye[1]+Math.sin(e),eye[2]-Math.cos(yaw)*h],fov:aspect<1?portraitVerticalFov(aspect,portraitHorizontal,portraitCap):62};
}
// A ray hit is visual evidence only. City verifies same physical station and actual
// sampled collision/clearance using the original sequence function before accepting.
export function focusAction(room,player,hit,resident=null){
 if(!premiumRoomValid(room)||![player?.x,player?.z].every(Number.isFinite)||insideBlocked(room,player.x,player.z,.12))return null;
 if(nearMuseumExit(room,player))return {type:'exit'};
 if(hit==='terminal'&&nearTerminal(room,player))return {type:'terminal'};
 if(hit==='resident'&&resident?.x===-4.2&&resident?.z===.60){
  const distance=Math.hypot(player.x-resident.x,player.z-resident.z);
  if(distance<.7||distance>2.65)return null;
  const n=Math.max(1,Math.ceil(distance/.12));
  for(let i=0;i<=n;i++){const t=i/n;if(insideBlocked(room,player.x+(resident.x-player.x)*t,player.z+(resident.z-player.z)*t,.12))return null;}
  return {type:'resident',distance};
 }
 const i=known.indexOf(hit);if(i<0)return null;
 const s=stationPoints(room)[i];if(Math.hypot(player.x-s.x,player.z-s.z)>1.35)return null;
 const a=bookshopSelection(room,player,s,newBookshopState(),(x,z,r)=>insideBlocked(room,x,z,r));
 return a?{type:'object',kind:hit,station:s}:null;
}
export function performEditorial(room,player,action,state,lang='fr'){
 if(action?.type!=='object')return null;
 const current=focusAction(room,player,action.kind);if(current?.station?.id!==action.station?.id)return null;
 const r=bookshopSelection(room,player,current.station,state,(x,z,r)=>insideBlocked(room,x,z,r));
 return r?{state:r.state,description:bookshopDescription(action.kind,lang),feedback:bookshopFeedback(r,lang)}:null;
}
export function createPremiumVisit(){
 let serial=0,pending=false,active=null;
 const dispose=v=>{if(v)try{v.dispose()}catch{}};
 return {
  get pending(){return pending},get active(){return active},
  async request({prepare,eligible,commit,failure}){
   if(pending||active)return false;
   pending=true;const ticket=++serial;let view;
   try{
    view=await prepare();
    if(ticket!==serial||!eligible()){dispose(view);return false;}
    if(!view||typeof view.dispose!=='function'||typeof view.render!=='function'||typeof view.hit!=='function')throw Error('Incomplete view');
    active=view;
    if(commit(view)!==true)throw Error('City entry was not accepted');
    return true;
   }catch(error){if(active===view)active=null;dispose(view);if(ticket===serial)failure?.(error);return false;}
   finally{if(ticket===serial)pending=false;}
  },
  leave(){serial++;pending=false;const v=active;active=null;dispose(v);}
 };
}

// The sorted ray hit list comes from Three.Raycaster against actual scene meshes.
export function firstVisibleTarget(targets,hits){
 const first=hits[0];if(!first)return null;
 for(const [kind,target] of targets){let n=first.object;while(n){if(n===target)return kind;n=n.parent;}}
 return null;
}
