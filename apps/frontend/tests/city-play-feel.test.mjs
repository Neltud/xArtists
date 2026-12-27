import test from 'node:test';
import assert from 'node:assert/strict';
import {groundJump,pressControlledJump,stepControlledJump,isAirborne,JUMP_MAX,JUMP_BUFFER} from '../public/game/city-exploration.mjs';
import {pedestrianVelocity,acceptedPedestrianVelocity,HUMAN_WALK_SPEED,HUMAN_RUN_SPEED,HUMAN_ACCEL,HUMAN_BRAKE,HUMAN_TURN_RATE,pedestrianTurn} from '../public/game/city-human-locomotion.mjs';
import {followCamera,recoverFollowDistance} from '../public/game/city-camera.mjs';
import {move,blocked} from '../public/game/city-map.mjs';
const dt=1/120;
function hop(held,ceiling=JUMP_MAX){let {jump,buffer}=pressControlledJump(groundJump(),ceiling),peak=0,n=0;while(isAirborne(jump)&&n++<180){({jump,buffer}=stepControlledJump(jump,buffer,held,dt,ceiling));peak=Math.max(peak,jump.height)}return {peak,n,jump};}
test('tap and hold yield two controllable heights, with the original maximum and ceiling preserved',()=>{
 const tap=hop(false),full=hop(true),low=hop(true,.25);
 assert(tap.peak>.30&&tap.peak<.42,JSON.stringify(tap));
 assert(full.peak>.88&&full.peak<=JUMP_MAX);
 assert(tap.n<full.n);assert(low.peak>.24&&low.peak<=.25);
 assert.deepEqual(tap.jump,groundJump());assert.deepEqual(full.jump,groundJump());
});
test('jump buffering is late-descent only; no double jump, no replay after disallowed state',()=>{
 let {jump,buffer}=pressControlledJump(groundJump());assert.equal(buffer,0);
 assert.equal(pressControlledJump(jump).buffer,0);
 for(let i=0;i<180;i++){if(jump.velocity<0&&jump.height<.35)break;({jump,buffer}=stepControlledJump(jump,buffer,true,dt));}
 assert(jump.velocity<0&&jump.height>0);
 const requested=pressControlledJump(jump);assert(requested.buffer===JUMP_BUFFER);assert.strictEqual(requested.jump,jump);
 buffer=requested.buffer;let relaunches=0;
 for(let i=0;i<180;i++){const old=jump;({jump,buffer}=stepControlledJump(jump,buffer,true,dt));if(old.velocity<0&&jump.velocity>0)relaunches++}
 assert.equal(relaunches,1);assert.deepEqual(jump,groundJump());
 const invalid=stepControlledJump(requested.jump,requested.buffer,true,dt,0,false);assert.equal(invalid.buffer,0);assert.deepEqual(invalid.jump,groundJump());
 assert.deepEqual(pressControlledJump(groundJump(),.1).jump,groundJump());
});
test('brisk controls reach walk in under 180ms; stop from sprint within 220ms; rapid but bounded reversal and analogue input',()=>{
 let v={x:0,z:0},i=0;
 while(v.z<HUMAN_WALK_SPEED&&i++<120)v=pedestrianVelocity(v.x,v.z,0,HUMAN_WALK_SPEED,dt);
 assert(i*dt<.18);v={x:0,z:HUMAN_RUN_SPEED};let stop=0,dist=0;
 while(v.z>0&&stop++<120){const n=pedestrianVelocity(v.x,v.z,0,0,dt);assert(v.z-n.z<=HUMAN_BRAKE*dt+1e-8);v=n;dist+=v.z*dt;}
 assert(stop*dt<=.225);assert(dist<.6);
 v={x:0,z:0};for(let k=0;k<120;k++)v=pedestrianVelocity(v.x,v.z,0,HUMAN_WALK_SPEED*.4,dt);
 assert(Math.abs(v.z-HUMAN_WALK_SPEED*.4)<1e-8);
 assert(Math.abs(pedestrianTurn(0,Math.PI,dt))<=HUMAN_TURN_RATE*dt);
 assert(pedestrianVelocity(0,0,0,HUMAN_RUN_SPEED,dt,true).z<HUMAN_ACCEL*dt);
});
test('air steering respects the unchanged city collider and discards blocked momentum',()=>{
 let p={x:0,z:0},v={x:0,z:0};for(let i=0;i<900;i++){const target=pedestrianVelocity(v.x,v.z,0,-HUMAN_RUN_SPEED,dt,true),q=move(p,target.x*dt,target.z*dt,.65);assert(!blocked(q.x,q.z,.65));v=acceptedPedestrianVelocity(target.x,target.z,p,q,dt);p=q;}
 assert(Math.hypot(v.x,v.z)<.001);assert(p.z>-14);
});
test('camera retracts instantly for obstacles, recovers gently without crossing the current safe distance',()=>{
 const p={x:0,z:0},a=followCamera({player:p,yaw:0,isBlocked:()=>false});
 const b=followCamera({player:p,yaw:0,previousDistance:a.distance,dt,isBlocked:(_,z)=>z>2});
 assert(b.distance<=2);assert(b.eye[2]<=2);
 const c=followCamera({player:p,yaw:0,previousDistance:b.distance,dt,isBlocked:()=>false});
 assert(c.distance>b.distance&&c.distance<a.distance);
 let dist=c.distance;for(let i=0;i<120;i++)dist=recoverFollowDistance(dist,a.distance,dt);
 assert(a.distance-dist<.001);
 assert(recoverFollowDistance(5,1,dt)===1);
});
