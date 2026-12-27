import test from 'node:test'
import assert from 'node:assert/strict'
import {decode, resolve, egld, radar, inspect, validAddress} from '../public/game/sentinel/network.mjs'

const address = 'erd1l453hd0gt5gzdp7czpuall8ggt2dcv5zwmfdf3sd3lguxseux2fsmsgldz'
const activeGuardian = {address,activationEpoch:15}
const pendingGuardian = {address,activationEpoch:35}
const reply = guardianData => ({code:'successful',error:'',data:{guardianData}})

test('reject invalid addresses and private phrases before requests',async () => {
  assert.ok(validAddress(address))
  assert.equal(await resolve(address),address)
  for(const input of [address.slice(0,-1)+'a','two words','../path','a'.repeat(64)])
    await assert.rejects(resolve(input),/input/)
})
test('registration does not imply enforcement',() => {
  assert.equal(decode(reply({guarded:false,activeGuardian})).guarded,false)
  for (const data of [{}, {guarded:true},{guarded:'false'},{guarded:false,pendingGuardian:{}}])
    assert.throws(()=>decode(reply(data)))
})
test('pending guardian uses the network epoch, without guessing on failure',() => {
  const data = reply({guarded:true,activeGuardian,pendingGuardian})
  assert.equal(decode(data,20).remaining,15)
  assert.equal(decode(data,40).remaining,0)
  assert.equal(decode(data).remaining,null)
})
test('Herotag and gateway requests are read only',async t=>{
  const responses=[{address},reply({guarded:false,pendingGuardian}),{code:'successful',data:{status:{erd_epoch_number:30}}}]
  const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.credentials,'omit')
    assert.equal(options.method,undefined)
    return Response.json(responses.shift())
  })
  assert.equal((await inspect(await resolve('@artist'))).remaining,5)
  assert.deepEqual(mock.mock.calls.map(c=>c.arguments[0]),[
    'https://api.multiversx.com/usernames/artist',
    'https://gateway.multiversx.com/address/'+address+'/guardian-data',
    'https://gateway.multiversx.com/network/status/4294967295'])
})
test('exact EGLD precision and cutoff',async t=>{
  assert.equal(egld('1000000000000000001'),'1,000000000000000001 EGLD')
  const rows = ['99999999999999999999','100000000000000000000'].map(value=>({value,status:'success',txHash:'a'.repeat(64),timestamp:1}))
  t.mock.method(globalThis,'fetch',async()=>Response.json(rows))
  assert.equal((await radar('moves')).length,1)
})

test('tower and notebook both open a read-only local reader',async()=>{
  const {readFile}=await import('node:fs/promises')
  const read=file=>readFile(new URL('../public/game/'+file,import.meta.url),'utf8')
  const html=await read('index.html'), city=await read('city.mjs')
  for(const id of ['towerSentinelOpen','dailySentinelOpen']){
    assert.ok(html.includes('id="'+id+'"'))
    assert.ok(city.includes("$('"+id+"').onclick=()=>openCityFeature('sentinel'"))
  }
  assert.ok(city.includes("path:'./sentinel/index.html'"))
  assert.match(await read('sentinel/index.html'),/form-action 'none'/)
})
