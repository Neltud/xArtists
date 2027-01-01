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
