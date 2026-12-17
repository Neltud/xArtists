import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePrivateResearch} from '../src/lib/liaPrivateResearch.mjs';
const now=Date.parse('2026-12-17T15:00:00Z');
const row={mint:'66V2jpgdNsRaw2hukXAb1sTysUHsBkPUqaPNyoQqpump',pool:'razr5hytpA3isVaNYsFN36ussNicKfpvU2opaAnp3RN',name:'Fixture',source:'https://api.geckoterminal.com/api/v2/networks/solana/new_pools?page=1',collected_at:new Date(now).toISOString(),actionable:false,security_verified:false,liquidity_usd:50000,market_cap_usd:null,fdv_usd:70000,changes_pct:{h24:-5},status:'review'};
const snapshot={schema:'solana_gems_research/v1',paper_only:true,actionable:false,public_redistribution:false,complete:false,observations:[row]};
test('preserves missing cap and signed variation',()=>{
 const result=parsePrivateResearch(snapshot,now);
 assert.equal(result.rows[0].cap,null);
 assert.equal(result.rows[0].change,-5);
 assert.equal(result.complete,false);
});
test('rejects expired, future, duplicate and untrusted observations',()=>{
 for(const bad of [{...row,collected_at:new Date(now-86400001).toISOString()},{...row,collected_at:new Date(now+1).toISOString()},{...row,source:'https://example.com'},{...row,liquidity_usd:Infinity},{...row,actionable:true}])assert.throws(()=>parsePrivateResearch({...snapshot,observations:[bad]},now));
 assert.throws(()=>parsePrivateResearch({...snapshot,observations:[row,row]},now));
 assert.throws(()=>parsePrivateResearch({...snapshot,public_redistribution:true},now));
});
