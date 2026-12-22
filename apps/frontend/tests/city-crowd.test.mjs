import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetCrowd,nearestCrowdCitizen} from '../public/game/city-crowd.mjs';
const poses=[{id:'one',x:0,z:0},{id:'two',x:.2,z:0}];
const step=1/60;
function run(people,opts={},count=60){
 const crowd=createStreetCrowd();let result;
 for(let i=0;i<count;i++)result=crowd.sample(i*step,people,opts);
 return result;
}
test('neighbor separation is deterministic, bounded and shared by repeat calls',()=>{
 const one=run(poses),two=run(poses);
 assert.deepEqual(one,two);
 assert(one[1].x-one[0].x>.83);
 assert(one.every((p,i)=>Math.abs(p.x-poses[i].x)<=1.30));
 const model=createStreetCrowd(),result=model.sample(0,poses);
 assert.strictEqual(model.sample(0,poses),result);
 assert.strictEqual(nearestCrowdCitizen({x:0,z:0},result),result[0]);
});
test('pedestrians step away from an approaching vehicle but not a parked car or one moving away',()=>{
 const residents=[{id:'one',x:.1,z:-4}];
 const car={x:0,z:0,speed:8,heading:0};
 assert(run(residents,{vehicles:[car]})[0].x>.8);
 assert.deepEqual(run(residents,{vehicles:[{...car,speed:0}]}),residents);
 assert.deepEqual(run(residents,{vehicles:[{...car,heading:Math.PI}]}),residents);
});
test('small fixed steps honor walls and keep authored conversation partners facing each other',()=>{
 const crowd=createStreetCrowd(),resident=[{id:'a',x:.1,z:-4}];
 const opts={blocked:x=>x>.26,vehicles:[{x:0,z:0,speed:8,heading:0}]};
 let before=.1;
 for(let i=0;i<60;i++){
  const [p]=crowd.sample(i*step,resident,opts);assert(p.x<=.26);assert(Math.abs(p.x-before)<=1.35*step+1e-8);before=p.x;
 }
 const pair=[{id:'a',partner:'b',x:0,z:0},{id:'b',partner:'a',x:.12,z:0}];
 assert.deepEqual(run(pair),pair);
});

import {museumAudience} from '../public/game/city-crowd.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';
test('the museum gains six guests with a clear and walkable central aisle',()=>{
 const door=buildings.find(b=>b.id==='museum').door;
 for(const t of [0,1.2,46,90]){
  const residents=museumAudience(door,t,blocked);
  assert.equal(residents.length,6);
  assert(residents.every(p=>!blocked(p.x,p.z,.44)&&Math.abs(p.x-door.x)>2.7));
 }
});
