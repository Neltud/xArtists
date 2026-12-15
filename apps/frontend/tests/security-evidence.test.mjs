import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePullRequest,selectBoundaryRun,fetchSecurityEvidence} from '../src/lib/securityEvidence.mjs'

const sha='a'.repeat(40), timestamp='2026-12-16T00:00:00Z'
const pr={number:743,head:{sha},state:'open',merged:false,draft:true,updated_at:timestamp}
const run={id:123,name:'Security documentation boundary',head_sha:sha,event:'pull_request',status:'completed',conclusion:'success',created_at:timestamp,updated_at:timestamp}
const select=(...workflow_runs)=>selectBoundaryRun({workflow_runs},sha)
const response=body=>({ok:true,json:async()=>body})

test('PR evidence distinguishes draft, open, closed and merged',()=>{
  assert.equal(parsePullRequest(pr).state,'draft')
  assert.equal(parsePullRequest({...pr,draft:false}).state,'open')
  assert.equal(parsePullRequest({...pr,state:'closed'}).state,'closed')
  assert.equal(parsePullRequest({...pr,state:'closed',merged:true}).state,'merged')
})
test('invalid PR revision or identity rejected',()=>{
  assert.throws(()=>parsePullRequest({...pr,number:1}))
  assert.throws(()=>parsePullRequest({...pr,head:{sha:'bad'}}))
  assert.throws(()=>parsePullRequest({...pr,updated_at:null}))
})
test('matching completed success retains public source link',()=>{
  assert.deepEqual(select(run),{id:123,state:'passed',updatedAt:timestamp,url:'https://github.com/Neltud/xArtists/actions/runs/123'})
})
test('unrelated workflow, event or revision cannot pass',()=>{
  assert.equal(select({...run,head_sha:'b'.repeat(40)},{...run,name:'Other'},{...run,event:'push'}),null)
})
test('new pending run supersedes older success',()=>{
  assert.equal(select(run,{...run,id:124,status:'queued',conclusion:null}).state,'pending')
})
test('failure and cancellation are not success',()=>{
  assert.equal(select({...run,conclusion:'failure'}).state,'failed')
  assert.equal(select({...run,conclusion:'cancelled'}).state,'inconclusive')
})
test('partial API failure leaves CI unverified',async()=>{
  const data=await fetchSecurityEvidence({fetcher:async url=>url.endsWith('/pulls/743')?response(pr):{ok:false}})
  assert.equal(data.pr.state,'draft');assert.equal(data.run,null)
})
test('read uses only expected public URLs, no credentials',async()=>{
  const calls=[]
  const data=await fetchSecurityEvidence({fetcher:async (url,options)=>{
    calls.push(url);assert.equal(options.credentials,'omit');assert.equal(options.cache,'no-store')
    return response(calls.length===1?pr:{workflow_runs:[run]})
  }})
  assert.deepEqual(calls,['https://api.github.com/repos/Neltud/xArtists/pulls/743','https://api.github.com/repos/Neltud/xArtists/actions/runs?event=pull_request&head_sha='+sha+'&per_page=100'])
  assert.equal(data.run.state,'passed')
})
test('PR API failure rejects instead of fabricating evidence',async()=>{
  await assert.rejects(fetchSecurityEvidence({fetcher:async()=>({ok:false})}))
})
