import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildings} from '../public/game/city-map.mjs'
const source=readFileSync(new URL('../public/game/astrolabe/story.js',import.meta.url),'utf8')
const {campaign,stages,ringInput,instruments}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
for(const ending of ['home','sky'])test('3D journey, resume and '+ending,()=>{
 let raw='invalid'
 const storage={getItem:()=>raw,setItem:(k,v)=>raw=v,removeItem:()=>raw=null}
 let state=campaign(storage)
 state.act(3,false)
 for(const [i,code] of ['201','210','012','120','201'].entries()){
  const place=buildings.find(b=>b.id===stages[i][0])
  assert.ok(place)
  state.act(3,true);assert.equal(state.i,i)
  for(const [j,n] of [...code].entries())for(let k=0;k<Number(n);k++)state.act(j,true)
  state=campaign(storage)
  let faces=0
  instruments({quad(...args){faces++;for(const a of args)assert.ok(a.every(Number.isFinite))},box(){},prism(){}},place.door,state,0,c=>c)
  assert.ok(faces>0)
  state.act(3,false);assert.equal(state.i,i)
  state.act(3,true);assert.equal(state.i,i+1)
 }
 state.act(ending==='home'?0:1,true)
 assert.equal(campaign(storage).end,ending)
 state.reset();assert.equal(campaign(storage).i,-1)
})
test('ring taps ignore camera drag and cancelled gestures',()=>{
 const s=campaign(null),events={}
 s.act(3,false)
 ringInput({addEventListener:(k,f)=>events[k]=f,getBoundingClientRect:()=>({left:10,top:15})},s,()=>[null,{x:20,y:10}])
 const e={pointerId:1,button:0,clientX:30,clientY:25}
 events.pointerdown(e);events.pointermove({...e,clientX:90});events.pointerup(e)
 events.pointerdown(e);events.pointercancel(e);events.pointerup(e)
 assert.deepEqual(s.digits,[0,0,0])
 events.pointerdown(e);events.pointerup(e)
 assert.deepEqual(s.digits,[0,1,0])
})
