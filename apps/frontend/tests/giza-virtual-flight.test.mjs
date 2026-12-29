import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createVirtualFlight,FLIGHT_LIMITS,segmentEntersFootprint} from '../public/game/heritage/giza/virtual-flight.mjs';
import {triangleGround} from '../public/game/heritage/giza/giza-ground.mjs';
const d=JSON.parse(readFileSync(new URL('../public/game/heritage/giza/terrain.json',import.meta.url)));
const terrain=d.terrain,ground=(x,z)=>triangleGround(terrain,x,z);
const obstacles=[...d.pyramids.map(p=>({x:p.x,z:p.z,w:p.width/2+1,d:p.depth/2+1})),...d.features.map(p=>({x:p.x,z:p.z,w:p.dimensions[0]/2+1,d:p.dimensions[2]/2+1}))];
const at=(x,z)=>({x,y:ground(x,z)+1.72,z});
const launch=(mode='harness',anchor=at(-440,-60),obs=obstacles)=>createVirtualFlight({mode,anchor,ground,terrain,obstacles:obs});
const repeat=(f,n,opts)=>{for(let i=0;i<n;i++)f.step({dt:.045,...opts});return f.snapshot()};
test('both modes start at same xz, grounded anchor frozen, 5m above terrain',()=>{for(const m of ['harness','drone']){const f=launch(m),s=f.snapshot();assert.equal(s.mode,m);assert.equal(s.heightAGL,5);assert.deepEqual(s.anchor,at(-440,-60));assert.equal(s.position.x,s.anchor.x);assert.equal(s.position.z,s.anchor.z);assert(Object.isFrozen(s.anchor));}});
test('reject unknown mode, unsafe/non-ground entry, invalid bounds',()=>{assert.equal(launch('unknown'),null);assert.equal(launch('drone',at(0,0)),null);assert.equal(launch('harness',{...at(-440,-60),y:200}),null);assert.equal(launch('drone',at(9000,9000)),null);assert.equal(launch('drone',at(-440,-60),[{x:NaN}]),null)});
test('360 yaw and orthogonal horizontal input',()=>{for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2,2*Math.PI]){const f=launch('drone'),a=f.snapshot().position,p=f.step({forward:1,yaw,dt:.045}).snapshot.position;assert(Math.abs(p.x-a.x+Math.sin(yaw)*22*.045)<1e-8);assert(Math.abs(p.z-a.z+Math.cos(yaw)*22*.045)<1e-8)}});
test('diagonal normalized, speed distinct per mode',()=>{for(const [m,v] of [['harness',14],['drone',22]]){const f=launch(m),a=f.snapshot().position,p=f.step({forward:1,right:1,yaw:0,dt:.045}).snapshot.position;assert(Math.abs(Math.hypot(p.x-a.x,p.z-a.z)-v*.045)<1e-8);}});
test('invalid elapsed/input cannot move, bounded interval',()=>{const f=launch();let a=f.snapshot();for(const q of [{dt:3,forward:1},{dt:-1,forward:1},{dt:.04,forward:NaN},{dt:.04,yaw:Infinity}])assert.deepEqual(f.step(q).snapshot,a)});
test('altitude clamps to local terrain, no below-ground or excessive heights',()=>{const f=launch('drone');assert(Math.abs(repeat(f,800,{vertical:1}).heightAGL-220)<1e-9);assert(Math.abs(repeat(f,800,{vertical:-1}).heightAGL-3)<1e-9)});
test('cannot cross Khufu pyramid even at cap: conservative footprint',()=>{const f=launch('drone',at(-140,0));repeat(f,800,{vertical:1});const q=repeat(f,150,{right:1,yaw:0});assert(q.position.x<=-(d.pyramids[0].width/2+1+FLIGHT_LIMITS.clearance));assert(q.position.x>-140);assert.equal(q.position.z,0)});
test('cannot cross Khafre even above roof',()=>{const p=d.pyramids[1],f=launch('harness',at(p.x-130,p.z));assert(f);const q=repeat(f,200,{right:1,vertical:1});assert(q.position.x<p.x-(p.width/2+1+FLIGHT_LIMITS.clearance));assert(q.position.x>p.x-130)});
test('thin dynamic obstacles block crossing, invalid obstacle fails closed',()=>{let obs=[];const f=launch('drone',at(-440,-60),obs);obs.push({x:-437,z:-60,w:.05,d:.05});const q=repeat(f,25,{right:1});assert(q.position.x<-438.65);obs.push({x:NaN});const a=f.snapshot().position;f.step({right:1,dt:.045});assert.equal(f.snapshot().position.x,a.x)});
test('range and map bounds enforced',()=>{const f=launch('drone',at(-440,-60),[]);const a=f.snapshot().anchor;const b=repeat(f,1500,{forward:-1,right:-1});assert(Math.hypot(b.position.x-a.x,b.position.z-a.z)<=650+1e-8);assert(b.position.x>=terrain.xmin+4);assert(b.position.z<=terrain.zmin+(terrain.nz-1)*terrain.spacing-4)});
test('return exactly original grounded pose, closed session never steps or writes',()=>{for(const m of ['harness','drone']){const a=at(-440,-60),f=launch(m,a);repeat(f,100,{forward:-1,vertical:1});assert.deepEqual(f.returnToGround(),a);const q=f.snapshot();assert(q.closed);assert.deepEqual(f.step({right:1,dt:.045}).snapshot,q);assert.deepEqual(f.returnToGround(),a)}});
test('source real gates, no persistence, no duplicated assets',()=>{const s=readFileSync(new URL('../public/game/heritage/giza/viewer.mjs',import.meta.url),'utf8');for(const q of ['if(flight||!q.active','if(!flight&&education.snapshot().active)','vendorFrame(now,dt){if(!vendor?.active||flight)return','if(flight)return moveFlight(dt)','if(flight)return false;const {f,r}','if(!route||!walking||flight','flight.returnToGround()','camera.position.set(p.x,p.y,p.z)','vendor?.visits.close()','flightHUD=mountFlightHUD'])assert(s.includes(q),q);const m=readFileSync(new URL('../public/game/heritage/giza/virtual-flight.mjs',import.meta.url),'utf8');assert(!/localStorage|fetch\(|WebSocket|education|sale/.test(m))});

test('closed swept segment catches grazing corners missed by sampled points',()=>{const b={x:0,z:0,w:1,d:1};assert(segmentEntersFootprint({x:-2,z:0},{x:0,z:2},b,0));assert(!segmentEntersFootprint({x:-2,z:.01},{x:0,z:2.01},b,0));assert(segmentEntersFootprint({x:-2,z:0},{x:2,z:0},b,0));});

test('flight snapshots are explicitly virtual, no commerce, reward, or external controller',()=>{
 for(const mode of ['harness','drone']){
  const f=launch(mode),snap=f.snapshot();assert.equal(snap.virtualOnly,true);
  assert.deepEqual(Object.keys(snap).sort(),['anchor','closed','heightAGL','mode','position','virtualOnly']);
  assert(Object.isFrozen(snap));assert(Object.isFrozen(snap.position));
 }
 const folder='../public/game/heritage/giza/';
 for(const file of ['virtual-flight.mjs','flight-hud.mjs']){
  const source=readFileSync(new URL(folder+file,import.meta.url),'utf8');
  assert.doesNotMatch(source,/localStorage|sessionStorage|fetch\s*\(|WebSocket|XMLHttpRequest|sendTransaction|createCheckout|buyNft\s*\(|grantReward\s*\(/);
 }
 const source=readFileSync(new URL(folder+'viewer.mjs',import.meta.url),'utf8');
 for(const gate of ['if(flight||!vendorActor)return','if(flight)return;education.start()','if(flight)return;education.exit()','if(flight)return;pauseMovementInput()','if(flight)return;footprints?.clear()','if(!walking||flight||ascent||introScene'])assert(source.includes(gate),gate);
 const block=source.slice(source.indexOf('function renderFlight(q)'),source.indexOf('flightHUD=mountFlightHUD'));
 assert.match(block,/flight\.returnToGround\(\)/);assert.doesNotMatch(block,/fetch\s*\(|localStorage|sessionStorage|grantReward\s*\(|sendTransaction|createCheckout|buyNft\s*\(/);
});

test('virtual flight mode accepts only known primitive own properties, rejects prototype keys and coercion',()=>{
 let coerced=0;const attempted={toString(){coerced++;return 'drone'},[Symbol.toPrimitive](){coerced++;return 'harness'}};
 for(const mode of ['constructor','__proto__','toString','valueOf','hasOwnProperty','isPrototypeOf','prototype','DRONE',' drone','',null,false,1,Symbol('drone'),{},['harness'],new String('drone'),attempted])assert.equal(launch(mode),null,`unexpected mode type ${typeof mode}`);
 assert.equal(coerced,0); // strict type first: no untrusted method invocation
 assert.equal(createVirtualFlight(),null);assert.equal(createVirtualFlight({anchor:at(-440,-60),ground,terrain,obstacles}),null);
 for(const mode of ['harness','drone']){const f=launch(mode);assert(f);assert(Number.isFinite(f.step({forward:1,dt:.045}).snapshot.position.y));}
});
