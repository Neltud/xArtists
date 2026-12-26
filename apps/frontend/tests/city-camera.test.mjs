import {test} from 'node:test'
import assert from 'node:assert/strict'
import {zoomDistance,clearCameraDistance,roomCameraBlocked,followCamera,avatarFacing} from '../public/game/city-camera.mjs'
import {buildings,blocked} from '../public/game/city-map.mjs'
import {interiorFor} from '../public/game/city-life.mjs'
const close=(a,b)=>assert(Math.abs(a-b)<1e-8)
test('camera zoom remains bounded and reversible, even on large wheel and pinch inputs',()=>{
 assert.equal(zoomDistance(1,-100),.6)
 assert.equal(zoomDistance(1,100),1.8)
 close(zoomDistance(zoomDistance(1,-1),1),1)
 assert.equal(zoomDistance(NaN,NaN),1)
})
test('follow sweep stops before the first obstruction, not only the endpoint',()=>{
 const obstacle=(x,z)=>z>=2&&z<=3
 const d=clearCameraDistance(0,0,0,7,obstacle)
 assert(d>1.8&&d<2)
 assert.equal(clearCameraDistance(0,0,0,7,()=>true),0)
 assert.equal(clearCameraDistance(0,0,0,7,()=>false),7)
})
test('third person follows the avatar, zooms and faces actual movement',()=>{
 const player={x:12,z:21},config={player,yaw:0,isBlocked:()=>false}
 const normal=followCamera(config),near=followCamera({...config,zoom:.6})
 assert.deepEqual(normal.center,[12,1.35,21]);assert(normal.eye[2]>player.z)
 assert(near.distance<normal.distance)
 const reverse=followCamera({...config,yaw:Math.PI})
 assert(reverse.eye[2]<player.z)
 for(const h of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  close(Math.sin(avatarFacing(h)),Math.sin(h))
  close(Math.cos(avatarFacing(h)),-Math.cos(h))
 }
})
test('all 48 room entries support finite follow poses and walls stop orbit rays',()=>{
 for(const b of buildings){
  const room=interiorFor(b)
  assert(!roomCameraBlocked(room,room.entry.x,room.entry.z))
  assert(roomCameraBlocked(room,0,-room.depth/2))
  assert(roomCameraBlocked(room,room.width/2,2))
  assert(roomCameraBlocked(room,0,room.terminal.z-1.6))
  for(const zoom of [.6,1,1.8])for(let n=0;n<16;n++){
   const yaw=n*Math.PI/8,pose=followCamera({player:room.entry,yaw,zoom,room,isBlocked:(x,z)=>roomCameraBlocked(room,x,z)})
   assert(pose.eye.every(Number.isFinite),b.id)
   assert(pose.distance>0,b.id)
   assert(!roomCameraBlocked(room,pose.eye[0],pose.eye[2]),b.id)
  }
  for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const pose=followCamera({player:b.door,yaw,isBlocked:(x,z)=>blocked(x,z,.18)})
   assert(!blocked(pose.eye[0],pose.eye[2],.18),b.id)
  }
 }
})

import {aimElevation,cameraElevation,dragElevation} from '../public/game/city-camera.mjs';
test('absolute sky elevation works even when camera is close to an obstacle',()=>{
 for(const eye of [[0,4,7],[0,2.7,.08]]){const center=[0,1.35,0],up=aimElevation(center,eye,1.48);assert(Math.abs(cameraElevation(up,eye)-1.48)<1e-8);assert(up.every(Number.isFinite));assert.deepEqual(aimElevation(center,eye,null),center)}
 assert(dragElevation(-.3,-160,320)>1.2);assert(dragElevation(.3,160,320)<-1.2);assert.equal(dragElevation(1.48,-500,320),1.48);
});

import {immersiveRoomCamera} from '../public/game/city-camera.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {formContains} from '../public/game/city-room-forms.mjs';
test('immersive room camera stays below ceiling and within actual physical envelope at every entry',()=>{
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z);if(r.archiveScene||r.materialScene||r.architecture?.startsWith('museum'))continue;
  for(const aspect of [.6,1.6])for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const pose=immersiveRoomCamera({player:r.entry,yaw,room:r,aspect});
   assert(pose.eye.every(Number.isFinite)&&pose.center.every(Number.isFinite));assert(pose.eye[1]<r.height-.25);
   assert(Math.abs(pose.eye[0])<r.width/2&&Math.abs(pose.eye[2])<r.depth/2,b.id+z);
   if(r.form&&!r.retail&&!r.architecture)assert(formContains(r.form,pose.eye[0],pose.eye[2],0),b.id+z+' physical form');
  }
 }
});
