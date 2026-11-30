/** Filebase bucket-scoped IPFS RPC. No retries, arbitrary origins or secret logging. */
import crypto from 'node:crypto'
const RPC='https://rpc.filebase.io/api/v0/'
const CID=/^bafy[a-z2-7]{20,}$/
const fail=(code,statusCode=503)=>Object.assign(new Error(code),{statusCode})
export function filebaseConfigured(env=process.env){
 const token=env.FILEBASE_IPFS_TOKEN
 return env.STUDIO_IPFS_PROVIDER==='filebase'&&env.STUDIO_FREE_PILOT==='1'&&
  typeof token==='string'&&token.length>=20&&token.length<=4096&&/^[\x21-\x7e]+$/.test(token)
}
async function rpc(path,env,request,body){
 if(!filebaseConfigured(env))throw fail('filebase_not_configured')
 try{
  const res=await request(RPC+path,{method:'POST',headers:{Authorization:'Bearer '+env.FILEBASE_IPFS_TOKEN},body,redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!res.ok||!res.body){await res.body?.cancel();throw fail('filebase_rpc_unavailable')}
  return res
 }catch{throw fail('filebase_rpc_unavailable')}
}
async function bounded(res,max){
 const chunks=[];let bytes=0
 const reader=res.body.getReader()
 try{for(;;){const {done,value}=await reader.read();if(done)break
  bytes+=value.byteLength;if(bytes>max)throw fail('filebase_response_invalid',502)
  chunks.push(Buffer.from(value))
 }return Buffer.concat(chunks,bytes)}
 finally{void reader.cancel().catch(()=>{});reader.releaseLock()}
}
async function pinList(env,request,cid){
 const response=await rpc('pin/ls'+(cid?'?arg='+encodeURIComponent(cid):''),env,request)
 const data=JSON.parse((await bounded(response,1024*1024)).toString('utf8'))
 if(!data?.Keys||typeof data.Keys!=='object'||Array.isArray(data.Keys))throw fail('filebase_response_invalid',502)
 return data.Keys
}
export async function checkFilebaseReadiness({env=process.env,request=fetch}={}){
 if(!filebaseConfigured(env))return {ready:false,reason:'filebase_not_configured'}
 try{await pinList(env,request);return {ready:true,reason:'authentication_verified'}}catch{return {ready:false,reason:'filebase_readiness_unverified'}}
}
export async function filebaseAddFile({buffer,filename,wrap=false,env=process.env,request=fetch}){
 if(!filebaseConfigured(env))throw fail('filebase_not_configured')
 if(!Buffer.isBuffer(buffer)||buffer.length===0||buffer.length>(wrap?2*1024*1024:16384))throw fail('filebase_file_invalid',413)
 if(typeof filename!=='string'||!(wrap?/^artwork-[a-f0-9]{24}\.(jpg|png|webp)$/:/^metadata-[a-f0-9-]{36}\.json$/).test(filename))throw fail('filebase_filename_invalid',400)
 const form=new FormData();form.append('file',new Blob([buffer]),filename)
 const query=new URLSearchParams({'cid-version':'1','wrap-with-directory':String(wrap)})
 const raw=await bounded(await rpc('add?'+query,env,request,form),16384)
 let rows
 try{rows=raw.toString('utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))}catch{throw fail('filebase_response_invalid',502)}
 const files=rows.filter(x=>x?.Name===filename),roots=rows.filter(x=>x?.Name==='')
 if(files.length!==1||(wrap?roots.length!==1||rows.length!==2:roots.length!==0||rows.length!==1)||!CID.test(files[0].Hash))throw fail('filebase_response_invalid',502)
 const cid=wrap?roots[0].Hash:files[0].Hash
 if(typeof cid!=='string'||!CID.test(cid))throw fail('filebase_response_invalid',502)
 const pins=await pinList(env,request,cid)
 if(!Object.hasOwn(pins,cid)||pins[cid]?.Type!=='recursive')throw fail('filebase_pin_unverified')
 const path='/ipfs/'+cid+(wrap?'/'+filename:'')
 const observed=await bounded(await rpc('cat?'+new URLSearchParams({arg:path}),env,request),buffer.length)
 const digest=x=>crypto.createHash('sha256').update(x).digest('hex')
 if(observed.length!==buffer.length||digest(observed)!==digest(buffer))throw fail('filebase_readback_mismatch')
 return cid
}
