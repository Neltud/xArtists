import test from 'node:test';
import assert from 'node:assert/strict';
import {sweepDiscs,carPersonContact,stopAt,impactLoss,damageCondition,impactSpeedFactor,impactParticles} from '../public/game/city-impacts.mjs';
import {trafficAt} from '../public/game/city-visuals.mjs';

const p=(x,z=0)=>({x,z}),car=(x,z=0,heading=Math.PI/2)=>({x,z,heading});
test('sweep catches fast crossings and does not glue a separating contact',()=>{
 const hit=sweepDiscs(p(-20),p(20),p(0),p(0),2);
 assert.equal(hit.time,.45);assert.deepEqual(hit.normal,{x:-1,z:0});
 assert.equal(sweepDiscs(p(-1),p(-4),p(0),p(0),2),null);
 assert.equal(sweepDiscs(p(-4,3),p(4,3),p(0),p(0),2),null);
 assert(stopAt(p(-20),p(20),hit).x<-2);
});
test('front, parked sides and crossing traffic use the same car body',()=>{
 assert(carPersonContact(car(0),car(7),p(5),p(5)));
 assert(carPersonContact(car(0),car(0),p(0,4),p(0,0)));
 assert(!carPersonContact(car(0),car(0),p(-4,1.9),p(4,1.9)));
 assert(carPersonContact(car(-4),car(4),p(0,3),p(0,-3)));
 assert.equal(carPersonContact(car(0),car(0),p(0,0),p(0,0)),null);
});
test('damage is bounded, parking is harmless and car condition affects speed',()=>{
 assert.equal(impactLoss('car',1.9),0);
 assert(impactLoss('person',5.2)>0);
 assert.equal(damageCondition(5,20),0);
 assert(impactSpeedFactor(55)<impactSpeedFactor(100));
 assert.equal(impactSpeedFactor(0),0);
 assert(impactParticles(.2).every(p=>Number.isFinite(p.x)&&p.size>0));
 assert.deepEqual(impactParticles(.7),[]);
});
test('yielding pauses only the traffic vehicle that touched the pedestrian',()=>{
 const delay=[];delay[3]=.1;
 const actual=trafficAt(2,delay);
 assert.deepEqual(actual[3],trafficAt(1.9)[3]);
 assert.deepEqual(actual[4],trafficAt(2)[4]);
});
