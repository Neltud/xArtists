import test from 'node:test'
import assert from 'node:assert/strict'
import {observedWallet,formatEgld,readGameWallet} from '../public/game/city-wallet.mjs'
const address='erd1'+'a'.repeat(58),raw=JSON.stringify({connected:true,address,method:'xportal'})
test('browser observation is public only; no protocol or unsupported wallet',()=>{
 assert.deepEqual(observedWallet(raw),{address,method:'xportal'})
 assert.equal(observedWallet(JSON.stringify({connected:true,address,method:'pem'})),null)
 assert.equal(observedWallet(JSON.stringify({connected:false,address,method:'xportal'})),null)
 assert.equal(observedWallet(JSON.stringify({connected:true,method:'paste_readonly',address:'erd1p4zyy5476u5nkw4hprhk6dh63znvksm4ppkxglxqasz2kum0lerqu0crn6'})),null)
 assert.equal(observedWallet('broken'),null)
})
test('EGLD balances are formatted exactly in atomic units',()=>{
 assert.equal(formatEgld('0'),'0');assert.equal(formatEgld('1000000000000000001'),'1,000000000000000001')
 assert.throws(()=>formatEgld('invalid'))
})
test('public wallet read is restricted to exact requested account and refuses invalid responses',async()=>{
 const signal=new AbortController().signal;let requests=0
 const request=async(url,options)=>{requests++;assert.equal(url,'https://api.multiversx.com/accounts/'+address);assert.equal(options.credentials,'omit');assert.equal(options.signal,signal);return {ok:true,json:async()=>({address,balance:'2500000000000000000',nonce:4,shard:1})}}
 const data=await readGameWallet(address,{request,signal});assert.equal(data.balance,'2,5');assert.equal(data.nonce,4);assert.equal(requests,1)
 await assert.rejects(readGameWallet(address,{request:async()=>({ok:true,json:async()=>({address:'wrong',balance:'0',nonce:0})})}))
 await assert.rejects(readGameWallet(address,{request:async()=>({ok:false})}))
})
