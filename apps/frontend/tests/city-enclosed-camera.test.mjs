import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enclosedRoomCamera,enclosedConnectorCamera,roomDoorCameraClearance} from '../public/game/city-camera.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,insideMove} from '../public/game/city-life.mjs';
import {museumWorld,connectorWalkable,connectorHeight,connectorMove} from '../public/game/city-museum-world.mjs';
import {formContains} from '../public/game/city-room-forms.mjs';
test('every walkable sampled room pose stays behind physical walls and below ceiling at all zooms and aspects',()=>{
 let n=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const room=roomFor(b,z);
  for(const x of [-room.width/2+.6,0,room.width/2-.6])for(const pz of [-room.depth/2+.6,0,room.depth/2-.6]){
   if(insideBlocked(room,x,pz))continue;
   for(const aspect of [.6,1.6,3.36])for(const zoom of [.6,1,1.8])for(let i=0;i<8;i++){
    const player={x,z:pz},yaw=i*Math.PI/4,p=enclosedRoomCamera({player,yaw,zoom,room,aspect});
    assert(p.eye.every(Number.isFinite)&&p.center.every(Number.isFinite));
    assert(Math.hypot(...p.eye.map((v,i)=>v-p.center[i]))>.08);
    assert(p.eye[1]<=room.height-.31,b.id+':'+z+' ceiling');
    assert(Math.abs(p.eye[0])<room.width/2&&Math.abs(p.eye[2])<room.depth/2,b.id+':'+z+' wall');
    if(room.form&&!room.retail&&!room.architecture)assert(formContains(room.form,p.eye[0],p.eye[2],0));
    n++;
   }
  }
 }
 assert(n>50000);console.log('Sampled actual room poses:',n);
});
test('eye-level mode preserves movement, jump and ceiling limits',()=>{
 const room=roomFor(buildings.find(b=>b.id==='museum'),'hall'),p={...room.entry},next=insideMove(room,p,0,-.25);
 const view=enclosedRoomCamera({player:next,yaw:0,room,firstPerson:true,elevation:0,jump:.4});
 assert(view.eyeView&&!view.automatic);assert.equal(view.eye[0],next.x);assert.equal(view.eye[2],next.z);assert.equal(view.eye[1],2.12);
 assert.deepEqual(p,room.entry);assert(next.z<p.z);
 const up=enclosedRoomCamera({player:next,yaw:0,room,firstPerson:true,elevation:1.48,jump:2});
 assert(up.eyeView&&!up.automatic);assert(up.eye[1]<=room.height-.32);assert(up.center[1]>up.eye[1]);
 // Pitch should not switch a safe trailing view into explicit eye mode.
 const tilted=enclosedRoomCamera({player:next,yaw:0,room,firstPerson:false,elevation:.34,jump:.4});
 assert(!tilted.eyeView&&!tilted.automatic);assert(tilted.center[1]>tilted.eye[1]);
 assert.deepEqual(p,room.entry);assert(next.z<p.z);
});
test('actual continuous stairs and corridors: no camera tunnelling, eye clears treads, no change to walking',()=>{
 let n=0,stairs=0;
 for(const b of buildings){
  const world=museumWorld(b);if(!world)continue;
  for(const link of Object.values(world.links)){
   if(link.steps)stairs++;
   for(const box of link.rects){
    const [x0,z0,x1,z1]=box;
    for(let x=x0+.55;x<=x1-.5;x+=.42)for(let z=z0+.55;z<=z1-.5;z+=.44){
     if(!connectorWalkable(link,x,z))continue;
     const player={x,z};
     for(const aspect of [.6,1.6,3.36])for(let k=0;k<8;k++)for(const firstPerson of [false,true]){
      const view=enclosedConnectorCamera({player,yaw:k*Math.PI/4,zoom:1.8,aspect,walkable:(x,z,r)=>connectorWalkable(link,x,z,r),height:x=>connectorHeight(link,x),firstPerson});
      assert(connectorWalkable(link,view.eye[0],view.eye[2],roomDoorCameraClearance(aspect)));
      assert(view.eye[1]>=connectorHeight(link,view.eye[0])+1.65);
      assert(view.eye.every(Number.isFinite)&&view.center.every(Number.isFinite));
      if(firstPerson){assert(view.eyeView);assert.equal(view.eye[0],x);assert.equal(view.eye[2],z);}
      n++;
     }
     assert.deepEqual(player,{x,z});
     const moved=connectorMove(link,player,.06,0);assert(connectorWalkable(link,moved.x,moved.z));
    }
   }
  }
 }
 assert(stairs>3);assert(n>3000);console.log('Sampled actual connector poses:',n);
});
