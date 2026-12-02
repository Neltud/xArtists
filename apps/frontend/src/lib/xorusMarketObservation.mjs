// Public descriptive context only; never admitted as a decision or paid signal.
export const MAX_CRYPTO_AGE_MS=15*60_000
export const MAX_BLOCK_AGE_MS=120_000
const fresh=(at,now,max)=>Number.isFinite(at)&&Number.isFinite(now)&&at<=now+5000&&now-at<=max
export function summarizeCrypto(rows,now=Date.now()){
  const valid=rows.filter(r=>r.group==='crypto'&&r.symbol!=='PAXG'&&
    typeof r.usd==='number'&&Number.isFinite(r.usd)&&r.usd>0&&
    fresh(r.at,now,MAX_CRYPTO_AGE_MS)&&typeof r.change24h==='number'&&Number.isFinite(r.change24h))
  const unique=[...new Map(valid.map(r=>[r.symbol,r])).values()]
  if(unique.length<3)return null
  return {count:unique.length,up:unique.filter(r=>r.change24h>0).length,
    down:unique.filter(r=>r.change24h<0).length,flat:unique.filter(r=>r.change24h===0).length,
    oldestAt:Math.min(...unique.map(r=>r.at))}
}
export function parseLatestMvxBlock(raw,now=Date.now()){
  if(!Array.isArray(raw)||raw.length!==1)return null
  const b=raw[0]
  if(!b||!Number.isSafeInteger(b.nonce)||b.nonce<=0||b.shard!==4294967295||
    typeof b.hash!=='string'||!/^[a-f0-9]{64}$/i.test(b.hash)||
    !Number.isSafeInteger(b.timestamp)||!fresh(b.timestamp*1000,now,MAX_BLOCK_AGE_MS))return null
  return {nonce:b.nonce,hash:b.hash,at:b.timestamp*1000}
}
