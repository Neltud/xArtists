// Display-only proof of a conservative gate. Does not read balances, build transactions,
// prove finality, or activate a feed. Production needs attested read-side pool adapters.
export const TOKENS=Object.freeze({
 base:Object.freeze({id:'WEGLD-bd4d79',decimals:18}),
 quote:Object.freeze({id:'USDC-c76f1f',decimals:6}),
});
export const XEXCHANGE_POOL=Object.freeze({
 address:'erd1qqqqqqqqqqqqqpgqeel2kumf0r8ffyhth7pqdujjat9nx0862jpsg2pqaq',
 venue:'xExchange',liquidityGroup:'xExchange',
});
export const VERIFIED_POOLS=Object.freeze([XEXCHANGE_POOL]);
const ADDRESS=/^erd1[023456789acdefghjklmnpqrstuvwxyz]{58}$/;
const SCALE=10n**18n;
const minBase=2500n*SCALE,minQuote=25000n*10n**6n;
const ageLimit=60_000,skewLimit=15_000,disagreementBps=80n;
const reject=reason=>({status:'unavailable',reason,value:null,sources:[]});
const raw=v=>typeof v==='string'&&/^[1-9]\d{0,37}$/.test(v)?BigInt(v):null;
const properBucket=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{1,39}$/.test(x);
function validToken(x,key){return x?.id===TOKENS[key].id&&x.decimals===TOKENS[key].decimals}

// trustedPools is deploy-time policy, never derived from observation payloads.
// Each pool must represent its own reserve state, not a quoted routed swap.
export function evaluateEGLDObservations(observations,{now=Date.now(),trustedPools=VERIFIED_POOLS}={}){
 if(!Array.isArray(observations)||observations.length>12||!Array.isArray(trustedPools)||trustedPools.length>12||!Number.isSafeInteger(now))return reject('invalid_input');
 if(trustedPools.length<2)return reject('unverified_independent_pool');
 const pools=new Map(),venues=new Set(),groups=new Set();
 for(const p of trustedPools){
  if(!p||!ADDRESS.test(p.address)||!properBucket(p.venue)||!properBucket(p.liquidityGroup)||pools.has(p.address)||venues.has(p.venue)||groups.has(p.liquidityGroup))return reject('invalid_pool_policy');
  pools.set(p.address,p);venues.add(p.venue);groups.add(p.liquidityGroup);
 }
 const accepted=new Map();
 for(const o of observations){
  if(!o||!pools.has(o.pool))continue;
  if(accepted.has(o.pool))return reject('duplicate_pool');
  if(o.chainId!=='1'||o.finalized!==true||o.kind!=='direct_reserve_snapshot'||!Number.isSafeInteger(o.blockNonce)||o.blockNonce<=0)return reject('unattested_direct_observation');
  if(!Number.isSafeInteger(o.observedAt)||o.observedAt>now||now-o.observedAt>=ageLimit)return reject('stale_observation');
  if(!validToken(o.base,'base')||!validToken(o.quote,'quote'))return reject('unexpected_tokens');
  const base=raw(o.base.reserveAtomic),quote=raw(o.quote.reserveAtomic);
  if(!base||!quote||base<minBase||quote<minQuote)return reject('liquidity_below_floor');
  const price=quote*SCALE/base; // micro-USDC per wrapped EGLD
  if(price<=0n||price>10n**13n)return reject('price_out_of_range');
  accepted.set(o.pool,{price,at:o.observedAt,venue:pools.get(o.pool).venue,pool:o.pool});
 }
 if(accepted.size<2)return reject('missing_independent_fresh_observations');
 const results=[...accepted.values()].sort((a,b)=>a.price<b.price?-1:a.price>b.price?1:0);
 const times=results.map(x=>x.at),oldest=Math.min(...times);
 if(Math.max(...times)-oldest>skewLimit)return reject('incoherent_observation_time');
 const low=results[0].price,high=results.at(-1).price;
 if((high-low)*10000n>low*disagreementBps)return reject('venue_disagreement');
 const i=results.length>>1,median=results.length%2?results[i].price:(results[i-1].price+results[i].price)/2n;
 const s=median.toString().padStart(7,'0');
 return {status:'observed',observedAt:new Date(oldest).toISOString(),
  value:s.slice(0,-6)+'.'+s.slice(-6),base:'EGLD',quote:'USDC',kind:'indicative_pool_reserve_midpoint',
  sources:results.map(({pool,venue})=>({pool,venue}))};
}
