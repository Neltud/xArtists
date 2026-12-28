import test from 'node:test'
import assert from 'node:assert/strict'
import {approachTerminal,terminalApproachTimeout} from '../scripts/check-game-terminal-approach.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
import {HUMAN_INDOOR_SPEED,HUMAN_WALK_SPEED} from '../public/game/city-human-locomotion.mjs'
import {roomTerminalGuide,interiorSegmentClear} from '../public/game/city-exit-guidance.mjs'
import {insideBlocked} from '../public/game/city-life.mjs'
const hall=id=>roomFor(buildings.find(b=>b.id===id),'hall')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
test('terminal budget follows real wall routes and remains finite; every segment traversable',()=>{
 assert(HUMAN_INDOOR_SPEED<HUMAN_WALK_SPEED)
 for(const id of ['studio','nft-factory','market','dao','wallet','trading','editions']){
  const room=hall(id),g=roomTerminalGuide(room,room.entry)
  assert(g.path.length>=2,id);assert.deepEqual(g.path[0],room.entry)
  let length=0;for(let i=1;i<g.path.length;i++){
   assert(interiorSegmentClear(g.path[i-1],g.path[i],(x,z)=>!insideBlocked(room,x,z)),id)
   length+=dist(g.path[i-1],g.path[i])
  }
  assert.deepEqual(g.goal,room.terminal)
  assert.equal(terminalApproachTimeout(room),Math.max(20000,Math.min(360000,(Math.ceil((Math.max(0,length-2.1)/HUMAN_INDOOR_SPEED+.4)/.1)+10)*1600)))
 }
 assert.equal(terminalApproachTimeout({entry:{x:0,z:0},terminal:{x:0,z:0}}),22400)
 assert.equal(terminalApproachTimeout({entry:{x:0,z:0},terminal:{x:0,z:1000}}),360000)
 assert(terminalApproachTimeout(hall('studio'))<terminalApproachTimeout(hall('dao')))
})
function fixture(room,advance=0,{falseReady=false,locale='fr',nearText}={}){
 let now=0,p={...room.entry,zone:'hall'},keys=[],clicks=[],direction={x:0,z:0}
 const guide=locale==='en'?'E · Guide and terminal':'E · Guide et terminal'
 const near={filter({hasText}){assert.equal(hasText,guide);return this},async textContent(){return nearText??guide},async waitFor({timeout}){now+=timeout;p={...p,x:p.x+direction.x*advance,z:p.z+direction.z*advance};if(falseReady||dist(p,room.terminal)<=2.1)return;const e=Error('timeout');e.name='TimeoutError';throw e}}
 const root={locator(selector){
  if(selector.startsWith('#map'))return {async waitFor({state}){assert.equal(state,'attached')},async evaluate(){return {...p}}}
  if(selector==='html')return {async getAttribute(name){assert.equal(name,'data-game-locale');return locale}}
  if(selector==='#world')return {async click(opts){clicks.push(opts)}}
  if(selector==='#near')return near
  throw Error('unexpected selector '+selector)
 }}
 return {root,page:{},keys,clicks,now:()=>now,drive:async d=>{direction=d;keys.push(d)}}
}
const straight={entry:{x:0,z:12},terminal:{x:0,z:0}}
test('stationary or wrong-way walk is rejected by watchdog and releases input',async()=>{
 const original=Date.now
 try{for(const advance of [0,-.2]){
  const f=fixture(straight,advance);Date.now=f.now
  await assert.rejects(approachTerminal(f.root,f.page,straight,{drive:f.drive}),/stalled.*no recent progress/)
  assert.equal(f.now(),15000);assert.deepEqual(f.keys.at(-1),{x:0,z:0})
 }}finally{Date.now=original}
})
test('actual progress may continue past 20s; same exact HUD and physical radius mandatory',async()=>{
 const original=Date.now
 try{
  const room=hall('market'),f=fixture(room,.16);Date.now=f.now
  const arrived=await approachTerminal(f.root,f.page,room,{drive:f.drive})
  assert(f.now()>20000&&f.now()<=arrived.timeout);assert(dist(arrived.reached,room.terminal)<=2.1)
  assert(f.keys.some(k=>Math.abs(k.x)>.1),'must steer toward offset wall')
  assert.deepEqual(f.keys.at(-1),{x:0,z:0})
  const bad=fixture(straight,0,{falseReady:true});Date.now=bad.now
  await assert.rejects(approachTerminal(bad.root,bad.page,straight,{drive:bad.drive}),/outside physical access radius/)
  assert.deepEqual(bad.keys.at(-1),{x:0,z:0})
 }finally{Date.now=original}
})

test('English native terminal uses its exact localized guidance and the same physical walk',async()=>{
 const original=Date.now
 try{
  const room=hall('market'),f=fixture(room,.16,{locale:'en'});Date.now=f.now
  const arrived=await approachTerminal(f.root,f.page,room,{drive:f.drive,lang:'en'})
  assert(f.now()>20000&&f.now()<=arrived.timeout);assert(dist(arrived.reached,room.terminal)<=2.1)
  assert(f.keys.some(k=>Math.abs(k.x)>.1),'must steer toward offset wall')
  assert.deepEqual(f.keys.at(-1),{x:0,z:0})
 }finally{Date.now=original}
})
test('wrong actual locale is rejected before focusing or steering; unsupported locale also rejected',async()=>{
 const f=fixture(straight,.2,{locale:'en'})
 await assert.rejects(approachTerminal(f.root,f.page,straight,{drive:f.drive}),/actual terminal locale must match the test/)
 await assert.rejects(approachTerminal(f.root,f.page,straight,{drive:f.drive,lang:'xx'}),/Unsupported terminal HUD locale/)
 assert.deepEqual(f.clicks,[]);assert.deepEqual(f.keys,[]);assert.equal(f.now(),0)
})
test('near text with an extra claim is rejected even when a partial locator matched and radius is valid',async()=>{
 const original=Date.now
 try{
  const f=fixture(straight,.25,{locale:'en',nearText:'E · Guide and terminal · unexpected claim'});Date.now=f.now
  await assert.rejects(approachTerminal(f.root,f.page,straight,{drive:f.drive,lang:'en'}),/exact localized terminal guidance/)
  assert.deepEqual(f.keys.at(-1),{x:0,z:0})
 }finally{Date.now=original}
})
