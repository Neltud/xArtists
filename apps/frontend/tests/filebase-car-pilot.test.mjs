import test from 'node:test'
import assert from 'node:assert/strict'
import {exportLocalCollectionArchive} from '../src/lib/collectionArchive.mjs'
import {prepareArtCollection} from '../src/lib/artCollectionPaper.mjs'
import {inspectPilotCar,publishPilotCar} from '../scripts/lib/filebase-car-pilot.mjs'
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0foAAAAASUVORK5CYII=','base64')
async function fixture(){
 const plan=await prepareArtCollection({title:'Recette',description:'Image de recette',quantity:1,seed:'recette-filebase',mode:'template',rightsConfirmed:true})
 const {archive,manifest}=await exportLocalCollectionArchive({title:plan.title,editions:plan.editions,planDigest:plan.planDigest,rightsDeclared:true,files:[new File([png],'001.png',{type:'image/png'})]})
 return {bytes:new Uint8Array(await archive.arrayBuffer()),manifest}
}
const token='fixture-not-a-real-token-000'
test('offline CAR validation verifies original bytes and refuses altered manifest',async()=>{
 const {bytes,manifest}=await fixture()
 assert.equal((await inspectPilotCar(bytes,manifest)).local_verified,true)
 const altered=structuredClone(manifest);altered.editions[0].image_sha256='0'.repeat(64)
 await assert.rejects(inspectPilotCar(bytes,altered),/verification failed/)
 const corrupt=bytes.slice();corrupt[corrupt.length-1]^=1
 await assert.rejects(inspectPilotCar(corrupt,manifest))
})
test('explicit operator import preserves root and records uncertainty before network request',async()=>{
 const {bytes,manifest}=await fixture();const events=[]
 const report=await publishPilotCar(bytes,manifest,{token,confirmRoot:manifest.archive_root,
  recordAttempt:async receipt=>{assert.equal(receipt.status,'unknown_pending_reconciliation');events.push('receipt')},
  request:async(url,opts)=>{
   assert.equal(opts.headers.authorization,'Bearer '+token);assert.equal(opts.redirect,'error')
   if(events.length===1){
    assert.equal(url,'https://rpc.filebase.io/api/v0/dag/import?pin-roots=true')
    assert.deepEqual(new Uint8Array(await opts.body.get('file').arrayBuffer()),bytes)
    events.push('import');return new Response('{}')
   }
   assert.equal(url,'https://rpc.filebase.io/api/v0/pin/ls?arg='+manifest.archive_root)
   events.push('pin');return Response.json({Keys:{[manifest.archive_root]:{Type:'recursive'}}})
  }})
 assert.deepEqual(events,['receipt','import','pin'])
 assert.equal(report.provider_pin_reported,true)
 assert.equal(report.public_read_verified,false);assert.equal(report.persistence_verified,false);assert.equal(report.mint_verified,false)
})
test('bad confirmation, failed receipt and ambiguous provider never trigger replay',async()=>{
 const {bytes,manifest}=await fixture();let count=0
 const request=async()=>{count++;throw Error('timeout')}
 const recordAttempt=async()=>{}
 await assert.rejects(publishPilotCar(bytes,manifest,{token,confirmRoot:'wrong',recordAttempt,request}),/confirmation/)
 for(const invalid of [token+' ',token+'\n',token+'\u0000']){
  await assert.rejects(publishPilotCar(bytes,manifest,{
   token:invalid,confirmRoot:manifest.archive_root,request,
   recordAttempt:async()=>assert.fail('Invalid credentials must not reserve an attempt'),
  }),/bucket token required/)
 }
 await assert.rejects(publishPilotCar(bytes,manifest,{token,confirmRoot:manifest.archive_root,recordAttempt:async()=>{throw Error('disk full')},request}),/disk full/)
 assert.equal(count,0)
 await assert.rejects(publishPilotCar(bytes,manifest,{token,confirmRoot:manifest.archive_root,recordAttempt,request}),/timeout/)
 assert.equal(count,1)
})
