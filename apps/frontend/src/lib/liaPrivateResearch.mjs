const ROOT='https://api.geckoterminal.com/api/v2/networks/solana/';
const sources=new Set([1,2,3].map(i=>ROOT+'trending_pools?duration=1h&page='+i).concat(ROOT+'new_pools?page=1'));
const address=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const numeric=(v,signed=false)=>v===null?null:typeof v==='number'&&Number.isFinite(v)&&(signed||v>=0)?v:undefined;
export function parsePrivateResearch(raw,now=Date.now()){
 if(!raw||raw.schema!=='solana_gems_research/v1'||raw.paper_only!==true||raw.actionable!==false||raw.public_redistribution!==false||!Array.isArray(raw.observations)||raw.observations.length>80)throw Error('Invalid research snapshot');
 const seen=new Set();
 const rows=raw.observations.map(r=>{
  if(!r||typeof r.mint!=='string'||typeof r.pool!=='string'||!address.test(r.mint)||!address.test(r.pool)||seen.has(r.mint)||!sources.has(r.source)||r.actionable!==false||r.security_verified!==false)throw Error('Invalid observation');
  seen.add(r.mint);
  const t=typeof r.collected_at==='string'?Date.parse(r.collected_at):NaN;
  if(!Number.isFinite(t)||t>now||now-t>86400000)throw Error('Expired snapshot');
  const liquidity=numeric(r.liquidity_usd),cap=numeric(r.market_cap_usd),fdv=numeric(r.fdv_usd),change=numeric(r.changes_pct?.h24,true);
  if([liquidity,cap,fdv,change].includes(undefined)||!['observe','review','excluded_from_shortlist'].includes(r.status))throw Error('Invalid values');
  return {mint:r.mint,pool:r.pool,name:typeof r.name==='string'?r.name.slice(0,120):r.mint,liquidity,cap,fdv,change,status:r.status,collectedAt:new Date(t).toISOString(),source:r.source};
 });
 return {rows,complete:raw.complete===true};
}
