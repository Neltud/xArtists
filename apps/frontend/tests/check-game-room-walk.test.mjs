import test from 'node:test'
import assert from 'node:assert/strict'
import {roomAxisTimeout,walkRoomAxis,walkMuseumHallAxis,softwareFrameBudget,shopThresholdTimeout,walkShopThreshold} from '../scripts/check-game-room-walk.mjs'
import {advanceClock,STEP} from '../public/game/city-performance.mjs'
import {HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED,pedestrianVelocity,acceptedPedestrianVelocity} from '../public/game/city-human-locomotion.mjs'
import {attachJoystick} from '../public/game/city-joystick.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
import {insideBlocked,insideMove} from '../public/game/city-life.mjs'
import {museumWorld} from '../public/game/city-museum-world.mjs'

// Independent expected wall envelope: 100ms simulation per rendered frame,
// .4s acceleration/braking allowance and ten spare frames.
const expectedFrames=(metres,speed)=>Math.ceil(10*(metres/speed+.4))+10
const expectedRoom=(metres,tolerance=.27,frame=1600,cap=120000)=>Math.max(20000,Math.min(cap,expectedFrames(Math.max(0,metres-tolerance),HUMAN_INDOOR_SPEED)*frame))
const expectedShop=(metres,frame)=>Math.max(30000,Math.min(90000,expectedFrames(metres,HUMAN_WALK_SPEED)*frame))

test('room axis budget scales with authored metres and stays capped',()=>{
 assert(HUMAN_INDOOR_SPEED<HUMAN_WALK_SPEED)
 for(const metres of [6.1,10.25,1.85])assert.equal(roomAxisTimeout(metres),expectedRoom(metres))
 assert(roomAxisTimeout(1.85)<roomAxisTimeout(6.1)&&roomAxisTimeout(6.1)<roomAxisTimeout(10.25))
 assert.equal(roomAxisTimeout(0),expectedRoom(0))
 assert.equal(roomAxisTimeout(0,{frameBudgetMs:1000}),20000)
 assert.equal(roomAxisTimeout(1000),120000)
})

function fixture({stationary=false,tail=0,step=null,frameMs=100,start={x:0,z:6.7},observationFrames=1,initialVx=0,museum=false}={}){
 let now=0,p={...start},held=null,previous=null,settles=0,v={x:initialVx,z:0},carry=0
 const room=museum?roomFor(buildings.find(b=>b.id==='museum'),'hall'):null,yaw=museum?.01:0
 let pointer=null,pressed=false,mx=0,my=0
 const handlers=new Map(),classes=new Set(),box={x:24,y:637,left:24,top:637,width:78,height:78}
 const thumb={getBoundingClientRect:()=>({width:42}),style:{setProperty(){}}}
 const base={querySelector:()=>thumb,getBoundingClientRect:()=>box,addEventListener:(k,fn)=>handlers.set(k,fn),setPointerCapture:k=>pointer=k,hasPointerCapture:k=>pointer===k,releasePointerCapture:()=>pointer=null,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}
 const stick=attachJoystick(base,()=>true)
 const log=[],advance=key=>{
  const clock=advanceClock(now+1,now+frameMs+1,carry);carry=clock.carry;now+=frameMs
  if(stationary)return
  if(step!==null){ // Explicitly scripted overshoot fixture, not our normal walking model.
   if(key==='ArrowLeft')p.x-=step
   if(key==='ArrowRight')p.x+=step
   if(key==='ArrowUp')p.z-=step
   if(key==='ArrowDown')p.z+=step
   return
  }
  // Use the production fixed-step clock and accepted velocity; a 3.6s
  // software frame still advances at most .1s, with actual acceleration.
  const x=key?Number(key==='ArrowRight')-Number(key==='ArrowLeft'):stick.x,z=key?Number(key==='ArrowDown')-Number(key==='ArrowUp'):stick.z
  const tx=(x*Math.cos(yaw)+z*Math.sin(yaw))*HUMAN_INDOOR_SPEED,tz=(-x*Math.sin(yaw)+z*Math.cos(yaw))*HUMAN_INDOOR_SPEED
  for(let i=0;i<clock.steps;i++){
   const n=pedestrianVelocity(v.x,v.z,tx,tz,STEP)
   const q=room?{...p,...insideMove(room,p,n.x*STEP,n.z*STEP)}:{x:p.x+n.x*STEP,z:p.z+n.z*STEP}
   if(room)assert(!insideBlocked(room,q.x,q.z),'Physical museum wall penetration')
   v=acceptedPedestrianVelocity(n.x,n.z,p,q,STEP);p=q
  }
 }
 const page={
  keyboard:{async down(key){assert.equal(held,null);held=key;log.push(['down',key])},async up(key){assert.equal(held,key);previous=key;held=null;log.push(['up',key])}},
  mouse:{async move(x,y){mx=x;my=y;if(pressed)handlers.get('pointermove')({pointerId:1,clientX:x,clientY:y})},async down(){assert(!held&&!pressed);pressed=true;let prevented=false;handlers.get('pointerdown')({button:0,pointerId:1,clientX:mx,clientY:my,preventDefault(){prevented=true}});assert(prevented,'accepted real joystick pointer prevents browser scrolling');log.push(['joystick','down'])},async up(){assert(pressed);pressed=false;handlers.get('pointerup')({pointerId:1});log.push(['joystick','up'])}},
  locator(selector){assert(selector==='#moveJoystick'||selector==='#moveJoystick.joystick-active');return {boundingBox:async()=>box,locator:()=>({boundingBox:async()=>({width:42})}),waitFor:async()=>assert(classes.has('joystick-active'))}},
  async waitForTimeout(ms){assert.equal(ms,100);for(let i=0;i<observationFrames;i++)advance(held)},
  async evaluate(_,wallMs){assert.equal(held,null,'brake only after key release');assert(!pressed,'brake only after joystick release');settles++
   if(step!==null){now+=400;if(tail&&settles===1){if(previous==='ArrowLeft')p.x-=tail;if(previous==='ArrowRight')p.x+=tail;if(previous==='ArrowUp')p.z-=tail;if(previous==='ArrowDown')p.z+=tail;}return .4}
   // One initial callback plus four 100ms simulation intervals, e.g.
   // 18s at 3.6s/frame. Respect the real settle watchdog.
   const start=now;advance(null);let simulated=0
   while(simulated<.4&&now-start<wallMs){advance(null);simulated+=Math.min(.1,frameMs/1000)}
   return simulated
  }
 }
 return {page,read:async()=>({...p}),now:()=>now,log,settles:()=>settles,velocity:()=>({...v}),active:()=>held!==null||pressed}
}

test('axis walk holds one input over slow rendered frames and leaves original tolerance intact',async()=>{
 const real=Date.now
 try{
  const f=fixture({frameMs:1100});Date.now=f.now
  const p=await walkRoomAxis(f.page,f.read,'z',-3.55)
  assert(Math.abs(p.z+3.55)<.27)
  assert(f.now()>20000&&f.now()<=roomAxisTimeout(10.25))
  assert.deepEqual(f.log,[['down','ArrowUp'],['up','ArrowUp']])
  assert.equal(f.settles(),1)
 }finally{Date.now=real}
})

test('inertia overshoot is corrected using actual reverse key, not accepted outside tolerance',async()=>{
 const real=Date.now
 try{
  const f=fixture({tail:.54,step:.15});Date.now=f.now
  const p=await walkRoomAxis(f.page,f.read,'x',-1)
  assert(Math.abs(p.x+1)<.27)
  assert.deepEqual(f.log,[['down','ArrowLeft'],['up','ArrowLeft'],['down','ArrowRight'],['up','ArrowRight']])
  assert.equal(f.settles(),2)
 }finally{Date.now=real}
})

test('real stall is rejected after 18s and always releases the held key',async()=>{
 const real=Date.now
 try{
  const f=fixture({stationary:true});Date.now=f.now
  await assert.rejects(walkRoomAxis(f.page,f.read,'z',-3.55),/movement stalled/)
  assert.equal(f.now(),18000)
  assert.deepEqual(f.log,[['down','ArrowUp'],['up','ArrowUp']])
 }finally{Date.now=real}
})

test('measured software frame budget is bounded, not an arbitrary extra sleep',()=>{
 assert.equal(softwareFrameBudget([16,17,17]),1600)
 assert.equal(softwareFrameBudget([1800,2000,2100]),2500)
 assert.equal(softwareFrameBudget([3589,3620,3450]),4000)
 assert.equal(softwareFrameBudget([]),1600)
 assert.equal(roomAxisTimeout(13.6,{tolerance:.29,frameBudgetMs:4000,maxTimeoutMs:360000}),expectedRoom(13.6,.29,4000,360000))
 assert.equal(roomAxisTimeout(1000,{tolerance:.29,frameBudgetMs:4000,maxTimeoutMs:360000}),360000)
})
test('museum long hall reaches original tolerance without periodic release, even at 3.6s/frame',async()=>{
 const real=Date.now
 try{
  const f=fixture({frameMs:3600,start:{x:0,z:9.3}});Date.now=f.now
  const reached=await walkMuseumHallAxis(f.page,f.read,'z',-4.3,4000)
  assert(Math.abs(reached.z+4.3)<.29)
  assert(f.now()>90000&&f.now()<=expectedRoom(13.6,.29,4000,360000))
  assert.deepEqual(f.log,[['down','ArrowUp'],['up','ArrowUp']])
 }finally{Date.now=real}
})

test('museum hall calibrates observed slower traversal, while the same stall still fails',async()=>{
 const real=Date.now
 try{
  const f=fixture({frameMs:2300,start:{x:0,z:9.3}});Date.now=f.now
  const reached=await walkMuseumHallAxis(f.page,f.read,'z',-4.3,1600)
  assert(Math.abs(reached.z+4.3)<.29)
  assert(f.now()>expectedRoom(13.6,.29,1600,360000)&&f.now()<=expectedRoom(13.6,.29,4000,360000))
  assert.deepEqual(f.log,[['down','ArrowUp'],['up','ArrowUp']])
  const stalled=fixture({stationary:true,frameMs:2300,start:{x:0,z:9.3}});Date.now=stalled.now
  await assert.rejects(walkMuseumHallAxis(stalled.page,stalled.read,'z',-4.3,1600),/movement stalled/)
  assert(!stalled.active()&&stalled.now()<21000)
 }finally{Date.now=real}
})

test('museum X fine input reaches the three observed near-vestibule stalls at strict tolerance',async()=>{
 const real=Date.now,museum=buildings.find(b=>b.id==='museum'),plan=museumWorld(museum),lower=plan.links.upper.vestibules[0]
 assert.deepEqual(lower,{x:4.9,z:-4.3,zone:'hall'})
 try{
  for(const start of [
   {x:4.363049151036111,z:-4.431017698391711}, // earlier #872
   {x:5.116986778381729,z:-4.502831372996663}, // #878
   {x:5.246038326542992,z:-4.459432197029082}, // #879
  ])for(const frameMs of [100,1100,3600])for(const observationFrames of [1,3])for(const initialVx of [0,HUMAN_INDOOR_SPEED,-HUMAN_INDOOR_SPEED]){
   const f=fixture({start,frameMs,observationFrames,initialVx,museum:true});Date.now=f.now
   const reached=await walkMuseumHallAxis(f.page,f.read,'x',lower.x,4000)
   assert(Math.abs(reached.x-lower.x)<.18,'unchanged strict X tolerance')
   assert(Math.abs(reached.z-lower.z)<.29,'unchanged strict Z tolerance')
   if(initialVx===0)assert(f.log.some(e=>e[0]==='joystick'),'real analog controller used from rest')
   assert(!f.active()&&Math.hypot(f.velocity().x,f.velocity().z)<1e-8,'fully braked and released')
  }
 }finally{Date.now=real}
})

test('museum X from actual hall entry switches from continuous key to fine joystick, and true stall still fails',async()=>{
 const real=Date.now,museum=buildings.find(b=>b.id==='museum'),room=roomFor(museum,'hall'),lower=museumWorld(museum).links.upper.vestibules[0]
 try{
  const f=fixture({start:room.entry,frameMs:3600,museum:true});Date.now=f.now
  await walkMuseumHallAxis(f.page,f.read,'z',lower.z,4000)
  const reached=await walkMuseumHallAxis(f.page,f.read,'x',lower.x,4000)
  assert(Math.abs(reached.x-lower.x)<.18&&Math.abs(reached.z-lower.z)<.29)
  assert(f.log.some(e=>e[0]==='down'&&e[1]==='ArrowRight'))
  assert(f.log.some(e=>e[0]==='joystick'&&e[1]==='down'))
  assert(!f.active())
  const blocked=fixture({start:{x:5.246038326542992,z:-4.459432197029082},frameMs:1100,museum:true,stationary:true})
  Date.now=blocked.now
  await assert.rejects(walkMuseumHallAxis(blocked.page,blocked.read,'x',lower.x,4000),/movement stalled/)
  // One initial released-input braking settle, then the original 18s
  // active-input watchdog. The pointer is always released on failure.
  assert(blocked.now()>=18000&&blocked.now()<25000)
  assert(!blocked.active()&&blocked.log.some(e=>e[0]==='joystick'&&e[1]==='up'))
 }finally{Date.now=real}
})

test('short shop threshold budget scales with measured frame time and stays bounded',()=>{
 assert.equal(shopThresholdTimeout(.58,1600),30000)
 assert.equal(shopThresholdTimeout(.58,2500),expectedShop(.58,2500))
 assert(shopThresholdTimeout(.58,2500)>shopThresholdTimeout(.58,1600))
 assert.equal(shopThresholdTimeout(2,4000),expectedShop(2,4000))
 assert(shopThresholdTimeout(2,4000)<=90000)
 assert.equal(shopThresholdTimeout(1000,4000),90000)
})
test('shop threshold holds real input until interior and releases on both success and stall',async()=>{
 for(const reason of ['inside','20s frame stall','2.5s simulated movement without entrance']){
  const log=[],page={keyboard:{async down(key){log.push(['down',key])},async up(key){log.push(['up',key])}},async evaluate(_,ms){assert.equal(ms,expectedShop(.58,2500));return {reason,simulated:.7}}}
  if(reason==='inside')assert.equal((await walkShopThreshold(page,.58,2500)).reason,'inside')
  else await assert.rejects(walkShopThreshold(page,.58,2500),/Shop walking threshold failed/)
  assert.deepEqual(log,[['down','w'],['up','w']])
 }
})
