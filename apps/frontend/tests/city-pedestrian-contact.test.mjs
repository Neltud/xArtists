import {test} from 'node:test';
import assert from 'node:assert/strict';
import {avoidCitizenBodies,PEDESTRIAN_CLEARANCE} from '../public/game/city-pedestrian-contact.mjs';
const centre={x:0,z:0},distance=(a,b=centre)=>Math.hypot(a.x-b.x,a.z-b.z);
test('Walking and sprinting cannot tunnel through a resident, including a large swept step',()=>{
 for(const speed of [1.7,2.2,4.2,100]){
  let p={x:-3,z:0};for(let i=0;i<360;i++){p=avoidCitizenBodies(p,{x:p.x+speed/120,z:p.z},[centre]);assert(distance(p)>=PEDESTRIAN_CLEARANCE-2e-6);assert(p.x<0)}
 }
});
test('A diagonal approach slides tangentially and leaves an NPC without ghosting',()=>{
 let p={x:-2,z:-.4};
 for(let i=0;i<360;i++){p=avoidCitizenBodies(p,{x:p.x+.018,z:p.z+.009},[centre]);assert(distance(p)>=PEDESTRIAN_CLEARANCE-2e-6)}
 assert(p.x>1&&p.z>1);
});
test('When an agent walks into a stationary player, separation is bounded and respects walls and neighbours',()=>{
 let p={...centre};const wall=(x,z)=>x<-.001,neighbour={x:0,z:-.8};
 for(let i=0;i<20;i++){const before=p;p=avoidCitizenBodies(p,p,[centre,neighbour],wall);assert(distance(p,before)<=.061);assert(!wall(p.x,p.z));assert(distance(p,neighbour)>=PEDESTRIAN_CLEARANCE-2e-6);}
 assert(distance(p)>=PEDESTRIAN_CLEARANCE-2e-6);
});
test('A tangent cannot push the player into an adjacent wall or another resident',()=>{
 const wall=(x,z)=>z>.2,other={x:-.7,z:-.8};let p={x:-1.6,z:0};
 for(let i=0;i<30;i++){const q=avoidCitizenBodies(p,{x:p.x+.08,z:p.z+.01},[centre,other],wall);assert(!wall(q.x,q.z));assert(distance(q)>=PEDESTRIAN_CLEARANCE-2e-6);assert(distance(q,other)>=PEDESTRIAN_CLEARANCE-2e-6);p=q;}
});
test('No residents in range leaves the original authored movement unchanged',()=>{
 const a={x:0,z:0},b={x:.015,z:.012};assert.equal(avoidCitizenBodies(a,b,[{x:10,z:10}]),b);
});
