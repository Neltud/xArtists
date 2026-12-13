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
// The front is deliberately open in the cutaway room geometry. Furniture,
// screen, side and rear walls still obstruct the third-person camera.
export function roomCameraBlocked(room,x,z){
 const r=.18
 return Math.abs(x)>room.width/2-r||z< -room.depth/2+r||(room.architecture==='museum-corridor'&&z>room.depth/2-r)||
  (Math.abs(x)<2.82+r&&Math.abs(z-(room.terminal.z-1.6))<.12+r)||
  room.objects.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)
}
export function followCamera({player,yaw,zoom=1,room=null,driving=false,aspect=1.6,isBlocked}){
 const center=[player.x,driving?1.05:1.35,player.z]
 const desired=(room?Math.max(7.5,6.8/Math.max(.7,aspect)):driving?11:7)*zoomDistance(zoom,0)
 const distance=clearCameraDistance(player.x,player.z,yaw,desired,isBlocked)
 // A close wall raises the eye instead of letting the view intersect the
 // avatar. Tiny nonzero horizontal offset keeps the view basis defined.
 const horizontal=Math.max(.08,distance),rise=.34+horizontal*.22+(horizontal<1.3?(1.3-horizontal)*.9:0)
 return {center,eye:[player.x+Math.sin(yaw)*horizontal,center[1]+rise,player.z+Math.cos(yaw)*horizontal],distance,desired}
}
export const avatarFacing=heading=>Math.PI-heading
