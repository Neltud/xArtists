import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createRequire} from 'node:module'
import {generateKeyPairSync,sign} from 'node:crypto'
import {createStudioHandler} from './handler.mjs'
import {createChallengeStore} from './store.mjs'
import {inspectStudioDatabase} from '../../../services/access-api/src/studioPreflight.mjs'
const require=createRequire(new URL('../../../services/access-api/package.json',import.meta.url))
const {Address,Message,MessageComputer}=require('@multiversx/sdk-core')
const keys=generateKeyPairSync('ed25519'),computer=new MessageComputer()
const address=new Address(keys.publicKey.export({type:'spki',format:'der'}).subarray(-32)).toBech32()
const signature=message=>sign(null,computer.computeBytesForSigning(new Message({data:Buffer.from(message)})),keys.privateKey).toString('hex')
const env={NEON_BRANCH_ID:'br-sparkling-breeze-bh8gp2jl',XARTISTS_STUDIO_PROJECT_CONFIRMED:'shy-tooth-63227941',STUDIO_FREE_PILOT:'1',STUDIO_IPFS_PROVIDER:'pinata',CREATOR_MEDIA_UPLOAD_ENABLED:'1',XARTISTS_STUDIO_UPLOAD_APPROVED:'1',DATABASE_URL:'fixture',PINATA_JWT:'test-only-not-real-'.repeat(4),ACCESS_JWT_SECRET:'test-only-not-real-'.repeat(4)}
const call=(h,path,method='GET',body,headers={})=>h.fetch(new Request('https://studio.example'+path,{method,headers:{origin:'https://xartists.art',...(body?{'content-type':'application/json'}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}))
const prefix='/v1/studio/media/'
test('default and wrong target fail closed, no account, checkout or trading route',async()=>{
 for(const bad of [{},{...env,NEON_BRANCH_ID:'other'},{...env,XARTISTS_STUDIO_UPLOAD_APPROVED:'0'}]){
  const h=createStudioHandler({env:bad,store:{ready:async()=>true},preflight:async()=>({ok:true})})
  assert.equal((await (await call(h,prefix+'config')).json()).enabled,false)
  assert.equal((await call(h,prefix+'challenge','POST',{address})).status,503)
  assert.equal((await call(h,'/v1/checkout','POST',{})).status,404)
  assert.equal((await call(h,'/health','GET',undefined,{origin:'https://evil.example'})).status,403)
 }
})
test('real MultiversX signature is bound to one challenge; upload checks rights and size before any read or pin',async()=>{
 const rows=new Map();let calls=0
 const store={ready:async()=>true,issue:async v=>{rows.set(v.nonce,v)},consume:async v=>{
  const row=rows.get(v.nonce)
  if(!row||row.address!==v.address||row.message!==v.message)return false
  rows.delete(v.nonce);return true
 }}
 const h=createStudioHandler({env,store,preflight:async()=>({ok:true}),readMedia:async()=>{calls++;return {}},upload:async()=>{calls++;return {}}})
 const ch=await (await call(h,prefix+'challenge','POST',{address})).json()
 const proof={address,nonce:ch.nonce,message:ch.message,signature:signature(ch.message)}
 assert.equal((await call(h,prefix+'session','POST',{...proof,signature:'0'.repeat(128)})).status,401)
 const session=await (await call(h,prefix+'session','POST',proof)).json()
 assert.ok(session.token)
 assert.equal((await call(h,prefix+'session','POST',proof)).status,401)
 const raw=(headers)=>h.fetch(new Request('https://studio.example'+prefix+'upload',{method:'POST',headers:{authorization:'Bearer '+session.token,'content-type':'image/png','content-length':'3',...headers},body:Buffer.from('abc')}))
 assert.equal((await raw({})).status,403)
 assert.equal((await raw({'x-studio-rights':'accepted','content-length':'2097153'})).status,413)
 assert.equal((await raw({'x-studio-rights':'accepted','content-type':'video/mp4'})).status,415)
 assert.equal(calls,0)
})
test('Postgres schema and one-use challenge are real and race-safe',{skip:!process.env.TEST_STUDIO_DATABASE_URL},async()=>{
 const pg=require('pg'),pool=new pg.Pool({connectionString:process.env.TEST_STUDIO_DATABASE_URL})
 try{
  const verified=await inspectStudioDatabase({env:{DATABASE_URL:process.env.TEST_STUDIO_DATABASE_URL,PGSSL:'0',CREATOR_MEDIA_UPLOAD_ENABLED:'1'}})
  assert.equal(verified.ready,true,JSON.stringify(verified))
  const store=createChallengeStore(pool)
  const nonce='a'.repeat(32),message='fixture'
  await store.issue({nonce,address,message,expiresAt:new Date(Date.now()+300000)})
  assert.equal(await store.consume({nonce,address,message:'wrong'}),false)
  const both=await Promise.all([store.consume({nonce,address,message}),store.consume({nonce,address,message})])
  assert.equal(both.filter(Boolean).length,1)
 }finally{await pool.end()}
})

test('health reports only the packaged source identity, not credentials',async()=>{
 const sourceSha='a'.repeat(40),h=createStudioHandler({env:{},sourceSha})
 const r=await call(h,'/health')
 assert.equal(r.status,200)
 const data=await r.json()
 assert.equal(data.source_sha,sourceSha)
 assert.equal(data.studio_upload_enabled,false)
 assert.equal(data.commerce_enabled,false)
 assert.equal(data.mint_requires_artist_signature,true)
})


// Factory journal remains internal; these tests use the disposable CI database only.
const {createFactoryJournalStore}=await import('./factory-journal.mjs')
const {readFileSync}=await import('node:fs')
const hx=s=>Buffer.from(s).toString('hex')
function factoryFixture(wallet=address,root='bafyrei'+'a'.repeat(52)){
 const collection='ART-abcdef',imageUri='ipfs://bafy'+'a'.repeat(55),metadataUri='ipfs://bafy'+'b'.repeat(55)
 return {schema:'xartists-factory-mint-plan/v1',wallet,collection,root,royaltiesPct:5,publicationVerified:false,signingEnabled:false,
  drafts:[1,2].map(edition=>({edition,imageUri,metadataUri,transaction:{receiver:wallet,value:'0',chainID:'1',gasLimit:20000000,
   data:['ESDTNFTCreate',hx(collection),'01',hx('Edition '+edition),'01f4','',hx('metadata:'+metadataUri.slice(7)+';tags:xartists,studio;factory:'+root+':'+edition),hx(imageUri),hx(metadataUri)].join('@')}}))}
}
test('factory rejects foreign actors, altered payloads and missing revisions before SQL',async()=>{
 const store=createFactoryJournalStore({connect:()=>assert.fail('unexpected SQL')})
 const plan=factoryFixture()
 await assert.rejects(store.prepare(address,{...plan,wallet:'erd1'+'q'.repeat(58)}),/factory_invalid_plan/)
 await assert.rejects(store.prepare(address,{...plan,signingEnabled:true}),/factory_invalid_plan/)
 const modified=structuredClone(plan);modified.drafts[0].transaction.value='1'
 await assert.rejects(store.prepare(address,modified),/factory_invalid_payload/)
 await assert.rejects(store.reserve(address,'id',undefined),/factory_revision_required/)
 await assert.rejects(store.attach(address,'id',undefined,'a'.repeat(64)),/factory_revision_required/)
 await assert.rejects(store.reconcile(address,'id',undefined),/factory_revision_required/)
})
test('factory PostgreSQL journal persists, isolates wallet, serializes attempts and reconciles exact chain evidence',{skip:!process.env.TEST_STUDIO_DATABASE_URL},async()=>{
 const pg=require('pg'),pool=new pg.Pool({connectionString:process.env.TEST_STUDIO_DATABASE_URL})
 try{
  await pool.query(readFileSync(new URL('./factory-journal-schema.sql',import.meta.url),'utf8'))
  const plan=factoryFixture(),hash='a'.repeat(64)
  let responseStatus='pending',badData=false
  const store=createFactoryJournalStore(pool,{request:async(url,options)=>{
   assert.equal(url,'https://api.multiversx.com/transactions/'+hash)
   assert.equal(options.method,'GET')
   return new Response(JSON.stringify({txHash:hash,sender:address,receiver:address,value:'0',
    data:Buffer.from(badData?'different':plan.drafts[0].transaction.data).toString('base64'),
    status:responseStatus,timestamp:Math.floor(Date.now()/1000)}))
  }})
  const both=await Promise.all([store.prepare(address,plan),store.prepare(address,plan)])
  const first=both[0];assert.equal(first.id,both[1].id);assert.equal(first.revision,0)
  const foreign=new Address(generateKeyPairSync('ed25519').publicKey.export({type:'spki',format:'der'}).subarray(-32)).toBech32()
  await assert.rejects(store.get(foreign,first.id),/factory_lot_not_found/)
  const competing=await Promise.allSettled([store.reserve(address,first.id,0),store.reserve(address,first.id,0)])
  assert.equal(competing.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(competing.filter(x=>x.status==='rejected').length,1)
  const reopened=await createFactoryJournalStore(pool).get(address,first.id)
  assert.equal(reopened.revision,1);assert.equal(reopened.pending.hash,null)
  await assert.rejects(store.reserve(address,first.id,1),/factory_reconciliation_required/)
  await assert.rejects(store.reconcile(address,first.id,1),/factory_hash_required/)
  const attached=await store.attach(address,first.id,1,hash);assert.equal(attached.revision,2)
  assert.equal((await store.reconcile(address,first.id,2)).nextEdition,1)
  responseStatus='success';badData=true
  assert.equal((await store.reconcile(address,first.id,2)).nextEdition,1)
  badData=false
  const confirmed=await store.reconcile(address,first.id,2)
  assert.equal(confirmed.nextEdition,2);assert.equal(confirmed.transactionConfirmed,1);assert.equal(confirmed.signingEnabled,false)
  const next=await store.reserve(address,first.id,3)
  await assert.rejects(store.attach(address,first.id,next.revision,hash),/factory_hash_already_used/)
  assert.equal((await store.get(address,first.id)).pending.hash,null)
 }finally{await pool.end()}
})
