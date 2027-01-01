import test from 'node:test'
import assert from 'node:assert/strict'
import {sideScene} from '../public/game/city-side-scenes.mjs'
import {facePose,poseFeatures} from '../public/game/city-character.mjs'
import {signatureAvatarGeometry,appendSignatureAvatar} from '../public/game/city-signature-rig.mjs'
import {outdoorArtWorks} from '../public/game/city-outdoor-art.mjs'
import {canalStops} from '../public/game/city-canal-navigation.mjs'
import {lunarTowers} from '../public/game/city-lunar-access.mjs'
import {relics} from '../public/game/city-relics.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {createEncounters} from '../public/game/cinema/encounters.mjs'

test('outdoor scenes resolve against live route IDs',()=>{
  const keys=new Set()
  for(const [name,places] of [['art',outdoorArtWorks],['canal',canalStops],['tower',lunarTowers]]){
    for(const place of places){
      const cue=sideScene({[name]:place.id})
      assert.equal(cue.key,place.id)
      assert.equal(cue.lines.length,2)
      keys.add(cue.key)
    }
  }
  assert.equal(keys.size,11)
  for(const key of ['path','frontier','antibes','promenade','moon'])
    assert.equal(sideScene({[key]:true}).key,key)
  for(const relic of relics){
    const place=buildings.find(b=>b.id===relic.id).name
    const cue=sideScene({relic,place})
    assert.equal(cue.title,relic.name)
    assert.ok(cue.lines[1].includes(place))
  }
})

test('side scenes respect completion and do not award any objective',()=>{
  const request=Object.freeze({room:true,id:'museum',loot:'key'})
  assert.equal(sideScene(request).title,'La clé')
  assert.equal(sideScene({...request,hasKey:true}),null)
  assert.equal(sideScene({...request,loot:'chest'}).title,'Le coffre fermé')
  assert.equal(sideScene({...request,loot:'chest',hasKey:true}).title,'Le coffre')
  assert.equal(sideScene({...request,loot:'chest',claimed:true}),null)
  assert.equal(sideScene({room:true,wave:true}).key,'wave')
  assert.equal(sideScene({room:true,wave:true,waveCompleted:true}),null)
  assert.equal(sideScene({practice:true,done:0}).key,'practice')
  assert.equal(sideScene({practice:true,done:3}),null)
  assert.equal(sideScene({flight:'ready',driving:true}).key,'flight')
  assert.equal(sideScene({flight:'flying',practice:true,done:0}),null)
  assert.equal(sideScene({airborne:true,moon:true}),null)
})

test('walking through an outdoor cue does not move the camera or replay on return',()=>{
  const node=()=>({style:{},setAttribute(){},append(){},remove(){}})
  const doc={createElement:node,defaultView:{addEventListener(){}},addEventListener(){}}
  const camera=createEncounters(doc,{parentElement:node(),dataset:{}})
  const play=(now,side)=>camera.update({room:null,player:{x:now/1000,z:0},enabled:true,now,side})
  const cue=sideScene({canal:'canal-bridge'})
  assert.equal(play(0,cue).side,'canal-bridge')
  assert.equal(play(3500,cue).beat,1)
  assert.equal(play(3700,null),undefined)
  assert.equal(play(3800,cue),undefined)
  assert.equal(play(4000,sideScene({path:true})).beat,0)
})

test('expression stays local to facial geometry and preserves shared bind pose',()=>{
  const rig=signatureAvatarGeometry(),initial=rig.p.slice()
  const moved=initial.slice()
  const pose=facePose(4.64,0,'observe',.9)
  assert.ok(pose.blink<.1&&pose.jaw>0)
  assert.equal(facePose(4.64,0,'observe',1,true).blink,1)
  assert.equal(facePose(0,0,'listen',NaN).jaw,0)
  poseFeatures(moved,rig.faceChannels,pose)
  let changed=0
  for(let i=0;i<moved.length;i++)if(moved[i]!==initial[i]){
    assert.ok(Number.isFinite(moved[i]))
    assert.ok(rig.faceChannels.some(r=>r.start<=i&&i<r.end))
    changed++
  }
  assert.ok(changed>40)
  const mesh={p:[],tri(a,b,c){this.p.push(...a,...b,...c)}}
  appendSignatureAvatar(mesh,{x:0,z:0,expressive:true,seconds:4.64,speechMouth:1})
  assert.equal(mesh.p.length,initial.length)
  assert.ok(mesh.p.every(Number.isFinite))
  assert.deepEqual(initial,rig.p)
})
