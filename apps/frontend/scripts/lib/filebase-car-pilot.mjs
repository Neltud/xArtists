import { CarReader } from '@ipld/car'
import { decode as decodePb } from '@ipld/dag-pb'
import { CID } from 'multiformats/cid'
import { createHash } from 'node:crypto'
import { validateManifest, verifyPublicCollection } from './verify-public-collection.mjs'

export const MAX_CAR_BYTES=72*1024*1024
const MAX_IMAGE_BYTES=64*1024*1024
const RPC='https://rpc.filebase.io/api/v0/'
const check=(condition,message)=>{if(!condition)throw new Error(message)}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')

/** Verify all blocks and the exact manifest before exposing any bytes to a provider. */
export async function inspectPilotCar(bytes,manifest){
  const root=validateManifest(manifest)
  check(bytes instanceof Uint8Array&&bytes.length>0&&bytes.length<=MAX_CAR_BYTES,'CAR exceeds pilot capacity')
  check(manifest.quantity<=100&&manifest.editions.reduce((n,row)=>n+row.image_bytes,0)<=MAX_IMAGE_BYTES,'Pilot: maximum 100 editions / 64 MiB image data')
  const reader=await CarReader.fromBytes(bytes,{verify:true})
  const roots=await reader.getRoots()
  check(roots.length===1&&roots[0].equals(root),'CAR root mismatch')
  const blocks=new Set(),visited=new Set()
  for await(const block of reader.blocks()){
    const id=block.cid.toString()
    check(block.cid.version===1&&block.cid.multihash.code===0x12&&
      sha(block.bytes)===Buffer.from(block.cid.multihash.digest).toString('hex')&&!blocks.has(id),'Invalid or duplicate CAR block')
    blocks.add(id)
  }
  async function get(cid){
    const block=await reader.get(cid)
    check(block,'Missing CAR block')
    visited.add(cid.toString())
    return block.bytes
  }
  async function file(cid,max){
    const chunks=[];let total=0,nodes=0
    async function walk(id,depth){
      check(depth<=8&&++nodes<=1024,'Invalid UnixFS tree')
      const data=await get(id)
      if(id.code===0x55){
        total+=data.length;check(total<=max,'Oversized UnixFS file');chunks.push(data)
      }else{
        check(id.code===0x70,'Unexpected file codec')
        const {Links}=decodePb(data)
        check(Links.length>0&&Links.length<=1024,'Invalid UnixFS links')
        for(const link of Links)await walk(link.Hash,depth+1)
      }
    }
    await walk(cid,0)
    return Buffer.concat(chunks,total)
  }
  const limits=new Map()
  for(const row of manifest.editions){
    limits.set(row.image_uri.slice(7),row.image_bytes)
    limits.set(row.metadata_uri.slice(7),128*1024)
  }
  const result=await verifyPublicCollection(manifest,'https://offline.invalid',{
    concurrency:1,request:async url=>{
      const parsed=new URL(url)
      const id=CID.parse(parsed.pathname.slice('/ipfs/'.length))
      if(id.equals(root)&&parsed.search==='?format=raw')return new Response(await get(root))
      check(limits.has(id.toString()),'Unlisted file')
      return new Response(await file(id,limits.get(id.toString())))
    }
  })
  check(result.public_read_verified,'CAR file content or manifest verification failed')
  check(visited.size===blocks.size,'CAR contains unreferenced blocks')
  return {archive_root:root.toString(),quantity:manifest.quantity,archive_bytes:bytes.length,
    archive_sha256:sha(bytes),blocks:blocks.size,local_verified:true}
}
async function rpcJson(request,path,token,body){
  const response=await request(RPC+path,{method:'POST',headers:{authorization:'Bearer '+token},
    body,redirect:'error',signal:AbortSignal.timeout(120000)})
  if(!response.ok||!response.body){
    await response.body?.cancel();throw new Error('Filebase HTTP '+response.status)
  }
  const reader=response.body.getReader(),chunks=[];let size=0
  try{
    for(;;){
      const {done,value}=await reader.read();if(done)break
      size+=value.length;check(size<=1024*1024,'Filebase response exceeds bound');chunks.push(value)
    }
    return Buffer.concat(chunks,size).toString('utf8')
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
/** Explicit operator-only import. No retries, no unpin, no mint. */
export async function publishPilotCar(bytes,manifest,{token,confirmRoot,recordAttempt,request=fetch}={}){
  const report=await inspectPilotCar(bytes,manifest)
  check(confirmRoot===report.archive_root,'Explicit confirmation of exact root required')
  check(typeof token==='string'&&token.length>=20&&token.length<=4096&&!/[^\x21-\x7e]/.test(token),'Filebase bucket token required')
  check(typeof recordAttempt==='function','Durable attempt receipt required')
  const receipt={...report,provider:'filebase',attempted_at:new Date().toISOString(),
    status:'unknown_pending_reconciliation',public_read_verified:false,persistence_verified:false,mint_verified:false}
  // Must complete durably before any provider mutation. Never replay on ambiguity.
  await recordAttempt(receipt)
  const form=new FormData()
  form.append('file',new Blob([bytes],{type:'application/vnd.ipld.car'}),'collection.car')
  await rpcJson(request,'dag/import?pin-roots=true',token,form)
  const result=JSON.parse(await rpcJson(request,'pin/ls?arg='+encodeURIComponent(report.archive_root),token))
  check(Object.hasOwn(result?.Keys||{},report.archive_root)&&result.Keys[report.archive_root]?.Type==='recursive','Provider pin not verified; reconcile without retry')
  return {...receipt,status:'provider_recursive_pin_reported',provider_pin_reported:true}
}
