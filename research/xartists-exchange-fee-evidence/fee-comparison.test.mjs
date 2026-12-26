import test from 'node:test';
import assert from 'node:assert/strict';
import {compareSyntheticFeeEvidence as compare} from './fee-comparison.mjs';
const now=100000;
const a={chain:'mvx:T',id:'mock-token-a',decimals:18};
const b={chain:'mvx:T',id:'mock-token-b',decimals:6};
const gas={chain:'mvx:T',id:'mock-egld',decimals:18};
const fee=(kind,maxAtomic,asset=b,treatment='external')=>({id:'mock-fee-'+kind,kind,maxAtomic,asset,treatment});
function fixture(id='mock-q-a',minimumOutAtomic='1000'){
 return structuredClone({environment:'synthetic',kind:'swap',routeAssessment:'paper-valid',executable:false,
  quoteId:id,sourceId:'mock-provider',settlementMode:'atomic',observedAt:now-1000,expiresAt:now+1000,
  assetIn:a,assetOut:b,sender:{chain:a.chain,fixtureId:'mock-alice'},receiver:{chain:b.chain,fixtureId:'mock-alice'},
  amountInAtomic:'1234567890123456789012345',minimumOutAtomic,minimumIncludesEmbeddedFees:true,feeCoverage:'declared_all_ceilings',
  fees:[fee('network','10',gas),fee('venue','12',b,'embedded'),fee('bridge','0'),fee('service','20')]});
}
function pair(){return [fixture(),fixture('mock-q-b','990')];}
test('exact integer cost comparison, no double deduction for embedded fees',()=>{
 const r=compare(pair(),now);assert.equal(r.status,'cost-comparable');
 assert.equal(r.rows[0].conservativeOutputEquivalentAtomic,'980');
 assert.deepEqual(r.rows[0].otherExternalFees,[{asset:[gas.chain,gas.id,gas.decimals],maxAtomic:'10'}]);
 assert.deepEqual(r.orderedByCostOnly.map(g=>g.quoteIds),[['mock-q-a'],['mock-q-b']]);
 assert.equal(r.executable,false);assert.equal(r.executionAuthorized,false);assert.equal(r.provenanceAttested,false);assert.equal(r.quoteRankIsRiskRank,false);
});
test('larger route minimum may lose when externally debited in same exact output asset',()=>{
 const q=pair();q[0].fees[3].maxAtomic='50';assert.deepEqual(compare(q,now).orderedByCostOnly[0].quoteIds,['mock-q-b']);
});
test('different native gas amounts remain incomparable, not silently FX-converted',()=>{
 const q=pair();q[1].fees[0].maxAtomic='11';const r=compare(q,now);assert.equal(r.reason,'different_external_fee_vectors');assert.equal(r.status,'incomparable');assert.equal(r.orderedByCostOnly,null);
});
test('same ticker-like fixture but distinct issuer or network remains separate',()=>{
 const q=pair();q[1].fees[0].asset={...gas,chain:'stellar:testnet'};assert.equal(compare(q,now).reason,'different_external_fee_vectors');
 const q2=pair();q2[1].assetOut.id='mock-token-imposter';assert.equal(compare(q2,now).reason,'different_intent');
});
test('atomic and asynchronous completion are not ranked together',()=>{
 const q=pair();q[1].settlementMode='async';assert.equal(compare(q,now).reason,'different_settlement_semantics');
});
test('equal bounds remain explicit ties, no preferred route',()=>{
 const q=pair();q[1].minimumOutAtomic='1000';
 assert.deepEqual(compare(q,now).orderedByCostOnly,[{conservativeOutputEquivalentAtomic:'980',quoteIds:['mock-q-a','mock-q-b']}]);
});
const invalidCases=[
 ['main environment',q=>q.environment='mainnet','not_isolated_paper_fixture'],
 ['wallet execution',q=>q.executable=true,'not_isolated_paper_fixture'],
 ['lending',q=>q.kind='borrow','not_isolated_paper_fixture'],
 ['unvalidated model',q=>q.routeAssessment='blocked','not_isolated_paper_fixture'],
 ['stale quote',q=>q.observedAt=now-15001,'stale_or_future_quote'],
 ['expired quote',q=>q.expiresAt=now,'invalid_expiry'],
 ['invalid fractional fee',q=>q.fees[0].maxAtomic='0.1','invalid_atoms'],
 ['missing fee category',q=>q.fees[2]={...q.fees[2],kind:'venue'},'fee_category_unknown'],
 ['unknown fee coverage',q=>q.feeCoverage='unknown','fee_basis_unknown'],
 ['unknown embedded basis',q=>q.minimumIncludesEmbeddedFees=false,'fee_basis_unknown'],
 ['duplicate fee id',q=>q.fees[1].id=q.fees[0].id,'invalid_or_duplicate_fee'],
 ['fee consumes output',q=>q.fees[3].maxAtomic='1000','external_debit_exhausts_minimum'],
 ['non-atomic bridge fee',q=>q.fees[2].maxAtomic='1','bridge_fee_on_atomic'],
 ['wrong recipient',q=>q.receiver.fixtureId='mock-other','different_intent'],
 ['observation skew',q=>q.observedAt=now-7000,'incoherent_observation_time'],
 ['duplicate quote id',q=>q.quoteId='mock-q-b','duplicate_quote_id'],
 ['network mismatch',q=>{q.assetOut.chain='stellar:testnet';q.receiver.chain='stellar:testnet';},'atomic_cross_chain'],
 ['real address instead of fixture',q=>q.sender.fixtureId='erd1not-a-fixture','invalid_fixture_account'],
];
for(const [name,mutate,reason] of invalidCases)test(name,()=>{
 const q=pair();mutate(q[0]);const r=compare(q,now);assert.equal(r.status,'unavailable');assert.equal(r.reason,reason);assert.equal(r.executable,false);assert.equal(r.orderedByCostOnly,null);
});
test('untrusted accessor errors are not reflected in output',()=>{
 const q=pair();Object.defineProperty(q[0],'sourceId',{get(){throw new Error('unexpected private payload');}});
 const r=compare(q,now);assert.equal(r.reason,'invalid_fixture');assert.equal(JSON.stringify(r).includes('unexpected private payload'),false);
});
