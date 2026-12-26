import test from 'node:test'
import assert from 'node:assert/strict'
import {roomAxisTimeout,walkRoomAxis,walkMuseumHallAxis,softwareFrameBudget,shopThresholdTimeout,walkShopThreshold} from '../scripts/check-game-room-walk.mjs'
import {advanceClock,STEP} from '../public/game/city-performance.mjs'
import {HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED,pedestrianVelocity,acceptedPedestrianVelocity} from '../public/game/city-human-locomotion.mjs'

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

function fixture({stationary=false,tail=0,step=null,frameMs=100,start={x:0,z:6.7}}={}){
 let now=0,p={...start},held=null,previous=null,settles=0,v={x:0,z:0},carry=0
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
  const x=Number(key==='ArrowRight')-Number(key==='ArrowLeft'),z=Number(key==='ArrowDown')-Number(key==='ArrowUp')
  for(let i=0;i<clock.steps;i++){
   const n=pedestrianVelocity(v.x,v.z,x*HUMAN_INDOOR_SPEED,z*HUMAN_INDOOR_SPEED,STEP)
   const q={x:p.x+n.x*STEP,z:p.z+n.z*STEP};v=acceptedPedestrianVelocity(n.x,n.z,p,q,STEP);p=q
  }
 }
 const page={
  keyboard:{async down(key){assert.equal(held,null);held=key;log.push(['down',key])},async up(key){assert.equal(held,key);previous=key;held=null;log.push(['up',key])}},
  async waitForTimeout(ms){assert.equal(ms,100);advance(held)},
  async evaluate(_,wallMs){assert.equal(held,null,'brake only after key release');settles++
   if(step!==null){now+=400;if(tail&&settles===1){if(previous==='ArrowLeft')p.x-=tail;if(previous==='ArrowRight')p.x+=tail;if(previous==='ArrowUp')p.z-=tail;if(previous==='ArrowDown')p.z+=tail;}return .4}
   // One initial callback plus four 100ms simulation intervals, e.g.
   // 18s at 3.6s/frame. Respect the real settle watchdog.
   const start=now;advance(null);let simulated=0
   while(simulated<.4&&now-start<wallMs){advance(null);simulated+=Math.min(.1,frameMs/1000)}
   return simulated
  }
 }
 return {page,read:async()=>({...p}),now:()=>now,log,settles:()=>settles}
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
