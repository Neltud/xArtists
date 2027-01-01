import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exchanges,createEncounters} from '../public/game/cinema/encounters.mjs'
import {levels} from '../public/game/cinema/levels.mjs'
import {openInteriorAtlas} from '../public/game/city-material-texture.mjs'

test('each mission has two recorded lines and a complete amplitude track',()=>{
  assert.deepEqual(new Set(Object.keys(levels)),new Set(exchanges.keys()))
  for(const id of exchanges.keys()){
    const data=readFileSync(new URL('../public/game/cinema/voix/'+id+'.mp3',import.meta.url))
    assert.ok(data.length>70000&&data.length<90000,id)
    assert.equal(data.subarray(0,3).toString(),'ID3')
    assert.match(levels[id],/^[a-f0-9]{240}$/)
    for(const start of [0,113])assert.match(levels[id].slice(start,start+110),/[a-f]/)
  }
})
test('voice is opt-in, subtitles and mouth follow the sound clock and skip releases audio',async()=>{
  let clip,paused=false
  const node=()=>({style:{},setAttribute(){},append(...children){this.children=children},remove(){}})
  const doc={createElement(type){
    if(type!=='audio')return node()
    clip={currentTime:0,play:async()=>{},pause(){paused=true},load(){},removeAttribute(){}}
    return clip
  },defaultView:{addEventListener(){}},addEventListener(){}}
  const canvas={parentElement:node(),dataset:{}}
  const ctrl=createEncounters(doc,canvas)
  const data={room:{zone:'hall'},id:'editions',player:{x:1,z:2},enabled:true}
  const tick=()=>ctrl.update({...data,now:performance.now()})
  tick()
  const [label,line,audio,skip]=canvas.parentElement.children[0].children
  assert.equal(clip,undefined)
  assert.equal(audio.hidden,false)
  audio.onclick()
  await Promise.resolve()
  assert.match(clip.src,/editions\.mp3$/)
  assert.equal(canvas.dataset.dub,'playing')
  assert.equal(tick().beat,0)
  clip.currentTime=4.5
  const frame=tick()
  assert.equal(frame.beat,1)
  assert.equal(line.textContent,exchanges.get('editions')[1])
  assert.equal(frame.mouth,parseInt(levels.editions[135],16)/15)
  skip.onclick()
  assert.equal(paused,true)
  assert.equal(canvas.dataset.dub,undefined)
  assert.equal(tick(),undefined)
})
test('low graphics do not request the atlas, valid textures load once and can be released',()=>{
  const gl={createTexture:()=>({}),getParameter:()=>0,isContextLost:()=>false}
  for(const f of ['activeTexture','bindTexture','texImage2D','texParameteri','uniform1i','uniform1f','deleteTexture','pixelStorei','generateMipmap'])gl[f]=()=>{}
  const img={naturalWidth:1024,naturalHeight:1024}
  let requested=0
  const atlas=openInteriorAtlas(gl,()=>{requested++;return img})
  assert.equal(atlas.bind({},false),false)
  assert.equal(requested,0)
  atlas.bind({},true)
  img.onload()
  assert.equal(atlas.bind({},true),true)
  assert.equal(requested,1)
  atlas.dispose()
  assert.equal(atlas.bind({},true),false)
})
