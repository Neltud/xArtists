import test from 'node:test'
import assert from 'node:assert/strict'
import {createArtxContributionRegistry} from '../src/artxContributionRegistry.mjs'
const A='de305d54-75b4-431b-adb2-eb6b9e546014',B='de305d54-75b4-431b-adb2-eb6b9e546015',ID='de305d54-75b4-431b-adb2-eb6b9e546016'
const token='a'.repeat(30)+'.'+'b'.repeat(30)+'.'+'c'.repeat(30)
const authorization='Bearer '+token
const evidenceDigest='a'.repeat(64),rightsDigest='b'.repeat(64),reviewDigest='c'.repeat(64)
function fixture({account=A,enabled=true,allow=false,invalid=false,conflict=false}={}){
 const calls=[]
 const pool={async query(sql,args){
  calls.push({sql,args})
  if(sql.includes('xa_account_identities'))return {rows:account?[{id:account}]:[]}
  if(sql.startsWith('INSERT'))return {rows:conflict?[]:[{id:ID,kind:args[2],review_state:'pending'}]}
  if(sql.startsWith('UPDATE'))return {rows:conflict?[]:[{id:ID,review_state:args[2]}]}
  if(sql.startsWith('SELECT'))return {rows:[]}
  throw Error('unexpected query')
 }}
 const verifier=async t=>{
  assert.equal(t,token)
  if(invalid)throw Error('neon_auth_identity_unverified')
  return {provider:'email_oidc',subject:'test-fixture',verifiedAt:'2026-12-17T00:00:00.000Z'}
 }
 return {calls,registry:createArtxContributionRegistry({enabled,pool,verifier,reviewerAllowed:async id=>allow&&id===B})}
}
test('disabled registry and invalid identity never touch the contribution store',async()=>{
 for(const options of [{enabled:false},{invalid:true},{account:null}]){
  const f=fixture(options),r=await f.registry.submit({authorization,kind:'artwork',evidenceDigest,rightsDigest})
  assert.equal(r.body.ok,false)
  assert.equal(f.calls.some(c=>c.sql.includes('xa_artx_contributions')),false)
 }
 const f=fixture();assert.equal((await f.registry.listMine({authorization:'Bearer invalid'})).status,401)
 assert.equal(f.calls.length,0)
})
test('submit uses verified account, rejects casino, and does not authorize rewards',async()=>{
 const f=fixture()
 assert.equal((await f.registry.submit({authorization,kind:'casino',evidenceDigest,rightsDigest})).status,400)
 assert.equal((await f.registry.submit({authorization,kind:'artwork',evidenceDigest:'bad',rightsDigest})).status,400)
 const r=await f.registry.submit({authorization,accountId:B,kind:'artwork',evidenceDigest,rightsDigest})
 assert.equal(r.status,201);assert.equal(r.body.rewardAuthorized,false)
 const insert=f.calls.find(c=>c.sql.startsWith('INSERT'))
 assert.equal(insert.args[1],A);assert.match(insert.sql,/ON CONFLICT\(evidence_digest\) DO NOTHING/)
 const duplicate=fixture({conflict:true})
 assert.equal((await duplicate.registry.submit({authorization,kind:'artwork',evidenceDigest,rightsDigest})).status,409)
})
test('private list is bound to the verified account, not a supplied account id',async()=>{
 const f=fixture();const r=await f.registry.listMine({authorization,accountId:B})
 assert.equal(r.status,200);assert.equal(r.body.rewardAuthorized,false)
 const query=f.calls.at(-1);assert.deepEqual(query.args,[A]);assert.match(query.sql,/WHERE account_id=\$1/)
})
test('review requires operator authorization and database-enforced independent pending review',async()=>{
 const f=fixture();assert.equal((await f.registry.review({authorization,id:ID,decision:'verified',reviewDigest,role:'admin'})).status,403)
 assert.equal(f.calls.some(c=>c.sql.startsWith('UPDATE')),false)
 const reviewer=fixture({account:B,allow:true})
 const r=await reviewer.registry.review({authorization,id:ID,decision:'verified',reviewDigest})
 assert.equal(r.status,200);assert.equal(r.body.rewardAuthorized,false)
 const q=reviewer.calls.at(-1);assert.deepEqual(q.args,[ID,B,'verified',reviewDigest])
 assert.match(q.sql,/account_id<>\$2 AND review_state='pending'/)
 const blocked=fixture({account:B,allow:true,conflict:true})
 assert.equal((await blocked.registry.review({authorization,id:ID,decision:'verified',reviewDigest})).status,409)
})
