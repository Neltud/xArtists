import assert from 'node:assert/strict'
import {test} from 'node:test'
import {filebaseConfigured,checkFilebaseReadiness,filebaseAddFile} from '../src/studioFilebase.mjs'
import {studioMediaConfig} from '../src/creatorMedia.mjs'
const env={STUDIO_IPFS_PROVIDER:'filebase',STUDIO_FREE_PILOT:'1',FILEBASE_IPFS_TOKEN:'synthetic-test-token-not-real',CREATOR_MEDIA_UPLOAD_ENABLED:'1',DATABASE_URL:'fixture',ACCESS_JWT_SECRET:'x'.repeat(32)}
const cid='bafy'+'a'.repeat(52),root='bafy'+'b'.repeat(52)
const filename='artwork-'+'c'.repeat(24)+'.png',buffer=Buffer.from('fixture')
function mock({badPin=false,badBytes=false,badAdd=false}={}){
 const calls=[]
 return {calls,request:async(url,init)=>{
  calls.push(url)
  assert.ok(url.startsWith('https://rpc.filebase.io/api/v0/'))
  assert.equal(init.redirect,'error')
  assert.equal(init.headers.Authorization,'Bearer '+env.FILEBASE_IPFS_TOKEN)
  if(url.includes('/add?'))return new Response(badAdd?'invalid':JSON.stringify({Name:filename,Hash:cid})+'\n'+JSON.stringify({Name:'',Hash:root}))
  if(url.includes('/pin/ls'))return Response.json({Keys:badPin?{}:{[root]:{Type:'recursive'}}})
  if(url.includes('/cat?'))return new Response(badBytes?'wrong':buffer)
  assert.fail('Unexpected RPC')
 }}
}
test('Filebase config is restricted to the explicitly enabled free image pilot',()=>{
 assert.equal(filebaseConfigured(env),true)
 assert.equal(filebaseConfigured({...env,STUDIO_FREE_PILOT:'0'}),false)
 assert.equal(filebaseConfigured({...env,FILEBASE_IPFS_TOKEN:''}),false)
 const config=studioMediaConfig({...env,STUDIO_GLB_UPLOAD_ENABLED:'1'})
 assert.equal(config.provider,'filebase_ipfs');assert.equal(config.modelEnabled,false);assert.equal(config.maxImageMiB,2)
 assert.equal(studioMediaConfig({...env,CREATOR_MEDIA_UPLOAD_ENABLED:'0'}).enabled,false)
})
test('preflight only lists pins',async()=>{
 const x=mock();assert.equal((await checkFilebaseReadiness({env,request:x.request})).ready,true)
 assert.equal(x.calls.length,1);assert.match(x.calls[0],/pin\/ls$/)
})
test('one wrapped image upload requires recursive pin and exact authenticated bytes',async()=>{
 const x=mock()
 assert.equal(await filebaseAddFile({buffer,filename,wrap:true,env,request:x.request}),root)
 assert.equal(x.calls.length,3);assert.match(x.calls[0],/wrap-with-directory=true/)
})
test('ambiguous writes, bad pin and changed bytes fail closed with no second upload',async()=>{
 for(const option of ['badPin','badBytes','badAdd']){
  const x=mock({[option]:true})
  await assert.rejects(filebaseAddFile({buffer,filename,wrap:true,env,request:x.request}))
  assert.equal(x.calls.filter(url=>url.includes('/add?')).length,1)
 }
})
test('oversized, unsupported filename or missing token never sends bytes',async()=>{
 for(const p of [{buffer:Buffer.alloc(2*1024*1024+1)},{filename:'unknown.glb'},{env:{...env,FILEBASE_IPFS_TOKEN:''}}]){
  await assert.rejects(filebaseAddFile({buffer,filename,wrap:true,env,...p,request:()=>assert.fail('unexpected network')}))
 }
})

test('single wrapped directory receipt still requires pin and matching path bytes',async()=>{
 for(const receipt of [{Hash:root},{Name:'',Hash:root},{Name:filename,Hash:root}]){
  const x=mock()
  const request=async(url,init)=>{
   if(url.includes('/add?')){x.calls.push(url);return Response.json(receipt)}
   if(url.includes('/cat?'))assert.equal(new URL(url).searchParams.get('arg'),'/ipfs/'+root+'/'+filename)
   return x.request(url,init)
  }
  assert.equal(await filebaseAddFile({buffer,filename,wrap:true,env,request}),root)
  assert.equal(x.calls.length,3)
 }
})
test('single receipt is not a shortcut around recursive pin or byte verification',async()=>{
 for(const mode of ['badPin','badBytes']){
  const x=mock({[mode]:true})
  await assert.rejects(filebaseAddFile({buffer,filename,wrap:true,env,request:async(url,init)=>url.includes('/add?')?Response.json({Hash:root}):x.request(url,init)}))
 }
})
