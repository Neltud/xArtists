import test from 'node:test';import assert from 'node:assert/strict';
import {createStreetCrowd} from '../public/game/city-crowd.mjs';
import {PEDESTRIAN_CLEARANCE} from '../public/game/city-pedestrian-contact.mjs';
test('The actual crowd pose yields when a moving resident approaches a stationary player, even against a wall',()=>{
 const player={x:0,z:0},crowd=createStreetCrowd(),blocked=(x,z)=>x<-.001;
 let current={x:2,z:0};
 for(let i=0;i<240;i++){
  const pose=crowd.sample(i/60,[{id:'moving',x:2-i*.025,z:0,moving:true,speed:1}],{blocked,pedestrian:player});
  assert.strictEqual(crowd.sample(i/60,[],{blocked,pedestrian:player}),pose,'render uses the same cached pose');
  current=pose[0];assert(Math.hypot(current.x,current.z)>=PEDESTRIAN_CLEARANCE-2e-6,'resident crossed player at '+i);assert(!blocked(current.x,current.z));
 }
 assert(current.x>=0);
});
test('A resident held by the player recovers space when the player walks away',()=>{
 const crowd=createStreetCrowd();let current;
 for(let i=0;i<120;i++){current=crowd.sample(i/60,[{id:'a',x:1.9-i*.015,z:0}],{pedestrian:{x:0,z:0}})[0];assert(Math.hypot(current.x,current.z)>=PEDESTRIAN_CLEARANCE-2e-6);}
 for(let i=120;i<300;i++)current=crowd.sample(i/60,[{id:'a',x:.1,z:0}],{pedestrian:{x:3,z:3}})[0];
 assert(Math.hypot(current.x-.1,current.z)<.06);
});
