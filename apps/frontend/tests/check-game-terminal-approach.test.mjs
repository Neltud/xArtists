import test from 'node:test'
import assert from 'node:assert/strict'
import {approachTerminal,terminalApproachTimeout} from '../scripts/check-game-terminal-approach.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor} from '../public/game/city-rooms.mjs'
import {HUMAN_INDOOR_SPEED,HUMAN_WALK_SPEED} from '../public/game/city-human-locomotion.mjs'

const hall=id=>roomFor(buildings.find(b=>b.id===id),'hall')
test('terminal browser budget follows actual hall metres and remains bounded',()=>{
 const studio=terminalApproachTimeout(hall('studio')),market=terminalApproachTimeout(hall('market')),dao=terminalApproachTimeout(hall('dao'))
 assert(HUMAN_INDOOR_SPEED<HUMAN_WALK_SPEED)
 const expected=room=>{const metres=Math.max(0,Math.hypot(room.entry.x-room.terminal.x,room.entry.z-room.terminal.z)-2.1);return Math.max(20000,Math.min(120000,(Math.ceil(10*(metres/HUMAN_INDOOR_SPEED+.4))+10)*1600))}
 for(const id of ['studio','market','dao','wallet'])assert.equal(terminalApproachTimeout(hall(id)),expected(hall(id)))
 const zero={entry:{x:0,z:0},terminal:{x:0,z:0}};assert.equal(terminalApproachTimeout(zero),expected(zero));assert(terminalApproachTimeout(zero)>=20000)
 assert.equal(terminalApproachTimeout({entry:{x:0,z:0},terminal:{x:0,z:1000}}),120000)
 assert(studio<market&&market<dao&&dao<=120000)
 assert.equal(terminalApproachTimeout(hall('wallet')),market)
})

function fixture(room,advance=0,{falseReady=false}={}){
 let now=0,p={...room.entry,zone:'hall'},keys=[],clicks=[]
 const near={filter({hasText}){assert.equal(hasText,'Guide et terminal');return this},async waitFor({timeout}){now+=timeout;p={...p,z:p.z-advance};if(falseReady||Math.hypot(p.x-room.terminal.x,p.z-room.terminal.z)<=2.1)return;const e=Error('timeout');e.name='TimeoutError';throw e}}
 const root={locator(selector){
  if(selector.startsWith('#map'))return {async waitFor({state}){assert.equal(state,'attached')},async evaluate(){return {...p}}}
  if(selector==='#world')return {async click(opts){clicks.push(opts)}}
  if(selector==='#near')return near
  throw Error('unexpected selector '+selector)
 }}
 const page={keyboard:{async down(key){keys.push(['down',key])},async up(key){keys.push(['up',key])}}}
 return {root,page,keys,clicks,now:()=>now}
}

test('stationary or wrong-way walk is rejected by watchdog and releases ArrowUp',async()=>{
 const original=Date.now
 try{
  for(const advance of [0,-.2]){
   const f=fixture(hall('market'),advance);Date.now=f.now
   await assert.rejects(approachTerminal(f.root,f.page,hall('market')),/stalled.*no recent progress/)
   assert.equal(f.now(),15000);assert.deepEqual(f.keys,[['down','ArrowUp'],['up','ArrowUp']])
  }
 }finally{Date.now=original}
})
test('actual progress may continue past 20s; same exact HUD and physical radius are mandatory',async()=>{
 const original=Date.now
 try{
  const room=hall('market'),f=fixture(room,.35);Date.now=f.now
  const arrived=await approachTerminal(f.root,f.page,room)
  assert(f.now()>20000&&f.now()<=arrived.timeout)
  assert(Math.hypot(arrived.reached.x-room.terminal.x,arrived.reached.z-room.terminal.z)<=2.1)
  assert.deepEqual(f.keys,[['down','ArrowUp'],['up','ArrowUp']])
  const bad=fixture(room,0,{falseReady:true});Date.now=bad.now
  await assert.rejects(approachTerminal(bad.root,bad.page,room),/outside physical access radius/)
  assert.deepEqual(bad.keys,[['down','ArrowUp'],['up','ArrowUp']])
 }finally{Date.now=original}
})
