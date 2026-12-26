import assert from 'node:assert/strict'
import {HUMAN_INDOOR_SPEED} from '../public/game/city-human-locomotion.mjs'
import {canUseScreen} from '../public/game/spatial-screen.mjs'

// SwiftShader can take over a second to draw each actual desktop frame.
// advanceClock caps each simulation frame at 100 ms; the wall-clock budget
// must therefore be based on metres (and the current interior walking speed), not a
// single 20-second limit inherited from the old faster locomotion.
const SIMULATION_FRAME_SECONDS=.1
const SOFTWARE_FRAME_BUDGET_MS=1600
const STALL_MS=15000
const PROGRESS_METRES=.12
const distance=(room,p)=>Math.hypot(p.x-room.terminal.x,p.z-room.terminal.z)
export function terminalApproachTimeout(room){
 const travel=Math.max(0,distance(room,room.entry)-2.1)
 // .4 sim seconds for the acceleration ramp, and ten spare rendered frames
 // for focus, the first input frame, HUD refresh and frame variance.
 const frames=Math.ceil((travel/HUMAN_INDOOR_SPEED+.4)/SIMULATION_FRAME_SECONDS)+10
 return Math.max(20000,Math.min(120000,frames*SOFTWARE_FRAME_BUDGET_MS))
}

export async function approachTerminal(root,page,room){
 assert(room?.entry&&room?.terminal,'physical hall plan required')
 const map=root.locator('#map[data-local-x][data-local-z][data-local-zone="hall"]')
 const readPosition=async()=>{
  const p=await map.evaluate(el=>({x:Number(el.dataset.localX),z:Number(el.dataset.localZ),zone:el.dataset.localZone}))
  assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.zone==='hall','missing actual hall position')
  return p
 }
 // This is the existing accessibility/map telemetry from actual accepted
 // movement, not a test-only API or an injected player position.
 await map.waitFor({state:'attached',timeout:60000})
 const initial=await readPosition()
 assert(Math.hypot(initial.x-room.entry.x,initial.z-room.entry.z)<.30,'terminal walk must start at the actual hall entrance')
 await root.locator('#world').click({position:{x:12,y:12}})
 const near=root.locator('#near').filter({hasText:'Guide et terminal'})
 const timeout=terminalApproachTimeout(room)
 const deadline=Date.now()+timeout
 let best=distance(room,initial),lastProgress=Date.now()
 await page.keyboard.down('ArrowUp')
 try{
  for(;;){
   const remaining=deadline-Date.now()
   if(remaining<=0)throw Error('Physical terminal walk exceeded '+timeout+' ms; remaining '+best.toFixed(2)+' m')
   try{
    await near.waitFor({timeout:Math.min(3000,remaining)})
    break
   }catch(error){
    if(error.name!=='TimeoutError')throw error
    const p=await readPosition(),remainingMetres=distance(room,p)
    if(best-remainingMetres>=PROGRESS_METRES){best=remainingMetres;lastProgress=Date.now()}
    if(Date.now()-lastProgress>=STALL_MS)throw Error('Physical terminal walk stalled at x='+p.x.toFixed(2)+', z='+p.z.toFixed(2)+' ('+remainingMetres.toFixed(2)+' m from terminal), held ArrowUp; no recent progress')
   }
  }
 }finally{await page.keyboard.up('ArrowUp')}
 // Same HUD requirement and the same real 2.1m accessibility gate. Arrival
 // cannot pass merely because a visual animation or timeout completed.
 const reached=await readPosition()
 assert(canUseScreen(room,reached),'terminal HUD appeared outside physical access radius')
 return {initial,reached,timeout}
}
