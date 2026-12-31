// Shared local archaeology navigation. Coordinates and collision primitives
// come from the ACTUAL scene adapter, never inferred monument geometry.
// Local world convention: x east, z south; Three.js yaw 0 faces north (-z).
const TAU=Math.PI*2;
const finite=Number.isFinite;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const wrapAngle=r=>finite(r)?((r+Math.PI)%TAU+TAU)%TAU-Math.PI:0;
const deg=r=>r*180/Math.PI;
const compassDeg=r=>((deg(r)%360)+360)%360;
const rad=d=>d*Math.PI/180;
const point=p=>p&&finite(p.x)&&finite(p.z);

export function objectiveBearing(position,target,yaw=0,{arrivalRadius=2.2}={}){
 if(!point(position)||!point(target)||!finite(yaw)||!finite(arrivalRadius)||arrivalRadius<0)return null;
 const dx=target.x-position.x,dz=target.z-position.z,distance=Math.hypot(dx,dz),heading=compassDeg(-yaw);
 const near=distance<=arrivalRadius;
 if(distance<1e-8)return Object.freeze({targetId:target.id??null,distanceMeters:0,bearingDegrees:null,headingDegrees:heading,relativeDegrees:0,turn:'reach',near:true,targetYaw:wrapAngle(yaw)});
 const bearing=Math.atan2(dx,-dz),targetYaw=wrapAngle(-bearing),relativeDegrees=deg(wrapAngle(bearing+yaw));
 const turn=near?'reach':Math.abs(relativeDegrees)<=15?'forward':relativeDegrees>0?'right':'left';
 return Object.freeze({targetId:target.id??null,distanceMeters:distance,bearingDegrees:compassDeg(bearing),headingDegrees:heading,relativeDegrees,turn,near,targetYaw});
}
export function orientToObjective(position,target,yaw=0){
 const q=objectiveBearing(position,target,yaw);
 return q?q.targetYaw:wrapAngle(yaw)
}
export function look360({yaw=0,pitch=0}={},dx=0,dy=0,{sensitivity=.004,pitchLimit=1.30}={}){
 if(![yaw,pitch,dx,dy,sensitivity,pitchLimit].every(finite)||sensitivity<0||pitchLimit<=0||pitchLimit>=Math.PI/2)throw TypeError('invalid camera look');
 return Object.freeze({yaw:wrapAngle(yaw-dx*sensitivity),pitch:clamp(pitch-dy*sensitivity,-pitchLimit,pitchLimit)});
}
export function turnHeading({yaw=0,pitch=0}={},clockwiseDegrees=0){
 if(![yaw,pitch,clockwiseDegrees].every(finite))throw TypeError('invalid heading');
 return Object.freeze({yaw:wrapAngle(yaw-rad(clockwiseDegrees)),pitch});
}

// Collision helpers for already-authored collision primitives (e.g. scene
// walls, furniture and real dynamic NPC positions). These are not generated
// automatically from a DEM, a photograph, or a proposed monument name.
export function createSceneDiscCollision({boxes=[],circles=()=>[],additional=()=>false}={}){
 if(!Array.isArray(boxes)||boxes.some(b=>!point(b)||!finite(b.halfX)||!finite(b.halfZ)||b.halfX<0||b.halfZ<0)||typeof circles!=='function'||typeof additional!=='function')throw TypeError('invalid collision adapter');
 const fixed=boxes.map(b=>Object.freeze({...b}));
 return (x,z,radius=.35)=>{
  if(![x,z,radius].every(finite)||radius<0)return true;
  try{
   if(additional(x,z,radius)!==false)return true;
   for(const b of fixed){
    const dx=Math.max(0,Math.abs(x-b.x)-b.halfX),dz=Math.max(0,Math.abs(z-b.z)-b.halfZ);
    if(Math.hypot(dx,dz)<=radius+1e-8)return true
   }
   const live=circles();
   if(!Array.isArray(live))return true;
   for(const c of live){
    if(!point(c)||!finite(c.radius)||c.radius<0)return true;
    if(Math.hypot(x-c.x,z-c.z)<=radius+c.radius+1e-8)return true
   }
   return false
  }catch{return true}
 }
}

// Ground-conforming disc sweep (capsule footprint). Every movement uses
// small substeps, finite ground, radius bounds and optional scene collision.
// A steep/interrupted surface stops movement; orthogonal slide is attempted.
export function createNavigationWalker({floorAt,blocked=()=>false,bounds,origin={x:0,z:0},radius=.35,eyeHeight=1.65,speed=5.2,maxSlope=.75,maxStep=.22}={}){
 if(typeof floorAt!=='function'||typeof blocked!=='function'||!point(origin)||!bounds||![bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ,radius,eyeHeight,speed,maxSlope,maxStep].every(finite)||bounds.maxX-bounds.minX<=2*radius||bounds.maxZ-bounds.minZ<=2*radius||radius<=0||eyeHeight<=radius||speed<=0||maxSlope<=0||maxStep<=0||maxStep>radius)throw TypeError('invalid navigation walker');
 const ground=(x,z)=>{try{let y=floorAt(x,z);return finite(y)?y:null}catch{return null}};
 const allowed=(x,z)=>{
  if(x-radius<bounds.minX-1e-8||x+radius>bounds.maxX+1e-8||z-radius<bounds.minZ-1e-8||z+radius>bounds.maxZ+1e-8)return {ok:false,reason:'scene_boundary'};
  let y=ground(x,z);if(y===null)return {ok:false,reason:'ground_unavailable'};
  // Check footprint samples against unavailable/steep ground. This prevents
  // a viewpoint advancing beyond the actual terrain edge.
  for(let i=0;i<8;i++){const a=radius*Math.cos(i*Math.PI/4),b=radius*Math.sin(i*Math.PI/4);
   const h=ground(x+a,z+b);
   if(h===null)return {ok:false,reason:'ground_unavailable'};
   if(Math.abs(h-y)>maxSlope*radius+.025)return {ok:false,reason:'ground_slope'}
  }
  try{if(blocked(x,z,radius)!==false)return {ok:false,reason:'scene_collision'}}catch{return {ok:false,reason:'scene_collision'}}
  return {ok:true,y}
 };
 const initial=allowed(origin.x,origin.z);if(!initial.ok)throw Error('blocked walk origin: '+initial.reason);
 let x=origin.x,z=origin.z,y=initial.y,walked=0,lastCollision=null;
 const snapshot=()=>Object.freeze({x,z,groundY:y,eyeY:y+eyeHeight,walkedMeters:walked,radius,lastCollision,firstPersonDefault:true});
 function attempt(dx,dz){
  let d=Math.hypot(dx,dz);if(d<1e-10)return {ok:true,moved:0};
  const q=allowed(x+dx,z+dz);
  if(!q.ok)return {ok:false,reason:q.reason,moved:0};
  if(Math.abs(q.y-y)>maxSlope*d+.002)return {ok:false,reason:'ground_slope',moved:0};
  x+=dx;z+=dz;y=q.y;walked+=d;return {ok:true,moved:d}
 }
 function walk({forward=0,right=0,yaw=0,dt=0}={}){
  if(![forward,right,yaw,dt].every(finite)||dt<=0||dt>.2||Math.abs(forward)>1||Math.abs(right)>1)return {ok:false,reason:'invalid_motion',state:snapshot()};
  lastCollision=null;
  const norm=Math.max(1,Math.hypot(forward,right)),k=speed*dt/norm,
    dx=(Math.cos(yaw)*right-Math.sin(yaw)*forward)*k,
    dz=(-Math.sin(yaw)*right-Math.cos(yaw)*forward)*k,
    count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/maxStep)),sx=dx/count,sz=dz/count;
  let moved=0;for(let i=0;i<count;i++){
   let step=attempt(sx,sz);if(step.ok){moved+=step.moved;continue}
   lastCollision=step.reason;
   // If a wall obstructs one axis, slide along the remaining axis, without
   // tunnelling through the wall or increasing traversal speed.
   if(Math.abs(sx)>1e-10&&Math.abs(sz)>1e-10){
    const horizontal=Math.abs(sx)>=Math.abs(sz);let slide=horizontal?attempt(sx,0):attempt(0,sz);
    if(!slide.ok)slide=horizontal?attempt(0,sz):attempt(sx,0);
    moved+=slide.moved;
   }
  }
  return {ok:moved>0||(!forward&&!right),movedMeters:moved,collision:lastCollision,state:snapshot()}
 }
 return Object.freeze({snapshot,walk})
}

// First-person unless an actual avatar and collision callback exist. Rear
// camera path is swept to avoid looking through existing walls. Fallback is
// the player's eye; never relocate the player to place a camera.
export function resolveNavigationCamera(pose,look={},options={}){
 const {mode='first-person',avatarAvailable=false,blocked,floorAt,rearDistance=2.45,rearHeight=1.95,cameraRadius=.18}=options;
 if(!point(pose)||!finite(pose.groundY)||!finite(pose.eyeY)||!finite(look.yaw??0)||!finite(look.pitch??0))throw TypeError('invalid camera pose');
 const yaw=wrapAngle(look.yaw??0),pitch=clamp(look.pitch??0,-1.30,1.30);
 const first=Object.freeze({mode:'first-person',position:Object.freeze([pose.x,pose.eyeY,pose.z]),yaw,pitch,avatarVisible:false});
 if(mode!=='close-rear'||!avatarAvailable||typeof blocked!=='function'||typeof floorAt!=='function'||![rearDistance,rearHeight,cameraRadius].every(finite)||rearDistance<.9||rearDistance>4||rearHeight<=0||cameraRadius<=0)return first;
 const end=[pose.x+Math.sin(yaw)*rearDistance,pose.groundY+rearHeight,pose.z+Math.cos(yaw)*rearDistance];
 const n=Math.ceil(rearDistance/.16);
 try{for(let i=1;i<=n;i++){
  const t=i/n,x=pose.x+(end[0]-pose.x)*t,y=pose.eyeY+(end[1]-pose.eyeY)*t,z=pose.z+(end[2]-pose.z)*t,ground=floorAt(x,z);
  if(!finite(ground)||ground+cameraRadius>y||blocked(x,z,cameraRadius)!==false)return first;
 }}catch{return first}
 return Object.freeze({mode:'close-rear',position:Object.freeze(end),yaw,pitch,avatarVisible:true})
}

// For existing game engines that already own player state/speed and their
// proven centre bounds, use this thin planar sweep instead of replacing their
// movement model. canMove(x,z) is the scene's existing collision contract.
export function sweepPlanarMovement(position,delta,{canMove,maxStep=.15}={}){
 if(!point(position)||!point(delta)||typeof canMove!=='function'||!finite(maxStep)||maxStep<=0||maxStep>.35)return null;
 const n=Math.max(1,Math.ceil(Math.hypot(delta.x,delta.z)/maxStep));if(n>100)return null;
 let x=position.x,z=position.z,travelled=0,blocked=false;
 const test=(dx,dz)=>{let nx=x+dx,nz=z+dz;try{if(canMove(nx,nz)!==true)return false}catch{return false}x=nx;z=nz;travelled+=Math.hypot(dx,dz);return true};
 const sx=delta.x/n,sz=delta.z/n;
 for(let i=0;i<n;i++){
  if(test(sx,sz))continue;blocked=true;
  if(Math.abs(sx)>1e-10&&Math.abs(sz)>1e-10){
   if(Math.abs(sx)>=Math.abs(sz)){if(!test(sx,0))test(0,sz)}
   else if(!test(0,sz))test(sx,0)
  }
 }
 return Object.freeze({x,z,travelled,blocked});
}
