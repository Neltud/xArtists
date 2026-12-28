import assert from 'node:assert/strict'
import {HUMAN_INDOOR_SPEED} from '../public/game/city-human-locomotion.mjs'
import {canUseScreen} from '../public/game/spatial-screen.mjs'
import {roomTerminalGuide} from '../public/game/city-exit-guidance.mjs'
import {hudText,HUD_LOCALES} from '../public/game/city-hud-locale.mjs'

// Real input only. Planned paths are read-only geometry, never player state.
const SIMULATION_FRAME_SECONDS=.1
const SOFTWARE_FRAME_BUDGET_MS=1600
const STALL_MS=15000
const PROGRESS_METRES=.12
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const length=path=>path.slice(1).reduce((n,p,i)=>n+distance(path[i],p),0)
const routeFor=(room,p,previous=null)=>room.wallScreen?roomTerminalGuide(room,p,previous):{path:[p,room.terminal],goal:room.terminal}
export function terminalApproachTimeout(room,start=room.entry){
 const route=routeFor(room,start)
 assert(route?.path.length>=2,'No physical route to terminal')
 const travel=Math.max(0,length(route.path)-2.1)
 // Longer wall walks legitimately require more rendered frames; the 15 s
 // no-progress watchdog remains unchanged, and the total is strictly bounded.
 const frames=Math.ceil((travel/HUMAN_INDOOR_SPEED+.4)/SIMULATION_FRAME_SECONDS)+10
 return Math.max(20000,Math.min(360000,frames*SOFTWARE_FRAME_BUDGET_MS))
}
export function terminalSteering(from,to){
 const dx=to.x-from.x,dz=to.z-from.z,n=Math.hypot(dx,dz)
 if(n<.001)return {x:0,z:0}
 return {x:dx/n,z:dz/n}
}
function keyDriver(page){
 let keys=[]
 return async ({x,z})=>{
  const next=[];if(Math.abs(x)>.3827)next.push(x<0?'ArrowLeft':'ArrowRight');if(Math.abs(z)>.3827)next.push(z<0?'ArrowUp':'ArrowDown')
  for(const key of keys.filter(k=>!next.includes(k)))await page.keyboard.up(key)
  for(const key of next.filter(k=>!keys.includes(k)))await page.keyboard.down(key)
  keys=next
 }
}
export async function approachTerminal(root,page,room,{drive=keyDriver(page),focus=true,fromDoor=false,lang='fr'}={}){
 assert(HUD_LOCALES.includes(lang),'Unsupported terminal HUD locale');
 assert(room?.entry&&room?.terminal,'physical hall plan required')
 const map=root.locator('#map[data-local-x][data-local-z][data-local-zone="hall"]')
 const readPosition=async()=>{
  const p=await map.evaluate(el=>({x:Number(el.dataset.localX),z:Number(el.dataset.localZ),zone:el.dataset.localZone}))
  assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.zone==='hall','missing actual hall position')
  return p
 }
 await map.waitFor({state:'attached',timeout:60000})
 assert.equal(await root.locator('html').getAttribute('data-game-locale'),lang,'actual terminal locale must match the test')
 const initial=await readPosition()
 assert(distance(initial,room.entry)<.30||(fromDoor&&room.exit&&distance(initial,room.exit)<2.5),'terminal walk must start at the actual hall entrance or crossed doorway')
 if(focus)await root.locator('#world').click({position:{x:12,y:12}})
 const guideText=hudText(lang,'guideTerminal');assert(guideText);
 const near=root.locator('#near').filter({hasText:guideText}),timeout=terminalApproachTimeout(room,initial),deadline=Date.now()+timeout
 let p=initial,route=routeFor(room,p),best=length(route.path),lastProgress=Date.now()
 try{
  for(;;){
   const remaining=deadline-Date.now()
   if(remaining<=0)throw Error('Physical terminal walk exceeded '+timeout+' ms; remaining '+best.toFixed(2)+' m')
   assert(route?.path.length>=2,'Physical terminal route unavailable at accepted position '+JSON.stringify(p))
   const next=route.path[1]
   await drive(terminalSteering(p,next))
   try{await near.waitFor({timeout:Math.min(500,remaining)});break}
   catch(error){
    if(error.name!=='TimeoutError')throw error
    p=await readPosition()
    route=routeFor(room,p,route)
    assert(route?.path.length>=2,'Physical terminal route unavailable at accepted position '+JSON.stringify(p))
    const remainingMetres=length(route.path)
    if(best-remainingMetres>=PROGRESS_METRES){best=remainingMetres;lastProgress=Date.now()}
    if(Date.now()-lastProgress>=STALL_MS)throw Error('Physical terminal walk stalled at x='+p.x.toFixed(2)+', z='+p.z.toFixed(2)+' ('+remainingMetres.toFixed(2)+' m route remaining); no recent progress')
   }
  }
 }finally{await drive({x:0,z:0})}
 assert.equal(await near.textContent(),guideText,'exact localized terminal guidance')
 const reached=await readPosition()
 assert(canUseScreen(room,reached),'terminal HUD appeared outside physical access radius')
 return {initial,reached,timeout}
}
