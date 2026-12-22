import test from 'node:test';
import assert from 'node:assert/strict';
import {groundJump,startJump,stepJump,isAirborne,JUMP_MAX,localMapProjection,directionArrow} from '../public/game/city-exploration.mjs';
test('space launch and fixed-step ballistic flight, no double jump, ground clamp',()=>{
 let s=startJump(groundJump()),max=0,frames=0;
 assert(isAirborne(s));assert.strictEqual(startJump(s),s);
 while(isAirborne(s)&&frames++<120){s=stepJump(s,1/60);max=Math.max(max,s.height);assert(s.height>=0&&s.height<=JUMP_MAX+1e-6)}
 assert.deepEqual(s,groundJump());assert(max>.88&&max<.90);assert(frames>35&&frames<50)
});
test('ceiling reduces jump height, steps and unsafe state reject launch',()=>{
 assert.deepEqual(startJump(groundJump(),.1),groundJump());
 let s=startJump(groundJump(),.25),max=0;
 for(let i=0;i<100;i++){s=stepJump(s,1/60,.25);max=Math.max(max,s.height)}
 assert(max>.24&&max<=.25);assert.deepEqual(s,groundJump());
 assert.deepEqual(stepJump(startJump(groundJump()),1/60,0),groundJump());
});
test('local map meters use equal axes and center player',()=>{
 const p=localMapProjection({x:100,z:-30},180,124,30);
 assert.equal(p.x(100),90);assert.equal(p.z(-30),62);assert.equal(p.x(110)-p.x(100),p.z(-20)-p.z(-30));
 let dir;
 const ctx={save(){},translate(){},rotate(x){dir=x},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},restore(){}};
 directionArrow(ctx,10,10,Math.PI/2);assert.equal(dir,Math.PI/2)
});
