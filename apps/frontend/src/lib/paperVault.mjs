// Browser-only research state. Never an account, custody, signer or mandate.
import {parseMex} from './personalPaperWallet.mjs'
import {replay24h} from './esdtPaperReplay.mjs'
export const STORAGE_KEY='xartists.paper-vault.v1'
const MAX=100
const MAX_CAPITAL=10n**30n
const ts=()=>new Date().toISOString()
const timestamp=s=>typeof s==='string'&&s.length===24&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s
export function newVault(capital='8000000'){
 const n=parseMex(capital)
 if(n<=0n||n>MAX_CAPITAL)throw Error('Invalid virtual capital')
 return {schema:1,mode:'paper-research',status:'idle',capitalAtomic:n.toString(),entries:[],updatedAt:ts()}
}
export function transition(vault,action){
 const next={idle:{start:'running'},running:{pause:'paused',stop:'stopped'},paused:{start:'running',stop:'stopped'},stopped:{}}
 const status=next[vault.status]?.[action]
 if(!status)throw Error('Invalid session transition')
 return {...vault,status,updatedAt:ts()}
}
export function appendScenario(vault,entry){
 if(vault.status!=='running')throw Error('Research session is not running')
 if(vault.entries.length>=MAX)throw Error('Journal full')
 const clean=validateEntry(entry,vault.capitalAtomic)
 if(vault.entries.some(e=>e.asset===clean.asset&&e.capital===clean.capital&&e.collected===clean.collected&&e.fee===clean.fee&&e.slippage===clean.slippage&&e.gas===clean.gas))throw Error('Duplicate scenario')
 return {...vault,entries:[...vault.entries,{...clean,id:vault.entries.length+1}],updatedAt:ts()}
}
function validateEntry(e,cap){
 if(!e||typeof e.asset!=='string'||!/^[A-Z0-9]{3,10}-[a-f0-9]{6}$/.test(e.asset)||!timestamp(e.collected)||
 !Number.isSafeInteger(e.capital)||e.capital<=0||BigInt(e.capital)*10n**18n>BigInt(cap)||!Array.isArray(e.route)||e.route.length<1||e.route.length>2)throw Error('Invalid scenario')
 const route=e.route.map(p=>{
  const result={}
  for(const key of ['id','address','baseId','quoteId']){
   if(typeof p?.[key]!=='string'||p[key].length>70)throw Error('Invalid pool')
   result[key]=p[key]
  }
  if(!/^erd1[a-z0-9]{58}$/.test(result.address)||!['id','baseId','quoteId'].every(k=>/^[A-Z0-9]{3,10}-[a-f0-9]{6}$/.test(result[k])))throw Error('Invalid route identity')
  for(const key of ['basePrice','quotePrice','basePrevious24hPrice','quotePrevious24hPrice','totalValue','volume24h']){
   if(typeof p[key]!=='number'||!Number.isFinite(p[key])||p[key]<=0)throw Error('Invalid pool observations')
   result[key]=p[key]
  }
  return result
 })
 const result=replay24h(route,e.asset,e.capital,e.fee,e.slippage,e.gas)
 return {asset:e.asset,capital:e.capital,fee:e.fee,slippage:e.slippage,gas:e.gas,collected:e.collected,route,result}
}
export function restoreVault(raw){
 if(raw==null)return newVault()
 if(typeof raw!=='string'||raw.length>500000)throw Error('Invalid local journal')
 const v=JSON.parse(raw)
 if(v?.schema!==1||v.mode!=='paper-research'||!['idle','running','paused','stopped'].includes(v.status)||typeof v.capitalAtomic!=='string'||!/^[1-9][0-9]{0,30}$/.test(v.capitalAtomic)||BigInt(v.capitalAtomic)>MAX_CAPITAL||!timestamp(v.updatedAt)||!Array.isArray(v.entries)||v.entries.length>MAX)throw Error('Invalid stored session')
 if(v.status==='idle'&&v.entries.length)throw Error('Invalid idle journal')
 return {schema:1,mode:'paper-research',status:v.status==='running'?'paused':v.status,capitalAtomic:v.capitalAtomic,entries:v.entries.map((e,i)=>({...validateEntry(e,v.capitalAtomic),id:i+1})),updatedAt:v.updatedAt}
}
