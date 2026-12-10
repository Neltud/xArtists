import {parseMex} from './personalPaperWallet.mjs'
// Research only; no signer, transaction builder or execution.
export const RPC='https://gateway.multiversx.com/vm-values/query'
export const CONFIG='https://gateway.multiversx.com/network/config'
export const MEX='MEX-455c57', WEGLD='WEGLD-bd4d79', USDC='USDC-c76f1f'
export const POOLS=[
 {address:'erd1qqqqqqqqqqqqqpgqa0fsfshnff4n76jhcye6k7uvd7qacsq42jpsp6shh2',base:MEX,quote:WEGLD},
 {address:'erd1qqqqqqqqqqqqqpgqeel2kumf0r8ffyhth7pqdujjat9nx0862jpsg2pqaq',base:WEGLD,quote:USDC}
]
const hexText=s=>Array.from(s,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')
const hexInt=n=>{const s=n.toString(16);return s.length%2?'0'+s:s}
export function decodeQuote(payload){
 const result=payload?.data?.data,code=result?.ReturnCode??result?.returnCode,msg=result?.ReturnMessage??result?.returnMessage??'',data=result?.ReturnData??result?.returnData
 if(payload?.code!=='successful'||!(code===0||code==='ok')||msg!==''||!Array.isArray(data)||data.length!==1)throw Error('VM failure')
 const value=data[0]
 if(typeof value!=='string'||!value||value.length>44||value.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('Invalid VM amount')
 const bytes=atob(value)
 if(bytes.length>32||btoa(bytes)!==value)throw Error('Invalid VM encoding')
 let n=0n;for(const c of bytes)n=(n<<8n)+BigInt(c.charCodeAt(0))
 if(n<=0n)throw Error('Zero VM amount')
 return n
}
async function requestJson(url,init,request){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000)
 try{
  const r=await request(url,{...init,signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'})
  if(!r.ok)throw Error('HTTP failure')
  return await r.json()
 }finally{clearTimeout(timeout)}
}
export async function quoteMex(amount,target,request=fetch){
 const initial=parseMex(amount)
 if(initial<=0n||initial>10n**30n||![WEGLD,USDC].includes(target))throw Error('Invalid quote input')
 const startedAt=new Date().toISOString(),legs=[]
 let input=initial
 for(const pool of POOLS.slice(0,target===WEGLD?1:2)){
  const output=decodeQuote(await requestJson(RPC,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({scAddress:pool.address,funcName:'getAmountOut',args:[hexText(pool.base),hexInt(input)]})},request))
  legs.push({pool:pool.address,from:pool.base,to:pool.quote,input:input.toString(),output:output.toString()})
  input=output
 }
 return {target,initial:initial.toString(),output:input.toString(),decimals:target===USDC?6:18,startedAt,collectedAt:new Date().toISOString(),legs}
}
export async function readGasConfig(request=fetch){
 const response=await requestJson(CONFIG,{},request),c=response?.data?.config
 if(response?.code!=='successful'||c?.erd_chain_id!=='1'||c.erd_denomination!==18||![c.erd_min_gas_price,c.erd_min_gas_limit,c.erd_gas_per_data_byte,c.erd_max_gas_per_transaction].every(n=>Number.isSafeInteger(n)&&n>0)||c.erd_max_gas_per_transaction<c.erd_min_gas_limit||!/^0\.\d+$/.test(c.erd_gas_price_modifier))throw Error('Invalid Mainnet gas configuration')
 return {minPrice:c.erd_min_gas_price,minLimit:c.erd_min_gas_limit,perByte:c.erd_gas_per_data_byte,maxLimit:c.erd_max_gas_per_transaction,modifier:c.erd_gas_price_modifier,collectedAt:new Date().toISOString()}
}
// Nominal budget at minimum gas price, not simulated transaction consumption.
export function gasBudget(config,limit,count){
 if(!Number.isSafeInteger(limit)||limit<config.minLimit||limit>config.maxLimit||!Number.isSafeInteger(count)||count<1||count>4)throw Error('Invalid gas budget')
 return (BigInt(config.minPrice)*BigInt(limit)*BigInt(count)).toString()
}
export function atomicText(value,decimals){
 if(!/^\d+$/.test(value)||!Number.isInteger(decimals)||decimals<0||decimals>18)throw Error('Invalid amount')
 const n=BigInt(value),scale=10n**BigInt(decimals)
 return (n/scale).toString()+(decimals?'.'+(n%scale).toString().padStart(decimals,'0'):'')
}
