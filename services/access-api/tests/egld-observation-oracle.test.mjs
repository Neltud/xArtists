import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS,XEXCHANGE_POOL,evaluateEGLDObservations} from '../src/egld-observation-oracle.mjs';
const now=1_800_000_000_000;
const dummy={address:'erd1'+'a'.repeat(58),venue:'FixtureDex',liquidityGroup:'FixtureDex'};
const trustedPools=[XEXCHANGE_POOL,dummy];
function row(pool,quote='100000000000'){
 return {pool:pool.address,kind:'direct_reserve_snapshot',chainId:'1',finalized:true,blockNonce:10,observedAt:now-5000,
  base:{...TOKENS.base,reserveAtomic:'10000000000000000000000'},quote:{...TOKENS.quote,reserveAtomic:quote}};
}
const quote=(...a)=>evaluateEGLDObservations(a,{now,trustedPools});
test('production policy intentionally fails closed absent verified second pool',()=>{
 assert.equal(evaluateEGLDObservations([row(XEXCHANGE_POOL),row(dummy)],{now}).reason,'unverified_independent_pool');
});
test('fixtures: direct reserves use exact decimals, yield median only for independent and concordant venues',()=>{
 const r=quote(row(XEXCHANGE_POOL),row(dummy,'100400000000'));
 assert.equal(r.status,'observed');assert.equal(r.value,'10.020000');assert.equal(r.quote,'USDC');
 assert.equal(quote(row(XEXCHANGE_POOL),row(dummy,'101000000000')).reason,'venue_disagreement');
 assert.equal(quote(row(XEXCHANGE_POOL),row(XEXCHANGE_POOL)).reason,'duplicate_pool');
 assert.equal(evaluateEGLDObservations([],{now,trustedPools:[XEXCHANGE_POOL,{...dummy,liquidityGroup:'xExchange'}]}).reason,'invalid_pool_policy');
});
test('rejects stale, future, inconsistent times, insufficient liquidity, wrong tokens, and routed quotes',()=>{
 const first=row(XEXCHANGE_POOL),good=row(dummy);
 assert.equal(quote(first,{...good,observedAt:now-60_000}).reason,'stale_observation');
 assert.equal(quote(first,{...good,observedAt:now+1}).reason,'stale_observation');
 assert.equal(quote(first,{...good,observedAt:now-30_000}).reason,'incoherent_observation_time');
 assert.equal(quote(first,row(dummy,'2000000000')).reason,'liquidity_below_floor');
 assert.equal(quote(first,{...good,base:{...good.base,id:'WEGLD-aaaaaa'}}).reason,'unexpected_tokens');
 assert.equal(quote(first,{...good,quote:{...good.quote,decimals:18}}).reason,'unexpected_tokens');
 assert.equal(quote(first,{...good,kind:'aggregator_route'}).reason,'unattested_direct_observation');
 assert.equal(quote(first,{...good,finalized:false}).reason,'unattested_direct_observation');
});
