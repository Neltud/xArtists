import assert from 'node:assert/strict'
import {HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED} from '../public/game/city-human-locomotion.mjs'

// A real physical walk on the software-rendered browser. The game caps
// simulation delta at 100ms per render frame, so sub-frame key taps can
// disappear between two frame callbacks and never accelerate the capsule.
const TOLERANCE=.27
const PROGRESS=.05
const STALL_MS=18000
const SIM_FRAME_SECONDS=.1
const SOFTWARE_FRAME_MS=1600
const FINE_DISTANCE=.95
const FINE_MAGNITUDE=.25
const FINE_FRAME_ALLOWANCE=20
export function roomAxisTimeout(metres,{tolerance=TOLERANCE,frameBudgetMs=SOFTWARE_FRAME_MS,maxTimeoutMs=120000}={}){
 assert(Number.isFinite(metres)&&metres>=0,'invalid walk distance')
 const travel=Math.max(0,metres-tolerance)
 // Interior walking uses its own speed; street thresholds use the exterior speed.
 // Acceleration/braking margin and ten frames of focus/HUD variance.
 const frames=Math.ceil((travel/HUMAN_INDOOR_SPEED+.4)/SIM_FRAME_SECONDS)+10
 return Math.max(20000,Math.min(maxTimeoutMs,frames*frameBudgetMs))
}

async function settleAfterKeyUp(page,wallMs=15000){
 // Wait for actual browser animation callbacks, counting the same bounded
 // elapsed time as the game clock. This is observation only, never a
 // synthetic RAF, movement injection or modification of the game clock.
 const settled=await page.evaluate(wallMs=>new Promise(resolve=>{
  let previous=null,simulated=0,done=false,id=0
  const finish=()=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(timer);resolve(simulated)}
  const timer=setTimeout(finish,wallMs)
  const frame=now=>{
   if(previous!==null)simulated+=Math.max(0,Math.min(.1,(now-previous)/1000))
   previous=now
   if(simulated>=.4)finish();else id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
 }),wallMs)
 assert(settled>=.4,'Room movement release did not receive enough real render frames to brake')
}

export async function walkRoomAxis(page,read,axis,goal,options={}){
 const {tolerance=TOLERANCE,settleTimeoutMs=15000,fineAnalog=false,measureHallPace=false}=options
 assert(axis==='x'||axis==='z','invalid room walk axis')
 assert(Number.isFinite(goal),'invalid room walk goal')
 const initialDeadline=Date.now()+STALL_MS
 let position=await read()
 while(!position&&Date.now()<initialDeadline){await page.waitForTimeout(100);position=await read()}
 assert(position&&Number.isFinite(position[axis]),'Room navigation telemetry unavailable')
 const baseTimeout=roomAxisTimeout(Math.abs(goal-position[axis]),options)
 // Fine approach is only enabled for the narrow museum X alignment. The
 // bounded extra frame allowance pays for slower real joystick motion + braking.
 const timeout=fineAnalog?Math.min(options.maxTimeoutMs??120000,
  baseTimeout+FINE_FRAME_ALLOWANCE*(options.frameBudgetMs??SOFTWARE_FRAME_MS)):baseTimeout
 const startedAt=Date.now(),initialDistance=Math.abs(goal-position[axis]);let deadline=startedAt+timeout
 let best=Infinity,progressAt=Date.now(),held=null,joystickHeld=false,fine=false,fineSign=0
 const release=async()=>{
  if(held){const key=held;held=null;await page.keyboard.up(key)}
  if(joystickHeld){joystickHeld=false;fineSign=0;await page.mouse.up()}
 }
 const settle=async()=>{
  const started=Date.now()
  await settleAfterKeyUp(page,settleTimeoutMs)
  // Braking is deliberately released input, not a held-input stall.
  // Keep the original overall deadline and 18s active-motion watchdog.
  if(fineAnalog)progressAt+=Date.now()-started
 }
 const moveFine=async sign=>{
  const stick=page.locator('#moveJoystick'),box=await stick.boundingBox(),thumb=await stick.locator('.joystick-thumb').boundingBox()
  assert(box&&thumb,'Fine museum approach joystick unavailable')
  const radius=Math.max(1,(box.width-thumb.width)/2-4),travel=.14+.86*FINE_MAGNITUDE
  const x=box.x+box.width/2,y=box.y+box.height/2
  await page.mouse.move(x,y);await page.mouse.down();joystickHeld=true;fineSign=sign
  await page.mouse.move(x+(axis==='x'?sign*radius*travel:0),y+(axis==='z'?sign*radius*travel:0))
  await page.locator('#moveJoystick.joystick-active').waitFor({state:'visible',timeout:5000})
 }
 try{
  while(Date.now()<deadline){
   position=await read()
   if(!position){assert(Date.now()-progressAt<STALL_MS,'Room navigation telemetry unavailable');await page.waitForTimeout(100);continue}
   const error=goal-position[axis],distance=Math.abs(error)
   assert(Number.isFinite(distance),'invalid actual room position')
   if(distance<tolerance){
    if(held||joystickHeld){
     await release()
     await settle()
     position=await read()
     // Brake on the real floor before beginning the next, perpendicular
     // route segment. If inertia overshot, correct with actual input.
     if(!position||Math.abs(goal-position[axis])>=tolerance)continue
    }
    return position
   }
   if(fineAnalog&&!fine&&distance<=FINE_DISTANCE){
    // Full 2.35m/s key release can roll ~0.32m, greater than the
    // museum's 0.18m X tolerance. Brake BEFORE the final approach.
    await release();await settle()
    fine=true;best=Infinity;progressAt=Date.now()
    continue
   }
   if(distance<best-PROGRESS){
    best=distance;progressAt=Date.now()
    // The three entrance frames can underestimate the later software-renderer
    // cadence. Recalibrate ONLY on measured, monotonic accepted displacement
    // along the long museum Z aisle, never when blocked or reversing. The
    // existing 18s no-progress watchdog, coordinate tolerance and absolute
    // 360s ceiling remain unchanged. No injected movement or clock changes.
    const advanced=initialDistance-distance,elapsed=progressAt-startedAt
    if(measureHallPace&&!fineAnalog&&advanced>=2&&elapsed>0){
     const observed=Math.min(4000,Math.ceil(elapsed/advanced*HUMAN_INDOOR_SPEED*SIM_FRAME_SECONDS*1.25/100)*100)
     const calibrated=roomAxisTimeout(initialDistance,{...options,frameBudgetMs:Math.max(options.frameBudgetMs??SOFTWARE_FRAME_MS,observed)})
     deadline=Math.max(deadline,startedAt+calibrated)
    }
   }
   assert(Date.now()-progressAt<STALL_MS,'Room movement stalled toward '+axis+'='+goal+' from '+JSON.stringify(position))
   const key=axis==='x'?(error<0?'ArrowLeft':'ArrowRight'):(error<0?'ArrowUp':'ArrowDown')
   if(fine){
    const sign=Math.sign(error)
    if(joystickHeld&&fineSign!==sign){await release();await settle();continue}
    if(!joystickHeld)await moveFine(sign)
   }else if(held!==key){
    await release()
    await page.keyboard.down(key);held=key
   }
   // The key stays held while telemetry is polled. Slow CDP calls and render
   // frames therefore cannot turn forward movement into missed short taps.
   await page.waitForTimeout(100)
  }
  assert.fail('Walking did not reach '+axis+'='+goal+' from '+JSON.stringify(position)+' within '+timeout+' ms')
 }finally{await release()}
}

// Measure three genuine animation-frame intervals once at the entrance.
// The game clamps each frame to 100ms of simulation; slow software renderers
// therefore need a distance-based wall budget calibrated to their cadence.
// No clock override, skipped render, position injection, or gameplay change.
export function softwareFrameBudget(intervals){
 const valid=intervals.filter(ms=>Number.isFinite(ms)&&ms>0)
 const mean=valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:0
 return Math.max(SOFTWARE_FRAME_MS,Math.min(4000,Math.ceil(mean*1.25/100)*100))
}
export async function sampleSoftwareFrameBudget(page){
 const intervals=await page.evaluate(()=>new Promise(resolve=>{
  let previous=null,id=0,done=false
  const samples=[]
  const finish=()=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(timer);resolve(samples)}
  const timer=setTimeout(finish,18000)
  const frame=now=>{
   if(previous!==null)samples.push(now-previous)
   previous=now
   if(samples.length>=3)finish();else id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
 }))
 return softwareFrameBudget(intervals)
}
export async function walkMuseumHallAxis(page,read,axis,goal,frameBudgetMs){
 const tolerance=axis==='z'?.29:.18
 // The old fixed 90s budget could expire while the player was still
 // progressing on a clear 13.6m hall aisle. Keep the 18s stall watchdog,
 // original coordinate tolerances, and a hard six-minute ceiling.
 return walkRoomAxis(page,read,axis,goal,{tolerance,frameBudgetMs,maxTimeoutMs:360000,settleTimeoutMs:30000,fineAnalog:axis==='x',measureHallPace:axis==='z'})
}

// A short street threshold should require far less than 2.5 seconds of
// game time. There is no continuous street-coordinate DOM telemetry, so
// enforce both that simulation budget and a 20s rendered-frame stall guard.
export function shopThresholdTimeout(metres,frameBudgetMs){
 const frames=Math.ceil((metres/HUMAN_WALK_SPEED+.4)/SIM_FRAME_SECONDS)+10
 return Math.max(30000,Math.min(90000,frames*frameBudgetMs))
}
export async function walkShopThreshold(page,metres,frameBudgetMs){
 assert(Number.isFinite(metres)&&metres>0&&metres<=2,'expected short shop approach')
 const wallMs=shopThresholdTimeout(metres,frameBudgetMs)
 await page.keyboard.down('w')
 try{
  const result=await page.evaluate(wallMs=>new Promise(resolve=>{
   let previous=null,simulated=0,id=0,done=false,stallTimer
   const finish=reason=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(wallTimer);clearTimeout(stallTimer);resolve({reason,simulated})}
   const wallTimer=setTimeout(()=>finish('wall timeout'),wallMs)
   const watch=()=>{clearTimeout(stallTimer);stallTimer=setTimeout(()=>finish('20s frame stall'),20000)}
   watch()
   const frame=now=>{
    if(previous!==null)simulated+=Math.max(0,Math.min(.1,(now-previous)/1000))
    previous=now;watch()
    if(document.getElementById('mode')?.textContent.includes('Intérieur')){finish('inside');return}
    if(simulated>=2.5){finish('2.5s simulated movement without entrance');return}
    id=requestAnimationFrame(frame)
   }
   id=requestAnimationFrame(frame)
  }),wallMs)
  assert.equal(result.reason,'inside','Shop walking threshold failed: '+JSON.stringify(result))
  return result
 }finally{await page.keyboard.up('w')}
}
