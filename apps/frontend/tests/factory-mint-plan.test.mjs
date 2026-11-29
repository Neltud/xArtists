import test from 'node:test'
import assert from 'node:assert/strict'
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import { loadSource } from './load-source.mjs'

const api=loadSource('src/lib/factoryMintPlan.ts')
const wallet='erd1mmh2j5y8esv2tmmyeau3hr4xa2u2te3zc3j9wumn3v5vm8uvsczqnucj5l'
const collection='ATELIER-abcdef'
const hash='a'.repeat(64), otherHash='b'.repeat(64)
const cid=async (codec,content)=>CID.createV1(codec,await sha256.digest(Buffer.from(content))).toString()
async function manifest(quantity=2){
  const image='ipfs://'+await cid(0x70,'image')
  const metadata='ipfs://'+await cid(0x70,'metadata')
  return {schema:'xartists-collection-archive/v1',title:'Atelier',rights_declared:true,
    quantity,archive_root:await cid(0x71,'root'),editions:Array.from({length:quantity},(_,i)=>({
      edition:i+1,name:'Edition '+(i+1),image_uri:image,metadata_uri:metadata,
      image_sha256:'a'.repeat(64),metadata_sha256:'b'.repeat(64)
    }))}
}
const setup=async()=>{
  const plan=api.prepareFactoryMintPlan(await manifest(),wallet,collection,5)
  return {plan,journal:api.newFactoryMintJournal(plan)}
}
test('drafts use exact Mainnet chain and preserve metadata without enabling signing',async()=>{
  const {plan}=await setup()
  assert.equal(plan.publicationVerified,false)
  assert.equal(plan.signingEnabled,false)
  for(const row of plan.drafts){
    const tx=row.transaction,parts=tx.data.split('@')
    assert.equal(tx.receiver,wallet)
    assert.equal(tx.chainID,'1')
    assert.equal(tx.value,'0')
    assert.equal(parts[0],'ESDTNFTCreate')
    assert.equal(parts[2],'01')
    assert.equal(parts[4],'01f4')
    assert.match(Buffer.from(parts[6],'hex').toString(),new RegExp(':'+row.edition+'$'))
    assert.equal(Buffer.from(parts[7],'hex').toString(),row.imageUri)
    assert.equal(Buffer.from(parts[8],'hex').toString(),row.metadataUri)
  }
  assert.notEqual(plan.drafts[0].transaction.data,plan.drafts[1].transaction.data)
})
test('unresolved attempt blocks all further drafts even after JSON roundtrip',async()=>{
  const {plan,journal}=await setup()
  assert.throws(()=>api.reserveFactoryEdition(plan,journal,2),/suivante/)
  const pending=JSON.parse(JSON.stringify(api.reserveFactoryEdition(plan,journal,1,1000)))
  assert.equal(journal.entries[0].attempts.length,0)
  assert.throws(()=>api.reserveFactoryEdition(plan,pending,1),/réconcilier/)
  assert.throws(()=>api.reserveFactoryEdition(plan,pending,2),/réconcilier/)
  await assert.rejects(api.reconcileFactoryEdition(plan,pending,1),/Hash requis/)
})
test('confirmation requires exact payload and wallet; uncertain response preserves lock',async()=>{
  const {plan,journal}=await setup()
  const pending=api.attachFactoryHash(plan,api.reserveFactoryEdition(plan,journal,1,1000),1,hash)
  const verify=async(h,w,tries,expected)=>{
    assert.equal(h,hash);assert.equal(w,wallet);assert.equal(tries,1)
    assert.deepEqual(expected,{data:plan.drafts[0].transaction.data,at:1000})
    return 'pending'
  }
  const unknown=await api.reconcileFactoryEdition(plan,pending,1,verify)
  assert.throws(()=>api.reserveFactoryEdition(plan,unknown,2),/réconcilier/)
  const confirmed=await api.reconcileFactoryEdition(plan,pending,1,async()=> 'confirmed')
  assert.equal(confirmed.entries[0].attempts[0].status,'transaction_confirmed')
  const next=api.reserveFactoryEdition(plan,confirmed,2,2000)
  assert.throws(()=>api.attachFactoryHash(plan,next,2,hash),/Historique/)
  assert.equal(api.attachFactoryHash(plan,next,2,otherHash).entries[1].attempts[0].hash,otherHash)
})
test('verified failure permits retry only on same edition and retains old hash',async()=>{
  const {plan,journal}=await setup()
  const pending=api.attachFactoryHash(plan,api.reserveFactoryEdition(plan,journal,1,1000),1,hash)
  const failed=await api.reconcileFactoryEdition(plan,pending,1,async()=> 'failed')
  assert.throws(()=>api.reserveFactoryEdition(plan,failed,2),/suivante/)
  const retry=api.reserveFactoryEdition(plan,failed,1,2000)
  assert.equal(retry.entries[0].attempts.length,2)
  assert.throws(()=>api.attachFactoryHash(plan,retry,1,hash),/Historique/)
})
test('manifest and journal reject mutation, bad rights, oversize title and reordered editions',async()=>{
  const m=await manifest(),{plan,journal}=await setup()
  for(const broken of [{...m,rights_declared:false},{...m,editions:[...m.editions].reverse()},
    {...m,editions:m.editions.map(e=>({...e,name:'X'.repeat(51)}))}])
    assert.throws(()=>api.prepareFactoryMintPlan(broken,wallet,collection,5))
  assert.throws(()=>api.prepareFactoryMintPlan(m,wallet,collection,5.001),/Royalties/)
  assert.throws(()=>api.validateFactoryJournal(plan,{...journal,collection:'OTHER-abcdef'}),/différent/)
  journal.entries[0].data+='@00'
  assert.throws(()=>api.validateFactoryJournal(plan,journal),/différente/)
})
test('10,000 unsigned drafts preserve exact order and unique payloads',async()=>{
  const plan=api.prepareFactoryMintPlan(await manifest(10000),wallet,collection,5)
  assert.equal(plan.drafts.length,10000)
  assert.equal(plan.drafts[9999].edition,10000)
  assert.equal(new Set(plan.drafts.map(e=>e.transaction.data)).size,10000)
})
