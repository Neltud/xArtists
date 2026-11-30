import test from 'node:test'
import assert from 'node:assert/strict'
import {CID} from 'multiformats/cid'
import {sha256} from 'multiformats/hashes/sha2'
import {loadSource} from './load-source.mjs'
const mint=loadSource('src/lib/factoryMintPlan.ts')
const {submitFactoryEdition}=loadSource('src/lib/factoryWalletExecution.ts')
const {factoryEditionAttributes}=await import('../src/lib/collectionArchive.mjs')
const wallet='erd1mmh2j5y8esv2tmmyeau3hr4xa2u2te3zc3j9wumn3v5vm8uvsczqnucj5l',collection='ATELIER-abcdef'
const cid=async(codec,value)=>CID.createV1(codec,await sha256.digest(Buffer.from(value))).toString()
async function setup(){
 const media=await cid(0x70,'image'),metadata=await cid(0x70,'metadata'),root=await cid(0x71,'root')
 const manifest={schema:'xartists-collection-archive/v1',rights_declared:true,quantity:1,archive_root:root,editions:[{edition:1,name:'Edition 1',image_uri:'ipfs://'+media,metadata_uri:'ipfs://'+metadata,image_sha256:'a'.repeat(64),metadata_sha256:'b'.repeat(64)}]}
 const plan=mint.prepareFactoryMintPlan(manifest,wallet,collection,5)
 const snapshot={revision:0,journal:mint.newFactoryMintJournal(plan)}
 const calls=[]
 const proof={title:'Edition 1',mediaUri:'ipfs://'+media,metadataUri:'ipfs://'+metadata,attributes:factoryEditionAttributes(root,1,CID.parse(metadata))}
 const deps={current:()=>true,verifyEdition:async()=>proof,role:async()=>({owner:wallet,collection,hasCreateRole:true}),
 reserve:async(p,r,e)=>{calls.push('reserve');assert.equal(r,0);return {revision:1,journal:mint.reserveFactoryEdition(p,snapshot.journal,e,1000)}},
 onReserved:()=>calls.push('persisted'),submit:async(tx)=>{calls.push('submit');assert.deepEqual(tx,plan.drafts[0].transaction);return {sessionId:'a'.repeat(64),error:null}}}
 return {plan,snapshot,manifest,deps,calls,proof}
}
test('wallet request follows verified proof and committed reservation',async()=>{
 const x=await setup()
 const r=await submitFactoryEdition(x.plan,x.snapshot,x.manifest,true,x.deps)
 assert.deepEqual(x.calls,['reserve','persisted','submit'])
 assert.equal(r.snapshot.journal.entries[0].attempts[0].status,'pending')
 assert.equal(r.candidate,'a'.repeat(64))
})
test('no consent, wrong session, role or media mismatch, and storage failure never open wallet',async()=>{
 for(const mode of ['consent','session','role','media','storage']){
  const x=await setup()
  if(mode==='session')x.deps.current=()=>false
  if(mode==='role')x.deps.role=async()=>({owner:wallet,collection,hasCreateRole:false})
  if(mode==='media')x.deps.verifyEdition=async()=>({...x.proof,title:'Other'})
  if(mode==='storage')x.deps.reserve=async()=>{throw Error('storage')}
  await assert.rejects(submitFactoryEdition(x.plan,x.snapshot,x.manifest,mode!=='consent',x.deps))
  assert.ok(!x.calls.includes('submit'))
 }
})
test('session loss after reservation preserves pending and prevents submission',async()=>{
 const x=await setup();let active=true
 x.deps.current=()=>active
 x.deps.onReserved=()=>{active=false;x.calls.push('persisted')}
 const r=await submitFactoryEdition(x.plan,x.snapshot,x.manifest,true,x.deps)
 assert.deepEqual(x.calls,['reserve','persisted'])
 assert.equal(r.submitted,false)
 assert.equal(r.snapshot.journal.entries[0].attempts[0].status,'pending')
})
test('uncertain wallet outcome cannot trigger another signature',async()=>{
 const x=await setup();x.deps.submit=async()=>{throw Error('unknown')}
 const r=await submitFactoryEdition(x.plan,x.snapshot,x.manifest,true,x.deps)
 assert.equal(r.submitted,false)
 await assert.rejects(submitFactoryEdition(x.plan,r.snapshot,x.manifest,true,x.deps),/reconciliation/)
})
