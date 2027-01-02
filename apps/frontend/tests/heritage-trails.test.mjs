import test from 'node:test';
import assert from 'node:assert/strict';
import {move,guide,route} from '../public/game/heritage/trails/trail.mjs';

test('all three beacons reachable by following the heading indicator',()=>{
 let pos={x:0,z:15};
 assert.equal(route.length,3);
 for(let i=0;i<route.length;i++){
  const yaw=-guide(pos,i,0).angle;
  for(let n=0;n<600&&guide(pos,i,yaw).distance>=1.6;n++)
   pos=move(pos,1,0,yaw,1/60);
  assert(guide(pos,i,yaw).distance<1.6);
 }
 assert.equal(guide(pos,3,0),null);
});
test('diagonal speed, long frames and promenade boundaries',()=>{
 const p=move({x:0,z:0},1,1,0,9);
 assert(Math.abs(Math.hypot(p.x,p.z)-.24)<1e-8);
 for(const sign of [-1,1]){
  const edge={x:14*sign,z:-18*sign};
  assert.deepEqual(move(edge,sign,sign,0,.05),edge);
 }
});

import {canvasView,clipNear} from '../public/game/heritage/trails/canvas-view.mjs';
import {terrainLayout} from '../public/game/heritage/trails/layout.mjs';

test('clip geometry crossing the eye plane without invalid coordinates',()=>{
 const points=clipNear([[0,0,-1],[1,1,1],[0,2,1]]);
 assert.equal(points.length,4);
 assert(points.every(p=>p[2]>=.08));
 assert.deepEqual(clipNear([[0,1,0],[1,2,-1],[1,1,-1]]),[]);
});
test('both layouts project visible geometry and all three beacons without WebGL',()=>{
 for(const andes of [false,true]){
  let count=0,rings=0;
  const ctx={
   canvas:{width:390,height:844},createLinearGradient(){return {addColorStop(){}}},
   fillRect(){},beginPath(){},closePath(){},fill(){},stroke(){},save(){},restore(){},
   translate(){},rotate(){},arc(){rings++},
   lineTo(x,y){assert(Number.isFinite(x)&&Number.isFinite(y));count++}
  };
  const paint=canvasView(ctx,terrainLayout(andes),andes);
  let pos={x:0,z:15};
  for(const [i,target] of route.entries()){
   count=0;
   paint(pos,-guide(pos,i,0).angle,0,target);
   assert(count>100);
   pos={x:target[0],z:target[1]};
  }
  paint(pos,Math.PI,-1.2,null);
  assert.equal(rings,3);
 }
});

import {mission,enterSign} from '../public/game/heritage/trails/mission.mjs';
test('each trail has a reachable route and a different final sequence',()=>{
 const first=mission('fr',false),second=mission('fr',true);
 assert.notDeepEqual(first.path,second.path);
 assert.notDeepEqual(first.signs,second.signs);
 for(const {path,signs} of [first,second]){
  let pos={x:0,z:15},step=0;
  for(let i=0;i<3;i++){
   const yaw=-guide(pos,i,0,path).angle;
   for(let n=0;n<600&&guide(pos,i,yaw,path).distance>=1.6;n++)pos=move(pos,1,0,yaw,1/60);
   assert(guide(pos,i,yaw,path).distance<1.6);
   assert.equal(enterSign(signs,step,signs[(i+1)%3]),step);
   step=enterSign(signs,step,signs[i]);
  }
  assert.equal(step,3);
 }
});

import {timeSteps} from '../public/game/heritage/trails/trail.mjs';
test('walking speed stays constant at 5, 20 and 60 frames per second',()=>{
 for(const fps of [5,20,60]){
  let p={x:0,z:15};
  const {count,dt}=timeSteps(1/fps);
  assert(dt<=.05);
  for(let i=0;i<fps*count;i++)p=move(p,1,0,0,dt);
  assert(Math.abs(15-p.z-4.8)<1e-8);
 }
 assert.equal(timeSteps(60).count,8);
});
