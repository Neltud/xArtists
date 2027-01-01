import {wallTerminalBlocked} from './city-wall-terminal.mjs';
import {formContains,formActive} from './city-room-forms.mjs';
import {innerDoorFrame} from './city-inner-doors.mjs';
import {museumDoorWidth} from './city-museum-doors.mjs';
// Camera math only: no player movement, wallet, network or service side effects.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function zoomDistance(value,steps){
 const current=Number.isFinite(value)?value:1
 return clamp(current*Math.exp(clamp(Number.isFinite(steps)?steps:0,-4,4)*.16),.6,1.8)
}
// Follow the player's rear orbit. Sweep the entire horizontal camera ray to
// avoid tunnelling through walls, even when a zoom changes in one frame.
export function clearCameraDistance(x,z,yaw,desired,isBlocked){
 if(![x,z,yaw,desired].every(Number.isFinite)||desired<=0)return 0
 const count=Math.ceil(desired/.12),dx=Math.sin(yaw),dz=Math.cos(yaw)
 let last=0
 for(let i=1;i<=count;i++){
  const d=desired*i/count
  if(isBlocked(x+dx*d,z+dz*d))break
  last=d
 }
 return last
}
// The normal room orbit must stay on the player's side of the real door
// geometry, even while a leaf opens/closes. A portal has a frame extending
// .21 m inward, 1.40 m half-width; the leaves sweep outward by one half-leaf.
// Use the authored doorway axes rather than the nominal room rectangle.
// The near clip is .10 m in city.mjs; the wider indoor FOV is PI/2.2.
// Include its transverse near-plane footprint at desktop/mobile aspects.
export function roomDoorCameraClearance(aspect=1.6){
 const a=Number.isFinite(aspect)&&aspect>0?aspect:1.6;
 return Math.max(.18,.065+.10*Math.tan(Math.PI/4.4)*Math.hypot(1,a));
}
export function roomDoorCameraBlocked(room,x,z,aspect=1.6,continuous=Boolean(room.architecture)){
 if(room.retail)return false;
 const r=roomDoorCameraClearance(aspect);
 return (room.portals||[]).some(p=>{
  const f=innerDoorFrame(room,p,continuous);if(!f)return false;
  const dx=x-f.x,dz=z-f.z,out=dx*f.nx+dz*f.nz,across=dx*f.tx+dz*f.tz;
  return Math.abs(across)<1.40+r&&out> -.21-r&&out<museumDoorWidth/2+.18+r;
 });
}
// Cutaway geometry remains available away from entrances; furniture, screen,
// side/rear walls and the physical portal envelope obstruct the follow orbit.
export function roomCameraBlocked(room,x,z,aspect=1.6,continuous=Boolean(room.architecture)){
 const r=.18
 return Math.abs(x)>room.width/2-r||z< -room.depth/2+r||(['museum-corridor','museum-gallery','module-floor','library-nave','mall-atrium'].includes(room.architecture)&&z>room.depth/2-r)||
  roomDoorCameraBlocked(room,x,z,aspect,continuous)||
  wallTerminalBlocked(room,x,z,r)||
  [...room.objects,...(room.fixtures||[])].some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)
}
// Never smooth through an obstacle: retract immediately, ease the return
// to the requested distance. The state belongs to the view, not the player.
export function recoverFollowDistance(previous,clear,dt){
 if(!Number.isFinite(clear)||clear<=0)return 0;
 if(!Number.isFinite(previous)||previous<0||previous>=clear)return clear;
 return Math.min(clear,previous+(clear-previous)*(1-Math.exp(-10*clamp(Number.isFinite(dt)?dt:0,0,.1))));
}
export function followCamera({player,yaw,zoom=1,room=null,driving=false,aspect=1.6,isBlocked,previousDistance=null,dt=0}){
 const center=[player.x,driving?1.05:1.35,player.z]
 const desired=(room?Math.max(7.5,6.8/Math.max(.7,aspect)):driving?11:7)*zoomDistance(zoom,0)
 const distance=recoverFollowDistance(previousDistance,clearCameraDistance(player.x,player.z,yaw,desired,isBlocked),dt)
 // No artificial backward nudge into a doorway when the player is already
 // at a threshold. Keep the eye on the walkable anchor and aim inward.
 if(room&&distance===0){
  const eye=[player.x,Math.min(room.height-.32,2.38),player.z];
  return {center:[player.x-Math.sin(yaw)*1.25,Math.min(room.height-.45,1.65),player.z-Math.cos(yaw)*1.25],eye,distance,desired};
 }
 // A close wall raises the eye instead of letting the view intersect the
 // avatar. Tiny nonzero horizontal offset keeps the view basis defined.
 const horizontal=Math.max(.08,distance),rise=.34+horizontal*.22+(horizontal<1.3?(1.3-horizontal)*.9:0)
 return {center,eye:[player.x+Math.sin(yaw)*horizontal,room?Math.min(room.height-.32,center[1]+rise):center[1]+rise,player.z+Math.cos(yaw)*horizontal],distance,desired}
}
export const avatarFacing=heading=>Math.PI-heading

// Absolute elevation keeps a consistent sky target even when the follow camera hits a wall.
export function aimElevation(center,eye,elevation){
 if(!Number.isFinite(elevation))return center;
 const dx=center[0]-eye[0],dz=center[2]-eye[2],horizontal=Math.hypot(dx,dz);
 if(horizontal<1e-6)return center;
 const distance=Math.max(.08,Math.hypot(horizontal,center[1]-eye[1])),p=clamp(elevation,-1.30,1.48);
 return [eye[0]+dx/horizontal*Math.cos(p)*distance,eye[1]+Math.sin(p)*distance,eye[2]+dz/horizontal*Math.cos(p)*distance];
}
export function cameraElevation(center,eye){return Math.atan2(center[1]-eye[1],Math.hypot(center[0]-eye[0],center[2]-eye[2]))}
export function dragElevation(current,dy,height){return clamp((Number.isFinite(current)?current:0)-(Number.isFinite(dy)?dy:0)*Math.PI/Math.max(180,Number.isFinite(height)?height:180),-1.30,1.48)}

// The physical camera footprint includes the entire near clipping plane at
// the current aspect. Match locomotion's actual polygon, fixtures and walls;
// the swing envelope is additionally reserved only for the trailing orbit.
export function enclosedCameraBlocked(room,x,z,aspect=1.6,{continuous=Boolean(room.architecture),swing=true}={}){
 const r=roomDoorCameraClearance(aspect);
 if(!Number.isFinite(x)||!Number.isFinite(z))return true;
 return Math.abs(x)>room.width/2-r||Math.abs(z)>room.depth/2-r||!formContains(formActive(room),x,z,r)||
  (swing&&roomDoorCameraBlocked(room,x,z,aspect,continuous))||
  wallTerminalBlocked(room,x,z,r)||
  [...(room.objects||[]),...(room.fixtures||[])].some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r);
}
const MIN_FOLLOW_DISTANCE=1.10;
const subjectiveFov=(aspect,zoom)=>clamp((aspect<1?Math.PI/2.5:Math.PI/2.75)*zoomDistance(zoom,0),Math.PI/4,Math.PI/2.2);
// Normally the capsule's .55 m clearance makes the exact eye anchor safe.
// A connector/door arrival can be closer to a frame. Only then make a tiny,
// bounded camera-only correction; never move the player or jump across walls.
function subjectiveAnchor(room,player,aspect,continuous){
 const solid=(x,z)=>enclosedCameraBlocked(room,x,z,aspect,{continuous,swing:false});
 if(!solid(player.x,player.z))return {x:player.x,z:player.z};
 for(const radius of [.04,.08,.12,.18])for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=player.x+Math.cos(a)*radius,z=player.z+Math.sin(a)*radius;
  if(!solid(x,z))return {x,z};
 }
 return {x:player.x,z:player.z};
}
// Interior third-person camera stays inside the actual architectural envelope.
// It looks into the room rather than from behind an open cutaway facade.
// Overview remains a separate explicit control so inspection is never trapped.
export function immersiveRoomCamera({player,yaw,zoom=1,room,aspect=1.6,continuous=Boolean(room.architecture)}){
 const blocked=(x,z)=>enclosedCameraBlocked(room,x,z,aspect,{continuous});
 const desired=Math.max(2.4,Math.min(5.5,room.depth*.35))*zoomDistance(zoom,0);
 const d=clearCameraDistance(player.x,player.z,yaw,desired,blocked);
 const dir=[Math.sin(yaw),Math.cos(yaw)];
 const eye=[player.x+dir[0]*d,Math.min(room.height-.32,2.38+Math.min(2,d)*.1),player.z+dir[1]*d];
 const ahead=Math.max(1.0,Math.min(3.0,2.9-d*.21));
 const center=[player.x-dir[0]*ahead,Math.min(room.height-.45,1.72+(aspect<1?.26:.42)),player.z-dir[1]*ahead];
 return {eye,center,distance:d,desired,fov:aspect<1?Math.PI/2.2:Math.PI/2.5};
}

// Explicit perspective and pitch are independent. In very tight places the
// trailing orbit uses the same subjective view temporarily, without changing
// the requested camera mode. Returning to a clear aisle restores follow.
export function enclosedRoomCamera({player,yaw,zoom=1,room,aspect=1.6,elevation=null,jump=0,firstPerson=false,continuous=Boolean(room.architecture)}){
 const special=room.materialScene||room.archiveScene||room.architecture?.startsWith('museum')||room.id==='recovery-clinic';
 const fov=room.architecture==='museum-corridor'?Math.PI/2.75:Math.PI/3;
 const blocked=(x,z)=>enclosedCameraBlocked(room,x,z,aspect,{continuous});
 let pose=special?{...followCamera({player,yaw,zoom,room,aspect,isBlocked:blocked}),fov}:immersiveRoomCamera({player,yaw,zoom,room,aspect,continuous});
 if(room.materialScene){pose.center=[player.x-Math.sin(yaw)*2.1,2.65,player.z-Math.cos(yaw)*2.1];pose.eye[1]=Math.max(2.4,pose.eye[1]);pose.fov=Math.PI/2.5;}
 if(room.archiveScene){pose.center=[player.x-Math.sin(yaw)*3.4,3.25,player.z-Math.cos(yaw)*3.4];pose.eye[1]=Math.max(2.5,pose.eye[1]);pose.fov=Math.PI/2.5;}
 const eyeView=firstPerson||pose.distance<MIN_FOLLOW_DISTANCE||blocked(pose.eye[0],pose.eye[2]);
 if(eyeView){
  const at=subjectiveAnchor(room,player,aspect,continuous),y=Math.min(room.height-.38,1.72+clamp(Number.isFinite(jump)?jump:0,0,2));
  pose.eye=[at.x,y,at.z];
  pose.center=[at.x-Math.sin(yaw)*2,y,at.z-Math.cos(yaw)*2];
  pose.fov=subjectiveFov(aspect,zoom);
 }
 pose.eye[1]=Math.min(room.height-.32,pose.eye[1]);
 if(Number.isFinite(elevation))pose.center=aimElevation(pose.center,pose.eye,elevation);
 return {...pose,eyeView,automatic:eyeView&&!firstPerson};
}
// Narrow stairs use the actual connector bounds and tread height, while C,
// pitch and zoom remain available. Eye level tracks each physical stair.
export function enclosedConnectorCamera({player,yaw,zoom=1,aspect=1.6,walkable,height,firstPerson=false,elevation=null}){
 const clearance=roomDoorCameraClearance(aspect);
 const d=clearCameraDistance(player.x,player.z,yaw,2.6*zoomDistance(zoom,0),(x,z)=>!walkable(x,z,clearance));
 const eyeView=firstPerson||d<MIN_FOLLOW_DISTANCE,dir=[Math.sin(yaw),Math.cos(yaw)],base=height(player.x);
 const x=player.x+(eyeView?0:dir[0]*d),z=player.z+(eyeView?0:dir[1]*d);
 const y=eyeView?base+1.68:Math.max(base+1.85,height(x)+1.72);
 const eye=[x,y,z];
 let center=eyeView?[player.x-dir[0]*2,base+1.68,player.z-dir[1]*2]:[player.x-dir[0]*.75,base+1.43,player.z-dir[1]*.75];
 if(Number.isFinite(elevation))center=aimElevation(center,eye,elevation);
 return {eye,center,eyeView,automatic:eyeView&&!firstPerson,distance:d,fov:eyeView?subjectiveFov(aspect,zoom):aspect<1?Math.PI/2.5:Math.PI/2.75};
}

// Ordinary street walking only. The position is the actual locomotion anchor;
// the close rear camera uses the same horizontal collision sweep as legacy Follow.
// Ground is the authored walking surface measured under the player; a rear
// camera above another slope also respects the measured ground below its eye.
export function streetWalkCamera({player,yaw,zoom=1,aspect=1.6,ground=0,jump=0,firstPerson=true,isBlocked,groundAt,previousDistance=null,dt=0,elevation=null}){
 const base=Number.isFinite(ground)?ground:0,up=clamp(Number.isFinite(jump)?jump:0,0,2);
 const desired=3.4*zoomDistance(zoom,0);
 const d=firstPerson?0:recoverFollowDistance(previousDistance,clearCameraDistance(player.x,player.z,yaw,desired,isBlocked),dt);
 const eyeView=firstPerson||d<MIN_FOLLOW_DISTANCE;
 const dir=[Math.sin(yaw),Math.cos(yaw)],x=player.x+(eyeView?0:dir[0]*d),z=player.z+(eyeView?0:dir[1]*d);
 const localGround=typeof groundAt==='function'?groundAt(x,z):base;
 const y=eyeView?base+1.72+up:Math.max(base+1.95+up*.35,(Number.isFinite(localGround)?localGround:base)+1.65);
 const eye=[x,y,z];
 let center=eyeView?[x-dir[0]*2,y,z-dir[1]*2]:[player.x-dir[0]*.55,base+1.45+up*.45,player.z-dir[1]*.55];
 if(Number.isFinite(elevation))center=aimElevation(center,eye,elevation);
 return {eye,center,eyeView,automatic:eyeView&&!firstPerson,distance:d,desired,fov:eyeView?subjectiveFov(aspect,zoom):aspect<1?Math.PI/2.5:Math.PI/3};
}
export function streetWalkCameraEligible({inside=false,driving=false,flying=false,electric=false,overview=false,wide=false,inspection=false,screen=false,intro=false,film=false,conversation=false,recovery=false,special=false}={}){
 return !inside&&!driving&&!flying&&!electric&&!overview&&!wide&&!inspection&&!screen&&!intro&&!film&&!conversation&&!recovery&&!special;
}

// Short exterior action label only: the existing interior labels stay unchanged.
const streetBehindCopy={
 fr:['Derrière','Vue rapprochée derrière le personnage (C)'],
 en:['Behind','Close view behind the character (C)'],
 es:['Detrás','Vista cercana detrás del personaje (C)'],
 de:['Dahinter','Nahe Ansicht hinter der Figur (C)'],
 ru:['Сзади','Близкий вид за персонажем (C)'],
 uk:['Позаду','Близький вигляд позаду персонажа (C)'],
 zh:['身后','角色身后近景视角（C）'],
 ar:['خلف','منظور قريب خلف الشخصية (C)']
};
export function streetBehindLabels(lang){
 const l=Object.hasOwn(streetBehindCopy,lang)?lang:'fr',r=streetBehindCopy[l];return {lang:l,short:r[0],key:r[0]+' · C',aria:r[1]};
}
