import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {avatarOutfits,normalizeAvatarOutfit} from '../public/game/city-character.mjs'
import {signatureAvatarGeometry,skinSignatureAvatar,rigPose} from '../public/game/city-signature-rig.mjs'
test('all six outfits are present in the accessible wardrobe and have unique values',()=>{
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8')
 const values=[...html.matchAll(/name="avatar-outfit" value="([^"]+)"/g)].map(m=>m[1])
 assert.deepEqual(values,avatarOutfits)
 assert.equal(new Set(values).size,6)
 for(const style of values)assert.equal(normalizeAvatarOutfit(style),style)
})
test('new signature outfits skin correctly at idle, walk and run',()=>{
 for(const style of ['nocturne','solar']){
  const g=signatureAvatarGeometry(undefined,undefined,style)
  assert(g.p.length>0&&g.p.length===g.n.length)
  for(const speed of [0,.45,1])for(const t of [0,.23,.6]){
   const pose=skinSignatureAvatar(g,rigPose(t,speed))
   assert(pose.p.every(Number.isFinite)&&pose.n.every(Number.isFinite))
   assert(pose.low>-.25)
  }
 }
})
