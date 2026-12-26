import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createStreetTraffic,trafficAt,TRAFFIC_MODES,normalizeTrafficMode,resolveTrafficMode} from '../public/game/city-visuals.mjs';
import {parkedCarBlocked,parkedCarDistance,walkAroundParkedCar} from '../public/game/city-impacts.mjs';
import {blockedVehicle} from '../public/game/city-map.mjs';
import {STEP} from '../public/game/city-performance.mjs';
const p=(x,z=0)=>({x,z}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const close=(a,b)=>assert(distance(a,b)<1e-8);
const free=()=>false;
const car=(heading=0)=>({x:0,z:0,heading,speed:0});

test('traffic modes keep specified counts and speeds with automatic daylight and manual overrides',()=>{
 assert.equal(resolveTrafficMode('auto',5.99),'calm');
 assert.equal(resolveTrafficMode('auto',6),'normal');
 assert.equal(resolveTrafficMode('auto',17.99),'normal');
 assert.equal(resolveTrafficMode('auto',18),'calm');
 assert.equal(resolveTrafficMode('dense',23),'dense');
 assert.equal(resolveTrafficMode('calm',12),'calm');
 assert.equal(normalizeTrafficMode('constructor'),'auto');
 assert.equal(normalizeTrafficMode(null),'auto');
 for(const [mode,count,speed] of [['calm',4,3.5],['normal',12,5.2],['dense',20,4]]){
  assert.equal(TRAFFIC_MODES[mode].count,count);
  assert.equal(TRAFFIC_MODES[mode].speed,speed);
  const a=trafficAt(0,[],count,speed),b=trafficAt(.01,[],count,speed);
  assert.equal(a.length,count);assert.equal(new Set(a.map(n=>n.id)).size,count);
  assert(Math.abs(distance(a[0],b[0])-speed*.01)<1e-8);
 }
});

test('existing NPC IDs and phases do not jump when switching between modes',()=>{
 const sim=createStreetTraffic();
 let previous=new Map(),time=0,phase=0;
 for(const mode of ['normal','dense','calm','normal','dense']){
  for(let i=0;i<20;i++){
   time+=STEP;
   const {before,now}=sim.step(time,STEP,mode);
   for(const npc of before)if(previous.has(npc.id))close(npc,previous.get(npc.id));
   assert(now.every((npc,i)=>npc.id===before[i].id&&distance(npc,before[i])<=TRAFFIC_MODES[mode].speed*STEP+1e-8));
   phase+=STEP*TRAFFIC_MODES[mode].speed;
   const expected=trafficAt(phase,[],TRAFFIC_MODES[mode].count,1);
   assert.deepEqual(now,expected);
   previous=new Map(now.map(npc=>[npc.id,npc]));
  }
 }
});

test('interiors advance only traffic phase and leave no stale rendered sample',()=>{
 const sim=createStreetTraffic();
 sim.step(STEP,STEP,'normal');
 sim.idle(2*STEP,STEP,'calm');
 assert.deepEqual(sim.current,[]);
 const {before,now}=sim.step(3*STEP,STEP,'dense');
 const phase=STEP*(5.2+3.5);
 assert.deepEqual(before,trafficAt(phase,[],20,1));
 assert.deepEqual(now,trafficAt(phase+STEP*4,[],20,1));
 sim.reset();
 assert.deepEqual(sim.current,[]);
});

test('dense spawns are deferred near the player or parked car, then become active when clear',()=>{
 const sim=createStreetTraffic();
 const first=trafficAt(0,[],20,1),spawn=first.find(n=>n.id===12);
 let phase=sim.step(STEP,STEP,'dense',[spawn]);
 assert(!phase.now.some(n=>n.id===12));
 phase=sim.step(2*STEP,STEP,'dense',[p(500,500)]);
 assert.equal(phase.now.length,20);
});

test('yield stays continuous at every density, with a longer hold in dense mode',()=>{
 for(const mode of ['calm','normal','dense']){
  const sim=createStreetTraffic(),frame=sim.step(STEP,STEP,mode);
  const id=frame.before[0].id,held=frame.before[0],other=frame.now[1];
  sim.hold(0,1);
  close(sim.current[0],held);close(sim.current[1],other);
  let t=STEP;
  while(t<1.1){t+=STEP;sim.step(t,STEP,mode);}
  const after=sim.current.find(n=>n.id===id);
  if(mode==='dense')close(after,held);
  else assert(distance(after,held)>.05);
 }
 const sim=createStreetTraffic(),first=sim.step(STEP,STEP,'normal');
 sim.hold(0,1.5);
 const next=sim.step(STEP*2,STEP,'dense');
 close(next.now.find(n=>n.id===first.before[0].id),first.before[0]);
});

test('all twenty possible traffic agents stay outside building and door exclusions',()=>{
 for(let t=0;t<150;t+=.1){
  for(const npc of trafficAt(t,[],20,4))assert(!blockedVehicle(npc.x,npc.z,2.2));
 }
});

test('continuous parked capsule prevents crossings from side, head-on and with rotated heading',()=>{
 assert(parkedCarBlocked(car(),1.42,0)); // includes visible body width and walk radius
 for(const heading of [0,Math.PI/2,Math.PI/4]){
  const body=car(heading);
  const a=walkAroundParkedCar(p(-6),12,0,body,free);
  assert(a.x<0&&!parkedCarBlocked(body,a.x,a.z));
  const b=walkAroundParkedCar(p(0,-6),0,12,body,free);
  assert(b.z<0&&!parkedCarBlocked(body,b.x,b.z));
 }
 const result=walkAroundParkedCar(p(1.81,-.5),-.7,2,car(),free);
 assert(result.z>-.5&&!parkedCarBlocked(car(),result.x,result.z));
});

test('initial parked overlap escapes in small steps and never enters a world collider',()=>{
 const body=car();
 let player=p(0),last=0;
 const wall=x=>x>=.6;
 for(let i=0;i<20&&parkedCarBlocked(body,player.x,player.z);i++){
  const next=walkAroundParkedCar(player,0,0,body,wall);
  assert(distance(player,next)<=.250001);
  assert(!wall(next.x));
  const d=parkedCarDistance(body,next.x,next.z);
  assert(d>=last-1e-8);
  player=next;last=d;
 }
 assert(!parkedCarBlocked(body,player.x,player.z));
 const away=walkAroundParkedCar(player,-1,0,body,wall);
 assert(!parkedCarBlocked(body,away.x,away.z));
});

test('parked correction coexists with architecture and never blocks pedestrians with door rules',()=>{
 const start=p(-4,0),wall=x=>x>=-2.5;
 const end=walkAroundParkedCar(start,7,0,car(),wall);
 assert(end.x<-2.5);
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert.match(source,/walkAroundParkedCar\(player,dx,dz,car,\(x,z\)=>blocked\(x,z,airborne\?2.1:.65\)\)/);
 assert.match(source,/for\(const t of streetTraffic.current\)/);
 assert.match(html,/<label for="trafficMode">Trafic<\/label><select id="trafficMode">/);
 assert.match(source,/localStorage.setItem\(trafficModeKey,trafficMode\)/);
});


test('dense queues preserve clearance, propagate late holds and resume without teleporting',()=>{
 const sim=createStreetTraffic(),dt=.05;
 let previous=new Map(),stopped=false,resumed=false;
 for(let i=1;i<=360;i++){
  const t=i*dt,frame=sim.step(t,dt,'dense');
  const lead=frame.before.findIndex(n=>n.id===1);
  if(i===1)sim.hold(lead,10);
  if(i===180)sim.hold(lead,.5); // late hold mutates authoritative now
  assert.equal(frame.now.length,20);
  assert.equal(frame.now,sim.current);
  for(const [j,n] of frame.now.entries()){
   if(previous.has(n.id))close(frame.before[j],previous.get(n.id));
   assert(distance(n,frame.before[j])<=dt*4+1e-8);
   for(const other of frame.now.slice(j+1))assert(distance(n,other)>3.2,'NPC overlap');
   if(n.id!==1&&distance(n,frame.before[j])<.001&&t<12)stopped=true;
   if(n.id!==1&&stopped&&t>15&&distance(n,frame.before[j])>.05)resumed=true;
  }
  previous=new Map(frame.now.map(n=>[n.id,n]));
 }
 assert(stopped&&resumed);
});

test('world guard freezes a vehicle before a forbidden path interval and releases when it clears',()=>{
 const first=trafficAt(0,[],12,1)[0],later=trafficAt(.6,[],12,1)[0];
 let obstruction=true;
 const blocker=(x,z,r)=>blockedVehicle(x,z,r)||(obstruction&&Math.hypot(x-later.x,z-later.z)<.25);
 const sim=createStreetTraffic({vehicleBlocked:blocker});
 let previous=first,stopped=false,frame;
 for(let i=1;i<=20;i++){
  frame=sim.step(i*.1,.1,'normal');
  const n=frame.now.find(n=>n.id===0);
  assert(n&&!blocker(n.x,n.z,2.2));
  if(distance(n,previous)<.001)stopped=true;
  assert(distance(n,first)<.6);
  previous=n;
 }
 assert(stopped);
 obstruction=false;
 frame=sim.step(2.1,.1,'normal');
 assert(distance(frame.now.find(n=>n.id===0),previous)>.2);
});

test('re-enabled slots wait for congestion to clear rather than spawning inside a queue',()=>{
 const sim=createStreetTraffic(),dt=.05;
 let checked=false,refilled=false;
 for(let i=1;i<=800;i++){
  const mode=i<250?'calm':'dense';
  const frame=sim.step(i*dt,dt,mode);
  // Shift one surviving resident's phase near a dormant dense slot.
  if(i===1)sim.hold(frame.before.findIndex(n=>n.id===3),12.8);
  if(i>=250){
   assert(frame.now.every((a,j)=>frame.now.slice(j+1).every(b=>distance(a,b)>3.2)));
   if(frame.now.length<20)checked=true;
   if(checked&&frame.now.length===20)refilled=true;
  }
 }
 assert(refilled);
});
test('progressive crossing brake and rear queue share authoritative positions and lamps',()=>{
 const sim=createStreetTraffic(),dt=.05,frame=sim.step(dt,dt,'normal');
 const index=frame.before.findIndex(n=>n.id===1);
 sim.brake(index,1);
 let last=Infinity,t=dt,slower=false;
 for(let i=0;i<16;i++){
  t+=dt;
  const {before,now}=sim.step(t,dt,'normal');
  const j=before.findIndex(n=>n.id===1),travel=distance(before[j],now[j]);
  assert(sim.braking(1));assert(travel<=last+1e-8);
  if(travel<.1)slower=true;last=travel;
 }
 assert(slower);
 assert.equal(sim.current.length,12);
});
