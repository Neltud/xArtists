import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings} from '../public/game/city-map.mjs'
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs'
import {narrativeMissions} from '../public/game/city-narrative.mjs'
import {scriptFor,exchanges,lens,createEncounters} from '../public/game/cinema/encounters.mjs'

test('every canonical mission and playable city room has its own dialogue',()=>{
  const keys=new Set()
  assert.deepEqual(new Set(exchanges.keys()),new Set(narrativeMissions.map(m=>m.id)))
  for(const b of buildings){
    for(const zone of roomZonesFor(b)){
      const room=roomFor(b,zone)
      const before=JSON.stringify(room)
      const {title,lines}=scriptFor(b.id,room)
      assert.ok(title && lines.length===2 && lines.every(s=>typeof s==='string' && s.trim()))
      assert.ok(!lines[0].startsWith('On entre dans'),b.id+' '+zone)
      assert.equal(JSON.stringify(room),before)
      assert.ok(!keys.has(lines.join('|')))
      keys.add(lines.join('|'))
    }
  }
  assert.equal(keys.size,146)
})

test('camera returns to exact gameplay pose in portrait and landscape',()=>{
  const pose={eye:[0,1.8,5],center:[0,1.4,1],fov:1}
  for(const aspect of [.46,1.8]){
    const target={x:2,z:0}
    const first=lens(pose,target,0,aspect)
    assert.equal(first.eye,pose.eye)
    assert.ok(first.center[0]>0 && first.fov<1)
    assert.deepEqual(lens(pose,{x:2,z:9},1,aspect).center,pose.center)
    assert.equal(lens(pose,target,8,aspect),pose)
  }
})

test('subtitle lifecycle, cancellation and repeat visit',()=>{
  const handlers={}
  const node=()=>({style:{},setAttribute(){},append(...children){this.children=children},remove(){},contains(){return false}})
  const doc={createElement:node,defaultView:{addEventListener(){}},addEventListener(k,f){handlers[k]=f}}
  const canvas={parentElement:node(),dataset:{}}
  const controller=createEncounters(doc,canvas)
  const data={room:{zone:'hall'},id:'museum',player:{x:1,z:2},enabled:true}
  const tick=now=>controller.update({...data,now})
  assert.equal(tick(0).beat,0)
  assert.equal(tick(3500).beat,1)
  assert.equal(tick(8000),undefined)
  assert.equal(tick(9000),undefined)
  data.room={zone:'wing'}
  assert.equal(tick(9200).beat,0)
  handlers.pointerdown({})
  assert.equal(tick(9300),undefined)
  data.room=null
  tick(9400)
  data.room={zone:'hall'}
  assert.equal(tick(9500).beat,0)
  data.player.x+=1
  assert.equal(tick(9600),undefined)
  assert.equal(canvas.dataset.encounter,undefined)
})
