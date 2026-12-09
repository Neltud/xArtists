// Indicative historical scenarios, not fills or executable quotes.
export const PAIR_URL='https://api.multiversx.com/mex/pairs?size=100&fields=address,id,exchange,state,baseId,quoteId,basePrice,quotePrice,basePrevious24hPrice,quotePrevious24hPrice,totalValue,volume24h'
export const MEX='MEX-455c57', HUB='WEGLD-bd4d79'
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0
const token=s=>typeof s==='string'&&/^[A-Z0-9]{3,10}-[a-f0-9]{6}$/.test(s)
export function normalizePairs(raw){
 if(!Array.isArray(raw))throw Error('Invalid pair response')
 const seen=new Set()
 return raw.filter(p=>{
  if(!p||p.exchange!=='xexchange'||p.state!=='active'||!token(p.baseId)||!token(p.quoteId)||p.baseId===p.quoteId||!token(p.id)||typeof p.address!=='string'||!/^erd1[a-z0-9]{58}$/.test(p.address)||seen.has(p.id))return false
  if(![p.basePrice,p.quotePrice,p.basePrevious24hPrice,p.quotePrevious24hPrice,p.totalValue,p.volume24h].every(positive))return false
  seen.add(p.id);return true
 })
}
const joins=(p,a,b)=>(p.baseId===a&&p.quoteId===b)||(p.baseId===b&&p.quoteId===a)
const best=(rows,a,b)=>rows.filter(p=>joins(p,a,b)).sort((a,b)=>b.totalValue-a.totalValue||a.id.localeCompare(b.id))[0]
const prices=(p,id)=>id===p.baseId?[p.basePrevious24hPrice,p.basePrice]:[p.quotePrevious24hPrice,p.quotePrice]
export function routeFor(rows,target){
 if(!token(target)||target===MEX)return null
 const direct=best(rows,MEX,target)
 if(direct)return [direct]
 const first=best(rows,MEX,HUB),second=best(rows,HUB,target)
 return first&&second&&target!==HUB?[first,second]:null
}
export function replay24h(route,target,capital,feeBps,slippageBps,gasUsd){
 if(!Array.isArray(route)||route.length<1||route.length>2||!positive(capital)||capital>1e12||![feeBps,slippageBps].every(n=>Number.isInteger(n)&&n>=0&&n<10000)||typeof gasUsd!=='number'||!Number.isFinite(gasUsd)||gasUsd<0)throw Error('Invalid scenario')
 if(route.length===1?!joins(route[0],MEX,target):!joins(route[0],MEX,HUB)||!joins(route[1],HUB,target)||target===HUB)throw Error('Invalid route')
 const [mexThen,mexNow]=prices(route[0],MEX),[assetThen,assetNow]=prices(route[route.length-1],target)
 if(![mexThen,mexNow,assetThen,assetNow].every(positive))throw Error('Invalid prices')
 const startUsd=capital*mexThen,holdUsd=capital*mexNow,grossUsd=startUsd*assetNow/assetThen
 const factors=((1-feeBps/10000)*(1-slippageBps/10000))**(2*route.length)
 const netUsd=grossUsd*factors-gasUsd
 if(![startUsd,holdUsd,grossUsd,netUsd,netUsd/mexNow].every(Number.isFinite))throw Error('Invalid result')
 return {startUsd,holdUsd,grossUsd,netUsd,costUsd:grossUsd-netUsd,deltaVsHoldUsd:netUsd-holdUsd,netMex:netUsd/mexNow,swaps:2*route.length,gasExceedsValue:netUsd<0}
}
