import test from 'node:test'
import assert from 'node:assert/strict'
import {decodeQuote,quoteMex,readGasConfig,gasBudget,atomicText,POOLS,USDC,RPC,CONFIG} from '../src/lib/esdtVmQuote.mjs'
const vm=s=>({code:'successful',data:{data:{ReturnCode:'ok',ReturnMessage:'',ReturnData:[s]}}})
test('decode exact unsigned amount and fail closed',()=>{
 assert.equal(decodeQuote(vm('AQI=')),258n)
 for(const x of [vm('AA=='),vm('bad'),vm(''),{}, {code:'failed',data:vm('AQI=').data}]) assert.throws(()=>decodeQuote(x))
})
test('read-only two-leg VM request chains integer output',async()=>{
 const bodies=[]
 const result=await quoteMex('8000000',USDC,async(url,init)=>{
  assert.equal(url,RPC);assert.equal(init.method,'POST')
  bodies.push(JSON.parse(init.body))
  return {ok:true,json:async()=>vm(bodies.length===1?'AQI=':'Aw==')}
 })
 assert.equal(bodies.length,2)
 assert.equal(bodies[0].scAddress,POOLS[0].address)
 assert.equal(bodies[0].funcName,'getAmountOut')
 assert.equal(bodies[1].args[1],'0102')
 assert.equal(result.output,'3');assert.equal(result.decimals,6)
 assert.equal(atomicText(result.output,6),'0.000003')
 await assert.rejects(()=>quoteMex('0',USDC,()=>{throw Error('must not fetch')}))
 await assert.rejects(()=>quoteMex('1',USDC,async()=>({ok:false})))
})
test('mainnet gas config and nominal limit arithmetic',async()=>{
 const response={code:'successful',data:{config:{erd_chain_id:'1',erd_denomination:18,erd_min_gas_price:1000000000,erd_min_gas_limit:50000,erd_gas_per_data_byte:1500,erd_max_gas_per_transaction:600000000,erd_gas_price_modifier:'0.01'}}}
 const c=await readGasConfig(async url=>{assert.equal(url,CONFIG);return {ok:true,json:async()=>response}})
 assert.equal(atomicText(gasBudget(c,10000000,2),18),'0.020000000000000000')
 assert.throws(()=>gasBudget(c,1,1))
 response.data.config.erd_chain_id='D'
 await assert.rejects(()=>readGasConfig(async()=>({ok:true,json:async()=>response})))
})
