import test from 'node:test';
import assert from 'node:assert/strict';
import {introScenes,introIndex,introPose} from '../public/game/city-intro.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
test('intro shows real locations and bounds the camera to the real interior',()=>{
 for(const scene of introScenes){
  const b=buildings.find(b=>b.id===scene.place);assert.ok(b);
  const room=scene.exterior?null:roomFor(b,'hall');
  for(const phase of [-1,0,.5,1,2])for(const aspect of [.46,1.66]){
   const {eye,center,fov}=introPose(scene,b,room,phase,aspect);
   assert.ok([...eye,...center,fov].every(Number.isFinite));
   if(room){assert.ok(Math.abs(eye[0])<room.width/2);assert.ok(Math.abs(eye[2])<room.depth/2);assert.ok(eye[1]>0&&eye[1]<room.height)}
  }
 }
 assert.equal(introIndex(0,-1),0);assert.equal(introIndex(5,1),5);
});
test('finance scenes explicitly distinguish demonstration from an action',()=>{
 assert.match(introScenes.find(s=>s.id==='trading').copy,/Aucun ordre réel/);
 assert.match(introScenes.find(s=>s.id==='staking').copy,/Aucun dépôt/);
 assert.match(introScenes.find(s=>s.id==='dao').copy,/Aucun vote émis, aucune signature/);
});
