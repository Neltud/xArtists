import {formContains} from './city-room-forms.mjs';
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
export function roomDoorCameraBlocked(room,x,z,aspect=1.6){
 if(room.retail)return false;
 const r=roomDoorCameraClearance(aspect);
 return (room.portals||[]).some(p=>{
  const f=innerDoorFrame(room,p,Boolean(room.architecture));if(!f)return false;
  const dx=x-f.x,dz=z-f.z,out=dx*f.nx+dz*f.nz,across=dx*f.tx+dz*f.tz;
  return Math.abs(across)<1.40+r&&out> -.21-r&&out<museumDoorWidth/2+.18+r;
 });
}
// Cutaway geometry remains available away from entrances; furniture, screen,
// side/rear walls and the physical portal envelope obstruct the follow orbit.
export function roomCameraBlocked(room,x,z,aspect=1.6){
 const r=.18
 return Math.abs(x)>room.width/2-r||z< -room.depth/2+r||(['museum-corridor','museum-gallery','module-floor'].includes(room.architecture)&&z>room.depth/2-r)||
  roomDoorCameraBlocked(room,x,z,aspect)||
  (Math.abs(x)<2.82+r&&Math.abs(z-(room.terminal.z-1.6))<.12+r)||
  [...room.objects,...(room.fixtures||[])].some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)
}
export function followCamera({player,yaw,zoom=1,room=null,driving=false,aspect=1.6,isBlocked}){
 const center=[player.x,driving?1.05:1.35,player.z]
 const desired=(room?Math.max(7.5,6.8/Math.max(.7,aspect)):driving?11:7)*zoomDistance(zoom,0)
 const distance=clearCameraDistance(player.x,player.z,yaw,desired,isBlocked)
 // No artificial backward nudge into a doorway when the player is already
 // at a threshold. Keep the eye on the walkable anchor and aim inward.
 if(room&&distance===0){
  const eye=[player.x,Math.min(room.height-.32,2.38),player.z];
  return {center:[player.x-Math.sin(yaw)*1.25,Math.min(room.height-.45,1.65),player.z-Math.cos(yaw)*1.25],eye,distance,desired};
 }
 // A close wall raises the eye instead of letting the view intersect the
 // avatar. Tiny nonzero horizontal offset keeps the view basis defined.
 const horizontal=Math.max(.08,distance),rise=.34+horizontal*.22+(horizontal<1.3?(1.3-horizontal)*.9:0)
 return {center,eye:[player.x+Math.sin(yaw)*horizontal,center[1]+rise,player.z+Math.cos(yaw)*horizontal],distance,desired}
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

// Interior third-person camera stays inside the actual architectural envelope.
// It looks into the room rather than from behind an open cutaway facade.
// Overview remains a separate explicit control so inspection is never trapped.
export function immersiveRoomCamera({player,yaw,zoom=1,room,aspect=1.6}){
 const blocked=(x,z)=>roomCameraBlocked(room,x,z,aspect)||z>room.depth/2-.22||Math.abs(x)>room.width/2-.22||z< -room.depth/2+.22||!!(room.form&&!room.retail&&!room.architecture&&!formContains(room.form,x,z,.17));
 const desired=Math.max(2.4,Math.min(5.5,room.depth*.35))*zoomDistance(zoom,0);
 const d=clearCameraDistance(player.x,player.z,yaw,desired,blocked);
 const back=d,dir=[Math.sin(yaw),Math.cos(yaw)];
 const eye=[player.x+dir[0]*back,Math.min(room.height-.32,2.38+Math.min(2,d)*.1),player.z+dir[1]*back];
 // More breathing room above the player: horizon and architectural details
 // stay within the screen while the player remains in the lower third.
 const ahead=Math.max(1.0,Math.min(3.0,2.9-d*.21));
 const center=[player.x-dir[0]*ahead,Math.min(room.height-.45,1.72+(aspect<1?.26:.42)),player.z-dir[1]*ahead];
 return {eye,center,distance:d,desired,fov:aspect<1?Math.PI/2.2:Math.PI/2.5};
}
