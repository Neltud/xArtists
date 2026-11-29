import test from 'node:test'
import assert from 'node:assert/strict'
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import * as cbor from '@ipld/dag-cbor'
import { importBytes } from 'ipfs-unixfs-importer'
import { fixedSize } from 'ipfs-unixfs-importer/chunker'
import { createHash } from 'node:crypto'
import { verifyPublicCollection } from '../scripts/lib/verify-public-collection.mjs'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const raw = async bytes => (await importBytes(bytes,{put:async key=>key},{
  chunker:fixedSize({chunkSize:256*1024}),cidVersion:1,rawLeaves:true,
  reduceSingleLeafToSelf:false,blockWriteConcurrency:1,
})).cid
async function fixture() {
  const image = Buffer.from('example test bytes')
  const imageCid = await raw(image)
  const imageUri = 'ipfs://' + imageCid
  const meta = Buffer.from(JSON.stringify({name:'Edition 1', image:imageUri,
    properties:{edition:1,image_sha256:sha(image)}}))
  const metaCid = await raw(meta)
  const rootBytes = cbor.encode({version:1,editions:[[imageCid,metaCid]]})
  const root = CID.createV1(cbor.code, await sha256.digest(rootBytes))
  const manifest = {schema:'xartists-collection-archive/v1',rights_declared:true,
    quantity:1,archive_root:String(root),editions:[{edition:1,name:'Edition 1',
      image_uri:imageUri,image_sha256:sha(image),image_bytes:image.length,
      metadata_uri:'ipfs://'+metaCid,metadata_sha256:sha(meta)}]}
  const blocks = new Map([[String(root)+'?format=raw',rootBytes],
    [String(imageCid),image],[String(metaCid),meta]])
  const calls = []
  const request = async (url,options) => {
    calls.push(url)
    assert.equal(options.method,'GET');assert.equal(options.redirect,'error')
    const bytes=blocks.get(url.replace('https://gateway.example/ipfs/',''))
    return bytes ? new Response(bytes) : new Response(null,{status:404})
  }
  return {manifest,blocks,request,calls,imageCid,metaCid,root}
}
const gateway = 'https://gateway.example'
test('public proof verifies root, exact image and metadata but not persistence or mint',async()=>{
  const {manifest,request,calls}=await fixture()
  const before=JSON.stringify(manifest)
  const result=await verifyPublicCollection(manifest,gateway,{request})
  assert.equal(result.public_read_verified,true)
  assert.equal(result.verified,1)
  assert.equal(result.persistence_verified,false)
  assert.equal(result.mint_verified,false)
  assert.equal(calls.length,3)
  assert.equal(JSON.stringify(manifest),before)
})
test('missing or altered image yields no public proof',async()=>{
  for(const missing of [true,false]){
    const {manifest,request,blocks,imageCid}=await fixture()
    if(missing)blocks.delete(String(imageCid))
    else blocks.set(String(imageCid),Buffer.alloc(manifest.editions[0].image_bytes))
    const result=await verifyPublicCollection(manifest,gateway,{request})
    assert.equal(result.public_read_verified,false)
    assert.equal(result.verified,0)
    assert.equal(result.failures[0].edition,1)
  }
})
test('tampered root or mismatched links reject before reading editions',async()=>{
  const a=await fixture()
  a.blocks.set(String(a.root)+'?format=raw',Buffer.from('bad root'))
  await assert.rejects(verifyPublicCollection(a.manifest,gateway,{request:a.request}),/Root CID digest/)
  const b=await fixture()
  b.manifest.editions[0].image_uri='ipfs://'+b.metaCid
  await assert.rejects(verifyPublicCollection(b.manifest,gateway,{request:b.request}),/Root link mismatch/)
  assert.equal(b.calls.length,1)
})
test('unsafe origins and malformed manifest refuse any request',async()=>{
  const {manifest,request,calls}=await fixture()
  for(const origin of ['http://gateway.example','https://user:pass@gateway.example','https://gateway.example/path'])
    await assert.rejects(verifyPublicCollection(manifest,origin,{request}),/HTTPS gateway/)
  await assert.rejects(verifyPublicCollection({...manifest,rights_declared:false},gateway,{request}),/manifest/)
  assert.equal(calls.length,0)
})

test('forged manifest hashes cannot substitute content behind a linked CID',async()=>{
  const {manifest,request,blocks,imageCid,metaCid}=await fixture()
  const image=Buffer.alloc(manifest.editions[0].image_bytes)
  const meta=Buffer.from(JSON.stringify({name:'Edition 1',image:manifest.editions[0].image_uri,properties:{edition:1,image_sha256:sha(image)}}))
  blocks.set(String(imageCid),image);blocks.set(String(metaCid),meta)
  manifest.editions[0].image_sha256=sha(image);manifest.editions[0].metadata_sha256=sha(meta)
  const result=await verifyPublicCollection(manifest,gateway,{request})
  assert.equal(result.public_read_verified,false)
  assert.match(result.failures[0].error,/CID mismatch/)
})
