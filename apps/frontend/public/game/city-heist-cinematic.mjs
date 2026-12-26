// Read-only visual blocking for the authored 74 s story. All positions are in
// the game's actual exterior or room bind coordinates; no player state writes.
// The disconnected interiors are matched via an explicitly staged light veil,
// not a claim that the existing map implements physically continuous portals.
import {heistShotAt,HEIST_DURATION,HEIST_CAST,heistWalkPath,sampleHeistWalk} from './city-heist-story.mjs';
import {cinematicOrbCue} from './city-cinematic-orb.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const eased=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const mix=(a,b,s)=>a.map((v,i)=>v+(b[i]-v)*s);
const blend=(a,b,u)=>mix(a,b,u);
export const HEIST_CINEMATIC_DURATION=HEIST_DURATION;
export const HEIST_CINEMATIC_CAST=Object.freeze({braise:HEIST_CAST.braise.index,officersReady:false,archivistReady:false});
function veil(t,at){return eased(at-1.0,at-.12,t)*(1-eased(at+.12,at+1.0,t))}
const vec=(x,y,z)=>[x,y,z];
export function heistCinematicPose(seconds,{trading,museum,tradingRoom,museumRoom,aspect=1.6,reducedMotion=false}={}){
 if(!trading?.door||!museum?.door||!tradingRoom?.entry||!museumRoom?.entry)return null;
 const t=Math.max(0,Math.min(HEIST_DURATION,Number.isFinite(seconds)?seconds:0)),{shot,start,local}=heistShotAt(t),u=clamp(local/shot.duration),q=eased(0,1,u);
 const phase=shot.id,space=shot.space,place=shot.place;let actor,eye,center,orb=null;
 const portrait=aspect<1,fov=portrait?Math.PI/2.35:Math.PI/2.8;
 const street=heistWalkPath({id:'walk'},trading),a=street[0],b=street[1];
 if(space==='street'){
  if(t<18){
   const descend=eased(0,10,t),p=vec(a.x,1.35,a.z);
   orb=cinematicOrbCue(t/18,{start:vec(a.x,12.5,a.z),target:p,reducedMotion});
   actor={x:a.x,z:a.z,facing:Math.PI*eased(15.7,18,t),moving:false,speed:0,reveal:orb.actorReveal};
   // Aerial descent begins with a forgiving oblique view, then smoothly
   // arcs from the front to the over-shoulder path. No abrupt camera cut.
   // Approach from across the actual boulevard, then descend through the
   // open east-side corridor. The final pose is unchanged at the walk join.
   const glide=eased(0,8.5,t),landing=eased(8.5,18,t);
   const overhead=blend(vec(a.x+8,29,a.z+65),vec(a.x+8,20,a.z+2.8),glide);
   eye=reducedMotion?vec(a.x+2.6,2.9,a.z+2.8):blend(overhead,vec(a.x+2.6,2.9,a.z+2.8),landing);
   const boulevardLook=vec(a.x+4,3.8,a.z+28),orbLook=blend(vec(a.x,10.5,a.z),vec(a.x,1.15,a.z),descend);
   center=reducedMotion?vec(a.x,1.15,a.z):blend(boulevardLook,orbLook,eased(2.6,8.5,t));
  }else{
   const p=sampleHeistWalk(street,local,shot.duration);actor={...p,facing:Math.PI,moving:p.speed>0,reveal:1};
   eye=vec(p.x+2.6*(1-q*.48),2.9-q*.45,p.z+2.8-q*.4);center=vec(p.x,1.15,p.z);
  }
 }else if(place==='trading'){
  const path=heistWalkPath({id:'arrival'},trading,tradingRoom),end=path[1];
  if(phase==='arrival'){
   const p=sampleHeistWalk(path,local,shot.duration);actor={...p,facing:Math.PI,moving:p.speed>0,reveal:1};
   eye=vec(p.x+1.35-q*.15,2.35,p.z+1.78+q*.5);center=vec(p.x,1.15,p.z-.7*q);
  }else{
   const arc=phase==='refusal'?eased(0,1,u)*1.15:1.15+eased(0,1,u)*1.3;
   actor={...end,facing:Math.PI,moving:false,speed:0,reveal:1};
   eye=vec(end.x+1.2*Math.cos(arc)+2.0*Math.sin(arc),2.35-.20*eased(0,1,arc/2.45),end.z+2.28*Math.cos(arc)-.48*Math.sin(arc));center=vec(end.x,1.15,end.z-.7*(1-eased(0,1,arc/2.45)));
  }
 }else{
  const path=heistWalkPath({id:'museum'},museum,museumRoom),end=path[1];
  if(phase==='museum'){
   const p=sampleHeistWalk(path,local,shot.duration);actor={...p,facing:Math.PI,moving:p.speed>0,reveal:1};
   eye=vec(p.x+1.35,2.35,p.z+1.85);center=vec(p.x,1.14,p.z);
  }else if(phase==='guardian'){
   const arc=q*1.2;actor={...end,facing:Math.PI,moving:false,speed:0,reveal:1};
   eye=vec(end.x+1.35*Math.cos(arc)+1.4*Math.sin(arc),2.35-.25*q,end.z+1.85*Math.cos(arc)-.25*Math.sin(arc));center=vec(end.x,1.14,end.z);
  }else{
   actor={...end,facing:Math.PI,moving:false,speed:0,reveal:1};
   const a=vec(end.x+1.35*Math.cos(1.2)+1.4*Math.sin(1.2),2.10,end.z+1.85*Math.cos(1.2)-.25*Math.sin(1.2));
   eye=blend(a,vec(end.x,1.65,end.z-1.35),q);
   center=blend(vec(end.x,1.14,end.z),vec(end.x,1.67,end.z),q);
  }
 }
 if(reducedMotion&&actor){actor.moving=false;actor.speed=0}
 return {t,phase,space,place,actor:{...actor,index:HEIST_CINEMATIC_CAST.braise,ground:space==='street'?.15:0,seconds:t,phase:0,lod:'near'},
  eye,center,fov,orb,veil:reducedMotion?0:Math.max(veil(t,28),veil(t,51)),art:eased(69,73.6,t),duration:HEIST_DURATION};
}
// Pause hidden tabs without skipping over unseen film or moving game time.
export function heistFilmClock(clock,now,hidden=false){
 if(!Number.isFinite(now))return clock;
 if(!clock)return {elapsed:0,last:now};
 return {elapsed:Math.min(HEIST_DURATION,clock.elapsed+(hidden?0:Math.max(0,Math.min(.25,(now-clock.last)/1000)))),last:now};
}
// Abstract sealed sculpture: purely decorative and unrelated to any deployed
// wallet, contract, key, gate or business operation. No clickable interface.
export function addHeistSetProp(m,materialColor,place){
 if(place!=='trading')return;
 const M=materialColor,stone=M([.39,.40,.42],'limestone'),bronze=M([.66,.47,.23],'metal'),ink=M([.12,.16,.18],'metal'),gold=M([.90,.73,.40],'metal'),x=-2.65,z=.3;
 m.prism(x,0,z,1.05,.26,stone,24);
 m.prism(x,.26,z,.79,1.45,ink,24,.79);
 m.prism(x,1.71,z,.79,.09,bronze,24,.77);
 // Relief disk and intersecting rings on the front (symbol, not a keypad).
 const P=(a,r,y)=>[x+r*Math.cos(a),y+r*Math.sin(a),z+.797];
 for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16;for(const [outer,inner,Y] of [[.60,.53,1.02],[.26,.20,1.02]])m.quad(P(a,outer,Y),P(b,outer,Y),P(b,inner,Y),P(a,inner,Y),i%4?bronze:gold)}
 m.box(x,.83,z+.806,.07,.37,.025,gold);
}
