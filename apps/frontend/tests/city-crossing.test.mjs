import test from 'node:test';
import assert from 'node:assert/strict';
import {anticipateCrossingBrake} from '../public/game/city-crossing.mjs';
const a={x:0,z:0},b={x:0,z:-.1},dt=1/60; // 6m/s heading north
test('a lane crossing in the look-ahead zone requests a bounded hold',()=>{
 const hit=anticipateCrossingBrake(a,b,{x:0,z:-6},dt);
 assert(hit&&hit.speed===6&&hit.distance>3.2);
 assert(hit.holdSeconds>.55&&hit.holdSeconds<1.35);
 assert(anticipateCrossingBrake(a,b,{x:1.75,z:-6},dt,{nextPerson:{x:1.57,z:-6}}));
});
test('a nearby late step, unchanging car and lateral bystander are not preempted',()=>{
 for(const person of [{x:0,z:-3},{x:0,z:6},{x:2,z:-6},{x:0,z:-20}])
  assert.equal(anticipateCrossingBrake(a,b,person,dt),null);
 assert.equal(anticipateCrossingBrake(a,a,{x:0,z:-5},dt),null);
 assert.equal(anticipateCrossingBrake(a,b,{x:0,z:-5},0),null);
});
test('the same distance at greater speed can become too late to stop',()=>{
 const p={x:0,z:-8};
 assert(anticipateCrossingBrake(a,b,p,dt));
 assert.equal(anticipateCrossingBrake(a,{x:0,z:-.25},p,dt),null);
});

import {createStreetTraffic} from '../public/game/city-visuals.mjs';
test('the targeted car progressively decelerates, stops and resumes while the others keep moving',()=>{
 const model=createStreetTraffic(),dt=1/60;
 let instants=model.step(0,dt,'normal');
 const id=instants.before[0].id,other=instants.before[1].id;
 model.brake(0,1.05);
 const rate=(sample,id)=>Math.hypot(sample.now.find(p=>p.id===id).x-sample.before.find(p=>p.id===id).x,sample.now.find(p=>p.id===id).z-sample.before.find(p=>p.id===id).z)/dt;
 const s=[];
 for(let i=1;i<=180;i++){
  instants=model.step(i*dt,dt,'normal');s.push(rate(instants,id));
  assert(rate(instants,other)>4.8);
 }
 assert(s[0]>s[8]&&s[8]>s[18]&&s[38]<.001&&s[140]>4.2,s.slice(0,60).join(' '));
});
