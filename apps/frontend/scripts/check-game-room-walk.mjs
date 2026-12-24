import assert from 'node:assert/strict'
import {HUMAN_WALK_SPEED} from '../public/game/city-human-locomotion.mjs'

// A real physical walk on the software-rendered browser. The game caps
// simulation delta at 100ms per render frame, so sub-frame key taps can
// disappear between two frame callbacks and never accelerate the capsule.
const TOLERANCE=.27
const PROGRESS=.05
const STALL_MS=18000
const SIM_FRAME_SECONDS=.1
const SOFTWARE_FRAME_MS=1600
export function roomAxisTimeout(metres){
 assert(Number.isFinite(metres)&&metres>=0,'invalid walk distance')
 const travel=Math.max(0,metres-TOLERANCE)
 // Acceleration/braking margin and ten frames of focus/HUD variance.
 const frames=Math.ceil((travel/HUMAN_WALK_SPEED+.4)/SIM_FRAME_SECONDS)+10
 return Math.max(20000,Math.min(120000,frames*SOFTWARE_FRAME_MS))
}

async function settleAfterKeyUp(page){
 // Wait for actual browser animation callbacks, counting the same bounded
 // elapsed time as the game clock. This is observation only, never a
 // synthetic RAF, movement injection or modification of the game clock.
 const settled=await page.evaluate(()=>new Promise(resolve=>{
  let previous=null,simulated=0,done=false,id=0
  const finish=()=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(timer);resolve(simulated)}
  const timer=setTimeout(finish,15000)
  const frame=now=>{
   if(previous!==null)simulated+=Math.max(0,Math.min(.1,(now-previous)/1000))
   previous=now
   if(simulated>=.4)finish();else id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
 }))
 assert(settled>=.4,'Room movement release did not receive enough real render frames to brake')
}

export async function walkRoomAxis(page,read,axis,goal){
 assert(axis==='x'||axis==='z','invalid room walk axis')
 assert(Number.isFinite(goal),'invalid room walk goal')
 const initialDeadline=Date.now()+STALL_MS
 let position=await read()
 while(!position&&Date.now()<initialDeadline){await page.waitForTimeout(100);position=await read()}
 assert(position&&Number.isFinite(position[axis]),'Room navigation telemetry unavailable')
 const timeout=roomAxisTimeout(Math.abs(goal-position[axis]))
 const deadline=Date.now()+timeout
 let best=Infinity,progressAt=Date.now(),held=null
 const release=async()=>{if(held){const key=held;held=null;await page.keyboard.up(key)}}
 try{
  while(Date.now()<deadline){
   position=await read()
   if(!position){assert(Date.now()-progressAt<STALL_MS,'Room navigation telemetry unavailable');await page.waitForTimeout(100);continue}
   const error=goal-position[axis],distance=Math.abs(error)
   assert(Number.isFinite(distance),'invalid actual room position')
   if(distance<TOLERANCE){
    if(held){
     await release()
     await settleAfterKeyUp(page)
     position=await read()
     // Brake on the real floor before beginning the next, perpendicular
     // route segment. If inertia overshot, correct with actual input.
     if(!position||Math.abs(goal-position[axis])>=TOLERANCE)continue
    }
    return position
   }
   if(distance<best-PROGRESS){best=distance;progressAt=Date.now()}
   assert(Date.now()-progressAt<STALL_MS,'Room movement stalled toward '+axis+'='+goal+' from '+JSON.stringify(position))
   const key=axis==='x'?(error<0?'ArrowLeft':'ArrowRight'):(error<0?'ArrowUp':'ArrowDown')
   if(held!==key){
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
