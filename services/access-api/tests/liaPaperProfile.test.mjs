import test from 'node:test'
import assert from 'node:assert/strict'
import {createLiaPaperProfile,projectRunnerStatus,validateProjection} from '../src/liaPaperProfile.mjs'
const A='11111111-1111-4111-8111-111111111111'
const B='22222222-2222-4222-8222-222222222222'
const raw={state:{schema:1,paper_only:true,status:'running',initial_mex:'8000000000000000000000000',mex:'8000000000000000000000000',locked_mex:'0',realized_mex:'0',cost_mex:'0',last_day:null,position:null},
 journal:[{paper_only:true,actionable:false,reason:'start',recorded_at:'2026-12-09T12:00:00Z',status:'running',private:'not returned'}]}
const snapshot=projectRunnerStatus(raw)
test('closed flag never touches identity or database',async()=>{
 const out=await createLiaPaperProfile({profileService:{read(){throw Error('must not call')}},pool:{query(){throw Error('must not call')}}}).read()
 assert.equal(out.status,503)
})
test('identity determines row; no caller account selection or raw fields',async()=>{
 const profileService={read:async({authorization})=>authorization==='Bearer A'?{status:200,body:{ok:true,account:{id:A}}}:authorization==='Bearer B'?{status:200,body:{ok:true,account:{id:B}}}:{status:401}}
 const pool={query:async(sql,args)=>{
  assert.match(sql,/WHERE account_id=\$1/)
  assert.equal(args.length,1)
  return {rows:args[0]===A?[{snapshot:{...snapshot,secret:'never return'},updated_at:'2026-12-09T12:00:00Z'}]:[]}
 }}
 const service=createLiaPaperProfile({enabled:true,profileService,pool})
 assert.equal((await service.read({authorization:'Bearer B',accountId:A})).status,404)
 assert.equal((await service.read({authorization:'Bearer invalid'})).status,401)
 const result=await service.read({authorization:'Bearer A',accountId:B})
 assert.equal(result.status,200)
 assert.equal(result.body.liveTrading,false)
 assert.equal(result.body.snapshot.actionable,false)
 assert.equal(result.body.snapshot.secret,undefined)
 assert.equal(result.body.snapshot.journal[0].private,undefined)
})
test('reject forged live data, unsafe amounts and unknown event reasons',()=>{
 assert.throws(()=>validateProjection({...snapshot,actionable:true}))
 assert.throws(()=>validateProjection({...snapshot,initialMexAtomic:'NaN'}))
 assert.throws(()=>validateProjection({...snapshot,journal:[{...snapshot.journal[0],reason:'LIVE_EXECUTE'}]}))
 assert.deepEqual(validateProjection(snapshot),snapshot)
})
test('database unavailable never returns simulated fallback',async()=>{
 const service=createLiaPaperProfile({enabled:true,profileService:{read:async()=>({status:200,body:{ok:true,account:{id:A}}})},pool:{query:async()=>{throw Error('connection string secret')}}})
 const result=await service.read()
 assert.equal(result.status,503)
 assert.equal(JSON.stringify(result).includes('secret'),false)
})
