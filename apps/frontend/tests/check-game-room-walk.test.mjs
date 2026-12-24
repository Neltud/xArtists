import test from 'node:test'
import assert from 'node:assert/strict'
import {roomAxisTimeout,walkRoomAxis} from '../scripts/check-game-room-walk.mjs'

test('room axis budget scales with authored metres and stays capped',()=>{
 assert.equal(roomAxisTimeout(6.1),78400)
 assert.equal(roomAxisTimeout(10.25),116800)
 assert.equal(roomAxisTimeout(1.85),38400)
 assert.equal(roomAxisTimeout(1000),120000)
})

function fixture({stationary=false,tail=0,step=.17,frameMs=100}={}){
 let now=0,p={x:0,z:6.7},held=null,previous=null,settles=0
 const log=[],advance=key=>{
  if(stationary||!key)return
  if(key==='ArrowLeft')p.x-=step
  if(key==='ArrowRight')p.x+=step
  if(key==='ArrowUp')p.z-=step
  if(key==='ArrowDown')p.z+=step
 }
 const page={
  keyboard:{async down(key){assert.equal(held,null);held=key;log.push(['down',key])},async up(key){assert.equal(held,key);previous=key;held=null;log.push(['up',key])}},
  async waitForTimeout(ms){assert.equal(ms,100);now+=frameMs;advance(held)},
  async evaluate(){assert.equal(held,null,'brake only after key release');settles++;now+=400;if(tail&&settles===1){const orig=step;if(previous==='ArrowLeft')p.x-=tail;if(previous==='ArrowRight')p.x+=tail;if(previous==='ArrowUp')p.z-=tail;if(previous==='ArrowDown')p.z+=tail;}return .4}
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
