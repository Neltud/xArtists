import test from 'node:test'
import assert from 'node:assert/strict'
import {genesisCatalog,genesisPreview,genesisPlan} from '../src/genesisPreview.mjs'
const now=Date.parse('2026-12-03T08:00:00Z')
const input={pack:'pulse',network:'multiversx',asset:'EGLD'}
const env={GENESIS_EGLD_RATE_APPROVED:'1',GENESIS_EGLD_EUR_RATE:'3.125',GENESIS_EGLD_RATE_OBSERVED_AT:new Date(now-1000).toISOString(),GENESIS_EGLD_RATE_SOURCE:'test-fixture'}
test('owner plan uses EUR and unique NFT caps, never certifies inventory',()=>{
 const c=genesisCatalog()
 assert.deepEqual(c.collections.map(p=>[p.id,p.cap,p.target_cents]),[['pulse',111,11000],['yield',333,7500],['sentinel',777,5000]])
 assert.ok(c.collections.every(p=>p.remaining===null&&p.contract_address===null&&p.edition_type==='unique_nft'))
 assert.equal(c.checkout_enabled,false);assert.equal(genesisPlan('__proto__'),null)
})
test('exact integer amount and source expiry, never a payable quote',()=>{
 const q=genesisPreview(input,{env,now})
 assert.equal(q.amount_atomic,'35200000000000000000')
 assert.equal(q.amount_display,'35.2')
 assert.equal(q.expires_at,new Date(now-1000+180000).toISOString())
 assert.equal(q.status,'indicative_only');assert.equal(q.checkout_enabled,false);assert.equal(q.recipient,null)
})
test('stale, future, malformed or unapproved reference fails closed',()=>{
 for(const patch of [{GENESIS_EGLD_RATE_APPROVED:'0'},{GENESIS_EGLD_EUR_RATE:'NaN'},{GENESIS_EGLD_EUR_RATE:'0'},{GENESIS_EGLD_RATE_OBSERVED_AT:new Date(now-180000).toISOString()},{GENESIS_EGLD_RATE_OBSERVED_AT:new Date(now+1).toISOString()},{GENESIS_EGLD_RATE_SOURCE:'https://secret?key=abc'}]){
  const q=genesisPreview(input,{env:{...env,...patch},now});assert.equal(q.status,'reference_rate_unavailable');assert.equal(q.amount_atomic,null)
 }
})
test('non-certified network/token cannot produce amount or recipient',()=>{
 for(const [network,asset] of [['multiversx','TRO'],['multiversx','USDC'],['solana','SOL'],['bitcoin','BTC']]){
 const q=genesisPreview({pack:'yield',network,asset},{env,now});assert.equal(q.status,'route_not_certified');assert.equal(q.amount_atomic,null);assert.equal(q.recipient,null)
 }
 assert.equal(genesisPreview({pack:'pulse',network:'bitcoin',asset:'USDC'},{env,now}).ok,false)
})
test('caller-controlled price, reference and destination never affect calculation',()=>{
 const q=genesisPreview({...input,target_cents:1,rate:100000,recipient:'attacker'},{env,now})
 assert.equal(q.target_cents,11000);assert.equal(q.amount_display,'35.2');assert.equal(q.recipient,null)
})
