import test from 'node:test';
import assert from 'node:assert/strict';
import {streetWalkCamera,streetWalkCameraEligible,cameraElevation,roomDoorCameraClearance,streetBehindLabels} from '../public/game/city-camera.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
const eps=1e-8,close=(a,b)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
test('street eyes use real player anchor, eye height, full rotation, pitch and jump',()=>{
 const player={x:4,z:9},snapshot={...player};
 for(const aspect of [.46,1.77,3])for(let n=0;n<36;n++)for(const elevation of [-1.3,0,1.48]){
  const yaw=n*Math.PI/18,p=streetWalkCamera({player,yaw,ground:2.1,jump:.8,aspect,elevation,isBlocked:()=>false});
  assert(p.eyeView&&!p.automatic);close(p.eye[0],player.x);close(p.eye[1],2.1+1.72+.8);close(p.eye[2],player.z);
  close(cameraElevation(p.center,p.eye),elevation);const dx=p.center[0]-p.eye[0],dz=p.center[2]-p.eye[2],d=Math.hypot(dx,dz);close(dx/d,-Math.sin(yaw));close(dz/d,-Math.cos(yaw));
 }
 assert.deepEqual(player,snapshot);
});
test('close follow checks the swept ray, retracts to eyes without changing request, then recovers',()=>{
 const player={x:0,z:0},cfg={player,yaw:0,firstPerson:false,ground:2,jump:0};
 const rear=streetWalkCamera({...cfg,isBlocked:()=>false});assert(!rear.eyeView);close(rear.distance,3.4);close(rear.eye[2],3.4);
 const wall=streetWalkCamera({...cfg,isBlocked:(x,z)=>z>=.6&&z<.8});assert(wall.eyeView&&wall.automatic);close(wall.eye[2],0);
 const easing=streetWalkCamera({...cfg,isBlocked:()=>false,previousDistance:wall.distance,dt:.02});assert(easing.distance>wall.distance&&easing.distance<rear.distance);
 const higher=streetWalkCamera({...cfg,isBlocked:()=>false,groundAt:()=>4});assert(higher.eye[1]>=5.65);
});
test('actual route geometry: at every sampled walkable guide/market approach, camera does not tunnel',()=>{
 const start={x:0,z:0};let samples=0;
 for(const id of ['guide','market','studio','museum']){const goal=buildings.find(b=>b.id===id);assert(goal);const path=findRoute(start,goal.door);assert(path.length>1);
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/2));
   for(let j=0;j<=n;j++){const player={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n};if(blocked(player.x,player.z,.55))continue;
    for(const aspect of [.46,1.77])for(let k=0;k<8;k++){const yaw=k*Math.PI/4,solid=(x,z)=>blocked(x,z,roomDoorCameraClearance(aspect));
     const p=streetWalkCamera({player,yaw,aspect,firstPerson:false,isBlocked:solid});
     if(!p.eyeView){const d=p.distance,count=Math.ceil(d/.12);for(let s=1;s<=count;s++)assert(!solid(player.x+Math.sin(yaw)*d*s/count,player.z+Math.cos(yaw)*d*s/count),id+' swept camera collision');}
     else {close(p.eye[0],player.x);close(p.eye[2],player.z);}
     assert(p.eye.every(Number.isFinite)&&p.center.every(Number.isFinite));samples++;
    }
   }
  }
 }
 assert(samples>1000);
});
test('only ordinary walk overrides authored scenes, all legacy exceptions remain exclusive',()=>{
 assert(streetWalkCameraEligible());
 for(const key of ['inside','driving','flying','electric','overview','wide','inspection','screen','intro','film','conversation','recovery','special'])assert(!streetWalkCameraEligible({[key]:true}),key);
});
test('physical ground steps and the eight exterior action labels remain explicit',()=>{
 const player={x:2,z:5};
 for(const ground of [0,.15,.6,1.7,4.25])for(const jump of [0,.4,1.2]){
  const pose=streetWalkCamera({player,yaw:.7,ground,jump,isBlocked:()=>false});
  close(pose.eye[1],ground+1.72+jump);close(pose.center[1],pose.eye[1]);
 }
 for(const lang of ['fr','en','es','de','ru','uk','zh','ar']){const labels=streetBehindLabels(lang);assert.equal(labels.lang,lang);assert(labels.key.includes('C')&&labels.short&&labels.aria);}
 assert.equal(streetBehindLabels('fr').short,'Derrière');
});
