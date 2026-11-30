/**
 * xArtists Studio: real image/video/audio -> IPFS pin, then user-signed MultiversX NFT.
 * No wallet keys, NFT signing, or transfers are ever handled by this service.
 * Disabled without explicit config. Requires persistent PG quota and an approved storage provider.
 */
import crypto from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import { signJwt, verifyJwt } from './verifyAccess.mjs'
import { erdToPubkey } from './siwx.mjs'
import { kuboConfigured,kuboAddFile } from './studioKubo.mjs'
import {filebaseConfigured,filebaseAddFile} from './studioFilebase.mjs'

const FORMATS = Object.freeze({
  'image/jpeg': { ext:'jpg', limit: 16 * 1024 * 1024 },
  'image/png': { ext:'png', limit: 16 * 1024 * 1024 },
  'image/webp': { ext:'webp', limit: 16 * 1024 * 1024 },
  'video/mp4': { ext:'mp4', limit: 48 * 1024 * 1024 },
  'audio/mpeg': { ext:'mp3', limit: 24 * 1024 * 1024 },
  'audio/wav': { ext:'wav', limit: 48 * 1024 * 1024 },
  'audio/flac': { ext:'flac', limit: 48 * 1024 * 1024 },
  'model/gltf-binary': { ext:'glb', limit: 32 * 1024 * 1024 },
})
const MAX_UPLOADS_DAY=8
const SHA64=/^[a-f0-9]{64}$/i
const CID=/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{20,})$/
const fail=(reason,statusCode=400)=>Object.assign(new Error(reason),{statusCode})
const digest=raw=>crypto.createHash('sha256').update(raw).digest('hex')
let pool
export function studioMediaConfig(env=process.env){
  const mode=String(env.STUDIO_IPFS_PROVIDER||'pinata')
  const providerReady=mode==='kubo'?kuboConfigured(env)
    :mode==='filebase'?filebaseConfigured(env):mode==='pinata'&&String(env.PINATA_JWT||'').length>=40
  const enabled=env.CREATOR_MEDIA_UPLOAD_ENABLED==='1'&&providerReady
    && Boolean(String(env.DATABASE_URL||'').trim())
    && String(env.ACCESS_JWT_SECRET||env.JWT_SECRET||'').length>=16
  return {enabled,modelEnabled:enabled && mode!=='filebase' && env.STUDIO_GLB_UPLOAD_ENABLED==='1',
    provider:enabled?(mode==='kubo'?'kubo_ipfs':mode==='filebase'?'filebase_ipfs':'pinata_ipfs'):'disabled',maxImageMiB:mode==='filebase'?2:16,maxVideoMiB:mode==='filebase'?0:48,maxAudioMiB:mode==='filebase'?0:48,maxModelMiB:mode==='filebase'?0:32,
    maxUploadsPerWalletDaily:MAX_UPLOADS_DAY,signer:'artist_wallet'}
}
export function mediaJwt(address,secret){
  erdToPubkey(address)
  if(String(secret||'').length<16)throw fail('media_auth_unconfigured',503)
  const iat=Math.floor(Date.now()/1000)
  return {token:signJwt({sub:address,purpose:'studio_media',iss:'xartists-access-api',
    iat,exp:iat+900},secret),expiresIn:900}
}
export function mediaActor(headers,secret){
  const token=String(headers.authorization||'').startsWith('Bearer ')
    ? String(headers.authorization).slice(7).trim():''
  const claims=verifyJwt(token,secret)
  if(claims?.purpose!=='studio_media')return null
  try{erdToPubkey(claims.sub);return claims.sub}catch{return null}
}
/** Fail closed: only a self-contained glTF 2.0 binary model is accepted.
 * No HTTP(S), ipfs://, file://, or relative external resources may be referenced.
 * The result is still artist-supplied, NOT evidence of a true scan or safe geometry.
 */
export function validateStudioGlb(buffer){
  if (!Buffer.isBuffer(buffer)||buffer.length<20||buffer.toString('ascii',0,4)!=='glTF'||
      buffer.readUInt32LE(4)!==2||buffer.readUInt32LE(8)!==buffer.length)
    throw fail('glb_header_invalid')
  let offset=12,chunkIndex=0,json=null,binCount=0
  while(offset<buffer.length){
    if(offset+8>buffer.length)throw fail('glb_chunk_invalid')
    const size=buffer.readUInt32LE(offset),type=buffer.readUInt32LE(offset+4)
    if(size%4!==0||size===0||offset+8+size>buffer.length)
      throw fail('glb_chunk_invalid')
    if(chunkIndex===0){
      if(type!==0x4e4f534a||size>4*1024*1024)throw fail('glb_json_chunk_invalid')
      try{json=JSON.parse(buffer.toString('utf8',offset+8,offset+8+size).trimEnd())}
      catch{throw fail('glb_json_chunk_invalid')}
    }else{
      if(type!==0x004e4942||binCount!==0)throw fail('glb_chunk_invalid')
      binCount++
    }
    offset+=size+8
    chunkIndex++
  }
  if(offset!==buffer.length||!json||json.asset?.version!=='2.0'||
      !Array.isArray(json.scenes)||!Array.isArray(json.nodes)||
      !Array.isArray(json.meshes)||json.meshes.length===0)
    throw fail('glb_structure_invalid')
  if(!binCount||!Array.isArray(json.buffers)||json.buffers.length!==1||
      !Number.isSafeInteger(json.buffers[0]?.byteLength)||json.buffers[0].byteLength<=0)
    throw fail('glb_structure_invalid')
  // First BIN chunk must contain the referenced bytes with at most 3 bytes of 4-byte padding.
  // Do not accept malicious descriptors that claim unattached data.
  const binBytes=buffer.length-(12+8+buffer.readUInt32LE(12))-8
  if(json.buffers[0].byteLength>binBytes||binBytes-json.buffers[0].byteLength>3)
    throw fail('glb_buffer_length_invalid')
  const allowedExtensions=new Set(['KHR_materials_unlit','KHR_texture_transform'])
  if(!Array.isArray(json.extensionsUsed||[])||
      (json.extensionsUsed||[]).some(ext=>!allowedExtensions.has(ext)))
    throw fail('glb_extension_unsupported')
  // Ensure there is no way for the model to fetch other assets when displayed.
  for(const collection of [json.buffers,json.images||[],json.shaders||[]]){
    if(!Array.isArray(collection)||collection.some(item=>!item||typeof item!=='object'||'uri' in item))
      throw fail('glb_external_resource_forbidden')
  }
  return {meshCount:json.meshes.length}
}
export function validateCreatorMedia(buffer,type){
  const mime=String(type||'').split(';')[0].toLowerCase().trim()
  const cfg=FORMATS[mime]
  if(!cfg)throw fail('unsupported_media_type')
  if(!Buffer.isBuffer(buffer)||buffer.length===0||buffer.length>cfg.limit)
    throw fail('media_size_invalid',413)
  let magic=false
  if(mime==='image/jpeg')magic=buffer.length>=3 && buffer[0]===0xff && buffer[1]===0xd8 && buffer[2]===0xff
  if(mime==='image/png')magic=buffer.length>=8 && buffer.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))
  if(mime==='image/webp')magic=buffer.length>=12 && buffer.toString('ascii',0,4)==='RIFF' && buffer.toString('ascii',8,12)==='WEBP'
  if(mime==='video/mp4')magic=buffer.length>=16 && buffer.toString('ascii',4,8)==='ftyp'
  if(mime==='audio/mpeg')magic=(buffer.length>=10 && buffer.toString('ascii',0,3)==='ID3') ||
    (buffer.length>=4 && buffer[0]===0xff && (buffer[1]&0xe0)===0xe0 &&
      (buffer[1]&0x18)!==0x08 && (buffer[1]&0x06)!==0 && (buffer[2]&0xf0)!==0xf0 && (buffer[2]&0x0c)!==0x0c)
  if(mime==='audio/wav')magic=buffer.length>=44 && buffer.toString('ascii',0,4)==='RIFF' && buffer.toString('ascii',8,12)==='WAVE'
  if(mime==='audio/flac')magic=buffer.length>=42 && buffer.toString('ascii',0,4)==='fLaC'
  if(mime==='model/gltf-binary'){validateStudioGlb(buffer);magic=true}
  if(!magic)throw fail('media_content_signature_invalid')
  return {mime,ext:cfg.ext,bytes:buffer.length,sha256:digest(buffer)}
}
export async function readCreatorMedia(req){
  const mime=String(req.headers['content-type']||'').split(';')[0].toLowerCase().trim()
  const spec=FORMATS[mime]
  if(!spec)throw fail('unsupported_media_type')
  if(mime==='model/gltf-binary'&&!studioMediaConfig().modelEnabled)
    throw fail('studio_glb_upload_disabled',503)
  const declared=Number(req.headers['content-length'])
  if(!Number.isFinite(declared)||declared<=0||declared>spec.limit)throw fail('media_size_invalid',413)
  const chunks=[];let sum=0
  for await(const chunk of req){
    sum+=chunk.length
    if(sum>spec.limit)throw fail('media_size_invalid',413)
    chunks.push(chunk)
  }
  if(sum!==declared)throw fail('media_length_mismatch',400)
  const buffer=Buffer.concat(chunks)
  return {buffer,...validateCreatorMedia(buffer,mime)}
}
async function db(){
  if(!process.env.DATABASE_URL)throw fail('studio_db_required',503)
  if(!pool){
    const {default:pg}=await import('pg')
    pool=new pg.Pool({connectionString:process.env.DATABASE_URL,
      ssl:process.env.PGSSL==='0'?false:{rejectUnauthorized:true},max:3,connectionTimeoutMillis:4000,idleTimeoutMillis:10000,statement_timeout:5000})
    // Idle managed Postgres connections may be evicted; do not crash the isolate.
    pool.on('error',()=>{})
  }
  return pool
}
async function tx(f){
  const p=await db(),client=await p.connect()
  try{
    await client.query('BEGIN')
    // Schema changes are operator-reviewed migrations (004 + 005), never
    // silent DDL from an artist's upload request. A missing table fails closed.
    const result=await f(client)
    await client.query('COMMIT')
    return result
  }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e}finally{client.release()}
}
async function reserve(wallet,media,dbTx=tx){
  return dbTx(async c=>{
    // Dedicated free Studio pilot: reserve capacity BEFORE calling any pin provider.
    // Count failed/uncertain rows too: they may already have consumed provider space.
    // Never reset this budget automatically or by creating more wallets.
    if(process.env.STUDIO_FREE_PILOT==='1'){
      await c.query("SELECT pg_advisory_xact_lock(hashtext('xartists-studio-free-capacity-v1'))")
      const capacity=await c.query("SELECT count(*)::int AS n,coalesce(sum(bytes),0)::bigint AS bytes FROM public.xartists_studio_media")
      const used=capacity.rows[0]
      if(Number(used.n)>=100||Number(used.bytes)+media.bytes>200*1024*1024)
        throw fail('studio_free_capacity_reached',429)
    }
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[wallet])
    if(process.env.STUDIO_FREE_PILOT==='1'){
      const unresolved=await c.query("SELECT id FROM public.xartists_studio_media WHERE wallet=$1 AND sha256=$2 AND status IN ('reserved','metadata_pinning') LIMIT 1",[wallet,media.sha256])
      if(unresolved.rows.length)throw fail('media_pin_result_unknown_reconcile',409)
    }
    const count=await c.query("SELECT count(*)::int AS n FROM xartists_studio_media WHERE wallet=$1 AND created_at > NOW() - INTERVAL '24 hours'",[wallet])
    if(Number(count.rows[0].n)>=MAX_UPLOADS_DAY)throw fail('daily_upload_quota_exhausted',429)
    const id=crypto.randomUUID()
    if(process.env.STUDIO_FREE_PILOT==='1')await c.query("INSERT INTO xartists_studio_media(id,wallet,mime,bytes,sha256,status) VALUES($1,$2,$3,$4,$5,'reserved')",[id,wallet,media.mime,media.bytes,media.sha256])
    else await c.query("INSERT INTO xartists_studio_media(id,wallet,mime,bytes,status) VALUES($1,$2,$3,$4,'reserved')",[id,wallet,media.mime,media.bytes])
    return id
  })
}
export function safePinataCid(value){
  if(typeof value!=='string'||!CID.test(value))throw fail('pinata_cid_invalid',502)
  return value
}
/** Pilot-only readback. A fixed public gateway is not a durability guarantee.
 * No provider credentials are sent; redirects and oversized responses fail closed.
 */
export async function readStudioIpfs(cid,filename,maxBytes,request=fetch){
  safePinataCid(cid)
  if(filename!==null&&!/^artwork-[a-f0-9]{24}\.(jpg|png|webp)$/.test(filename))throw fail('media_readback_unverified',503)
  const gateway=process.env.STUDIO_IPFS_PROVIDER==='filebase'?'https://ipfs.filebase.io/ipfs/':'https://ipfs.io/ipfs/'
  const url=gateway+cid+(filename?'/'+filename:'')
  const response=await request(url,{method:'GET',redirect:'error',headers:{Accept:'*/*'},signal:AbortSignal.timeout(20000)})
  if(!response.ok||!response.body)throw fail('media_readback_unverified',503)
  const chunks=[];let total=0
  for await(const chunk of response.body){
    total+=chunk.byteLength
    if(total>maxBytes)throw fail('media_readback_unverified',503)
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}
export async function verifyStudioMediaReadback(cid,filename,check,request=fetch){
  const raw=await readStudioIpfs(cid,filename,check.bytes,request)
  if(raw.length!==check.bytes||digest(raw)!==check.sha256)throw fail('media_readback_unverified',503)
}
export async function verifyStudioMetadataReadback(cid,content,request=fetch){
  const raw=await readStudioIpfs(cid,null,16384,request)
  if(!isDeepStrictEqual(JSON.parse(raw.toString('utf8')),content))throw fail('media_readback_unverified',503)
}
export async function uploadStudioMedia(media,wallet,request=fetch,dbTx=tx){
  erdToPubkey(wallet)
  const check=validateCreatorMedia(media.buffer,media.mime)
  if(!studioMediaConfig().enabled)throw fail('studio_media_upload_disabled',503)
  if(check.mime==='model/gltf-binary'&&!studioMediaConfig().modelEnabled)
    throw fail('studio_glb_upload_disabled',503)
  const pilot=process.env.STUDIO_FREE_PILOT==='1'
  if(pilot&&(!['image/jpeg','image/png','image/webp'].includes(check.mime)||check.bytes>2*1024*1024))throw fail('media_size_invalid',413)
  const uploadId=await reserve(wallet,check,dbTx)
  try{
  const filename='artwork-'+check.sha256.slice(0,24)+'.'+check.ext
  let cid
  if(studioMediaConfig().provider==='kubo_ipfs'){
    cid=await kuboAddFile({buffer:media.buffer,filename,wrap:true,request})
  }else if(studioMediaConfig().provider==='filebase_ipfs'){
    cid=await filebaseAddFile({buffer:media.buffer,filename,wrap:true,request})
  }else{
    const fd=new FormData()
    fd.append('file',new Blob([media.buffer],{type:check.mime}),filename)
    fd.append('pinataOptions',JSON.stringify({cidVersion:1,wrapWithDirectory:true}))
    fd.append('pinataMetadata',JSON.stringify({name:filename}))
    let res
    try{
      res=await request('https://api.pinata.cloud/pinning/pinFileToIPFS',{
        method:'POST',headers:{Authorization:'Bearer '+process.env.PINATA_JWT},
        body:fd,signal:AbortSignal.timeout(120000)})
    }catch{throw fail('pinata_service_unavailable',503)}
    if(!res.ok)throw fail('pinata_upload_failed',502)
    const result=await res.json().catch(()=>({}))
    cid=safePinataCid(result.IpfsHash)
  }
  // wrapWithDirectory preserves an extension for the MultiversX media indexer.
  const uri='ipfs://'+cid+'/'+filename
  if(pilot){
    // Retain the provider receipt for reconciliation even if readback fails.
    const receipt=await dbTx(c=>c.query("UPDATE xartists_studio_media SET uri=$2 WHERE id=$1 AND wallet=$3 AND status='reserved'",[uploadId,uri,wallet]))
    if(receipt.rowCount!==1)throw fail('media_commit_conflict',409)
    await verifyStudioMediaReadback(cid,filename,check,request)
  }
  const saved=await dbTx(c=>c.query("UPDATE xartists_studio_media SET status='pinned',sha256=$2,uri=$3 WHERE id=$1 AND wallet=$4 AND status='reserved'",
    [uploadId,check.sha256,uri,wallet]))
  if(saved.rowCount!==1)throw fail('media_commit_conflict',409)
  return {uploadId,uri,cid,mime:check.mime,bytes:check.bytes,sha256:check.sha256}
  }catch(error){
    if(pilot)throw fail('media_pin_result_unknown_reconcile',503)
    throw error
  }
}
export function createStudioMetadata(row,body,wallet,previewRow=null){
  if(row.wallet!==wallet||row.status!=='pinned'||!row.uri||!SHA64.test(row.sha256))
    throw fail('media_record_not_owned_or_pinned',403)
  const title=String(body?.title||'').trim().slice(0,50)
  const description=String(body?.description||'').trim().slice(0,800)
  if(title.length<2||title.length>50)throw fail('metadata_title_invalid')
  if(body.rightsAccepted!==true)throw fail('media_rights_confirmation_required',403)
  // Marketplaces need a verified static poster: an orphan GLB with no image is
  // not a publication-ready NFT. It must be another pinned record of THIS wallet.
  if(row.mime==='model/gltf-binary' && (!previewRow||previewRow.wallet!==wallet||
      previewRow.status!=='pinned'||!/^image\/(jpeg|png|webp)$/.test(previewRow.mime)||
      !previewRow.uri||!SHA64.test(previewRow.sha256)))
    throw fail('glb_preview_required_or_not_owned',403)
  const meta={
    name:title,
    description:description||'Original artwork published by the artist using xArtists Creator Studio.',
    ...(row.mime.startsWith('audio/')
      ? {animation_url:row.uri,properties:{category:'audio',mime:row.mime}}
      : row.mime==='video/mp4'
      ? {animation_url:row.uri,properties:{category:'video',mime:row.mime}}
      : row.mime==='model/gltf-binary'
      ? {image:previewRow.uri,animation_url:row.uri,properties:{category:'model',mime:row.mime,
          image_sha256:previewRow.sha256,
          note:'3D asset; scan fidelity and physical rights require independent review'}}
      : {image:row.uri,properties:{category:'image',mime:row.mime}}),
    attributes:[{trait_type:'Creator wallet',value:wallet},
      {trait_type:'SHA-256',value:row.sha256},
      {trait_type:'Creation tool',value:'xArtists Studio'}],
  }
  return meta
}
/** Deterministic proof binding metadata inputs to the immutable pinned JSON. */
export function studioMetadataFingerprint(row,body,wallet,previewRow=null){
  return digest(Buffer.from(JSON.stringify(createStudioMetadata(row,body,wallet,previewRow))))
}
export async function pinStudioMetadata(wallet,body,request=fetch,dbTx=tx){
  erdToPubkey(wallet)
  if(!studioMediaConfig().enabled)throw fail('studio_media_upload_disabled',503)
  const id=String(body?.uploadId||'')
  if(!/^[a-f0-9-]{36}$/.test(id))throw fail('invalid_media_record')
  const row=await dbTx(async c=>{
    const r=await c.query('SELECT * FROM xartists_studio_media WHERE id=$1 AND wallet=$2',[id,wallet])
    return r.rows[0]||null
  })
  if(!row)throw fail('media_record_not_found',404)
  if(row.status==='metadata_pinning')throw fail('metadata_pinning_in_progress',409)
  let previewRow=null
  if(row.mime==='model/gltf-binary'){
    const previewId=String(body?.previewUploadId||'')
    if(!/^[a-f0-9-]{36}$/.test(previewId)||previewId===id)
      throw fail('glb_preview_required_or_not_owned',403)
    previewRow=await dbTx(async c=>{
      const r=await c.query('SELECT * FROM xartists_studio_media WHERE id=$1 AND wallet=$2',[previewId,wallet])
      return r.rows[0]||null
    })
  }
  const content=createStudioMetadata(row,body,wallet,previewRow)
  const requestedDigest=digest(Buffer.from(JSON.stringify(content)))
  if(row.metadata_uri){
    // An earlier publication is immutable: never report a different title as uploaded.
    // Legacy rows without a fingerprint must be reviewed before a reuse is asserted.
    if(row.metadata_sha256!==requestedDigest)throw fail('metadata_immutable_request_mismatch',409)
    return {mediaUri:row.uri,metadataUri:row.metadata_uri,
      attributes:'metadata:'+row.metadata_uri.replace('ipfs://','')+';tags:xartists,studio'}
  }
  // Claim the metadata job before the external call. A concurrent request cannot
  // publish a conflicting second JSON or overwrite the first winning CID.
  const claimed=await dbTx(async c=>{
    const r=await c.query(
      "UPDATE xartists_studio_media SET status='metadata_pinning' WHERE id=$1 AND wallet=$2 AND status='pinned' AND metadata_uri IS NULL RETURNING id",
      [id,wallet])
    return r.rowCount===1
  })
  if(!claimed)throw fail('metadata_pinning_in_progress_or_complete',409)
  // Fail closed on an ambiguous Pinata outcome: a timeout, malformed 2xx
  // reply or failed DB commit might have already pinned immutable JSON. Retrying
  // could create another published CID with inconsistent artist metadata.
  let definitivelyRejected=false
  try{
    let cid
    if(studioMediaConfig().provider==='kubo_ipfs'){
      cid=await kuboAddFile({buffer:Buffer.from(JSON.stringify(content)),
        filename:'metadata-'+id+'.json',wrap:false,request})
    }else if(studioMediaConfig().provider==='filebase_ipfs'){
      cid=await filebaseAddFile({buffer:Buffer.from(JSON.stringify(content)),filename:'metadata-'+id+'.json',wrap:false,request})
    }else{
      let res
      try{
        res=await request('https://api.pinata.cloud/pinning/pinJSONToIPFS',{
          method:'POST',headers:{Authorization:'Bearer '+process.env.PINATA_JWT,
            'Content-Type':'application/json'},
          body:JSON.stringify({pinataContent:content,
            pinataMetadata:{name:'xartists-metadata-'+id+'.json'},
            pinataOptions:{cidVersion:1}}),
          signal:AbortSignal.timeout(30000)})
      }catch{throw fail('metadata_pin_result_unknown_reconcile',503)}
      if(!res.ok){
        // A definite rejection is the only condition eligible for an operator retry.
        definitivelyRejected=process.env.STUDIO_FREE_PILOT!=='1'||[400,401,403,413,415,422].includes(res.status)
        throw fail('pinata_metadata_failed',502)
      }
      const response=await res.json().catch(()=>({}))
      cid=safePinataCid(response.IpfsHash)
    }
    if(process.env.STUDIO_FREE_PILOT==='1')await verifyStudioMetadataReadback(cid,content,request)
    const metadataUri='ipfs://'+cid
    const saved=await dbTx(c=>c.query(
      "UPDATE xartists_studio_media SET metadata_uri=$2,metadata_sha256=$3,status='pinned' WHERE id=$1 AND wallet=$4 AND status='metadata_pinning' AND metadata_uri IS NULL",
      [id,metadataUri,requestedDigest,wallet]))
    if(saved.rowCount!==1)throw fail('metadata_commit_conflict',409)
    return {mediaUri:row.uri,metadataUri,
      attributes:'metadata:'+cid+';tags:xartists,studio'}
  }catch(e){
    if(!definitivelyRejected){
      // Hold metadata_pinning for operator reconciliation. In particular,
      // never re-arm a second pin on an unknown provider or DB outcome.
      throw fail('metadata_pin_result_unknown_reconcile',503)
    }
    await dbTx(c=>c.query(
      "UPDATE xartists_studio_media SET status='pinned' WHERE id=$1 AND wallet=$2 AND status='metadata_pinning' AND metadata_uri IS NULL",
      [id,wallet])).catch(()=>{})
    throw e
  }
}
