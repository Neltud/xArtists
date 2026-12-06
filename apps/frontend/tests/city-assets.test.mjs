import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {cityAssetIds,buildCityAsset,decodeCityAsset,appendCityAsset,cityAssetForKind,cityAssetScale} from '../public/game/city-assets.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {interiorFor} from '../public/game/city-life.mjs'
test('five reproducible GLB 2.0 models load in the project Three.js GLTFLoader',async()=>{
 for(const id of cityAssetIds){
  const bytes=buildCityAsset(id)
  assert.deepEqual(bytes,buildCityAsset(id))
  const g=decodeCityAsset(bytes)
  assert(bytes.length<256*1024);assert(g.i.length/3>4000&&g.i.length/3<8000)
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
  const meshes=[];gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
  assert.equal(meshes.length,1);assert.equal(meshes[0].geometry.attributes.position.count,g.p.length/3)
  assert.equal(meshes[0].geometry.index.count,g.i.length)
  assert.equal(meshes[0].material.metalness,.35)
  for(let i=0;i<g.n.length;i+=3)assert(Math.abs(Math.hypot(g.n[i],g.n[i+1],g.n[i+2])-1)<.001)
  const m={p:[0,0,0],c:[1,1,1]};appendCityAsset(m,id,1,2,3,1)
  assert.equal(m.p.length,m.c.length);assert.equal(m.normalOverrides[0].start,3)
  assert.equal(m.normalOverrides[0].normals.length,g.i.length*3)
 }
})
test('invalid or truncated binary is rejected and only known object models are placed',()=>{
 const bytes=buildCityAsset('orbit'),bad=bytes.slice();bad[0]=0
 assert.throws(()=>decodeCityAsset(bad));assert.throws(()=>decodeCityAsset(bytes.slice(0,-1)));assert.throws(()=>buildCityAsset('unknown'))
 assert.throws(()=>appendCityAsset({p:[],c:[]},'orbit',0,0,0,NaN))
 assert.equal(cityAssetForKind('constructor'),null)
 let count=0
 for(const b of buildings){const room=interiorFor(b);for(const o of room.objects){
  const id=cityAssetForKind(o.kind);if(!id)continue
  const g=decodeCityAsset(buildCityAsset(id)),s=cityAssetScale(o)
  for(let k=0;k<g.p.length;k+=3){assert(Math.abs(g.p[k]*s)<o.w/2);assert(Math.abs(g.p[k+2]*s)<o.d/2);assert(o.h+.08+g.p[k+1]*s<room.height)}
  count++
 }}
 assert(count>20)
})
