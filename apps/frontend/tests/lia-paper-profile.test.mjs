import test from 'node:test'
import assert from 'node:assert/strict'
import {fetchLiaPaperProfile,displayMex} from '../src/lib/liaPaperProfile.mjs'
const accountId='11111111-1111-4111-8111-111111111111'
const authBase='https://ep-test.neonauth.us-east-1.aws.neon.tech/test/auth'
const apiBase='https://api.xartists.art'
const jwt='a'.repeat(32)+'.'+'b'.repeat(32)+'.'+'c'.repeat(32)
const response=(body,status=200)=>({ok:status===200,status,json:async()=>body,headers:{get:()=>null}})
const paper={ok:true,liveTrading:false,publishedAt:'2026-12-09T12:00:00Z',snapshot:{mode:'paper_reference',paper_only:true,actionable:false,status:'paused',initialMexAtomic:'8000000000000000000000000',freeMexAtomic:'8000000000000000000000000',lockedMexAtomic:'0',realizedMexAtomic:'-1000000000000000000',assumedCostMexAtomic:'0',position:null,journal:[{reason:'guardian_equity_floor',at:'2026-12-09T12:00:00Z',status:'paused'}]}}
test('authenticated projection is read without returning or persisting JWT',async()=>{
 const calls=[]
 const fetchImpl=async(url,opts)=>{
  calls.push({url,opts})
  return url.endsWith('/get-session')?response({session:{token:jwt}}):url.endsWith('/account/me')?response({ok:true,account:{id:accountId}}):response(paper)
 }
 const out=await fetchLiaPaperProfile({accountId,authBase,apiBase,fetchImpl})
 assert.equal(out.status,'ready')
 assert.equal(out.snapshot.realizedMexAtomic,'-1000000000000000000')
 assert.equal(calls.length,3)
 assert.equal(calls[0].opts.credentials,'include')
 for(const call of calls.slice(1)){
  assert.equal(call.opts.credentials,'omit')
  assert.equal(call.opts.headers.Authorization,'Bearer '+jwt)
  assert.equal(call.opts.cache,'no-store')
 }
 assert.equal(JSON.stringify(out).includes(jwt),false)
 assert.equal(displayMex('8000000000000000000000000'),'8000000.000000')
 assert.equal(displayMex('-1000000000000000000'),'-1.000000')
})
test('identity change prevents private read',async()=>{
 let calls=0
 const fetchImpl=async()=>++calls===1?response({session:{token:jwt}}):response({ok:true,account:{id:'22222222-2222-4222-8222-222222222222'}})
 await assert.rejects(fetchLiaPaperProfile({accountId,authBase,apiBase,fetchImpl}),/paper_profile_unavailable/)
 assert.equal(calls,2)
})
test('closed or invalid service never returns fallback balances',async()=>{
 const run=async(body,status)=>{let calls=0;return fetchLiaPaperProfile({accountId,authBase,apiBase,fetchImpl:async()=>++calls===1?response({session:{token:jwt}}):calls===2?response({ok:true,account:{id:accountId}}):response(body,status)})}
 assert.deepEqual(await run({},503),{status:'unavailable'})
 assert.deepEqual(await run({},404),{status:'not_found'})
 await assert.rejects(run({...paper,liveTrading:true},200),/paper_profile_unavailable/)
})
