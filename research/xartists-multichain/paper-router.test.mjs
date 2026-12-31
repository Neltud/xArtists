import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePaperRoute as evaluate, laneKey, initialPaperState, applyPaperEvent } from './paper-router.mjs';

const now = 100000;
const a = {chain:'eip155:43113',id:'mock-usdc-fuji',decimals:6};
const b = {chain:'mvx:T',id:'mock-usdc-mvx',decimals:6};
const c = {chain:'mvx:T',id:'mock-egld',decimals:18};
const sender = {chain:a.chain,fixtureId:'mock-alice'};
const receiver = {chain:c.chain,fixtureId:'mock-bob'};
function fixture() {
  const legs = [
    {kind:'bridge',provider:'mock-bridge',assetIn:a,assetOut:b,amountIn:1000n,amountOut:980n,minOut:970n},
    {kind:'swap',provider:'mock-xexchange',assetIn:b,assetOut:c,amountIn:970n,amountOut:400n,minOut:390n}
  ];
  return {
    route:structuredClone({environment:'synthetic',kind:'swap',observedAt:now-1000,expiresAt:now+1000,assetIn:a,assetOut:c,amountIn:1000n,minOut:390n,sender,receiver,legs}),
    policy:structuredClone({assetIn:a,assetOut:c,amountIn:1000n,requiredMinOut:385n,sender,receiver,allowedLanes:legs.map(l=>laneKey(l.provider,l.kind,l.assetIn,l.assetOut))})
  };
}
test('synthetic route validates but cannot execute',()=>{const {route,policy}=fixture();assert.deepEqual(evaluate(route,policy,now),{result:'paper-valid',executable:false,quotedMinimum:390n});});
const cases = [
  ['mainnet not allowed',r=>r.environment='mainnet'],
  ['Soul lending not a swap',r=>r.kind='borrow'],
  ['stale quote',r=>r.observedAt=now-15001],
  ['future quote',r=>r.observedAt=now+1],
  ['expired quote',r=>r.expiresAt=now],
  ['excessive TTL',r=>r.expiresAt=now+60000],
  ['zero minimum',r=>r.minOut=0n],
  ['minimum outside policy',r=>r.minOut=384n],
  ['inflated minimum',r=>r.minOut=400n],
  ['wrong input amount',r=>r.amountIn=1001n],
  ['numeric float not accepted',r=>r.amountIn=1000.0],
  ['wrong token same network',r=>r.assetIn.id='mock-imposter-usdc'],
  ['wrong decimals',r=>r.assetOut.decimals=6],
  ['same nominal address different chain',r=>r.receiver.chain=a.chain],
  ['different recipient account',r=>r.receiver.fixtureId='mock-other'],
  ['unknown network',r=>r.sender.chain='eip155:1'],
  ['unapproved provider',r=>r.legs[0].provider='mock-unknown'],
  ['unapproved bridge lane',r=>r.legs[0].assetOut.id='mock-other'],
  ['cross-chain swap invalid',r=>r.legs[0].kind='swap'],
  ['same-chain bridge invalid',r=>{r.legs[0].assetOut=r.legs[0].assetIn;}],
  ['noncontiguous input token',r=>r.legs[1].assetIn.id='mock-other'],
  ['downstream input exceeds guaranteed amount',r=>r.legs[1].amountIn=980n],
  ['minimum above expected output',r=>r.legs[0].minOut=981n],
  ['empty route',r=>r.legs=[]],
  ['payment not implicitly routed through swap',r=>r.legs[1].kind='payment']
];
for (const [name,change] of cases) test(name,()=>{const {route,policy}=fixture();change(route);assert.throws(()=>evaluate(route,policy,now));});
const event=(type,id='mock-'+type)=>({environment:'synthetic',intent:'mock-order',type,id});
test('source finality is not destination completion',()=>{const s=applyPaperEvent(initialPaperState('mock-order'),event('source-finalized'));assert.equal(s.status,'awaiting-destination');assert.equal(s.applied,0);});
test('destination finality after source completes once',()=>{let s=initialPaperState('mock-order');s=applyPaperEvent(s,event('source-finalized'));s=applyPaperEvent(s,event('destination-finalized'));assert.equal(s.status,'paper-complete');assert.equal(s.applied,1);assert.equal(applyPaperEvent(s,event('destination-finalized')),s);});
test('out-of-order destination not paid',()=>assert.throws(()=>applyPaperEvent(initialPaperState('mock-order'),event('destination-finalized'))));
test('same intent but wrong event environment',()=>assert.throws(()=>applyPaperEvent(initialPaperState('mock-order'),{...event('source-finalized'),environment:'mainnet'})));
test('different intent is rejected',()=>assert.throws(()=>applyPaperEvent(initialPaperState('mock-order'),{...event('source-finalized'),intent:'mock-other'})));
test('timeout requires reconciliation, never automatic retry',()=>{const s=applyPaperEvent(initialPaperState('mock-order'),event('timeout'));assert.equal(s.status,'reconcile');assert.throws(()=>applyPaperEvent(s,event('destination-finalized')));});
test('failed remote execution needs reconciliation',()=>{let s=applyPaperEvent(initialPaperState('mock-order'),event('source-finalized'));s=applyPaperEvent(s,event('failed'));assert.equal(s.status,'reconcile');});
test('source reorg invalidates paper completion',()=>{let s=applyPaperEvent(initialPaperState('mock-order'),event('source-finalized'));s=applyPaperEvent(s,event('destination-finalized'));s=applyPaperEvent(s,event('source-reorg'));assert.equal(s.status,'reconcile');});
test('destination reorg requires investigation',()=>{let s=applyPaperEvent(initialPaperState('mock-order'),event('source-finalized'));s=applyPaperEvent(s,event('destination-finalized'));s=applyPaperEvent(s,event('destination-reorg'));assert.equal(s.status,'reconcile');});
test('different duplicate delivery id cannot complete second time',()=>{let s=applyPaperEvent(initialPaperState('mock-order'),event('source-finalized'));s=applyPaperEvent(s,event('destination-finalized'));assert.throws(()=>applyPaperEvent(s,event('destination-finalized','mock-new-id')));assert.equal(s.applied,1);});
test('conflicting duplicate event id is rejected',()=>{let s=applyPaperEvent(initialPaperState('mock-order'),event('source-finalized','mock-one'));assert.throws(()=>applyPaperEvent(s,event('destination-finalized','mock-one')),/conflicting event/);});
test('Stellar testnet swap fixture is a separate venue',()=>{
  const x={chain:'stellar:testnet',id:'mock-xlm',decimals:7};
  const y={chain:'stellar:testnet',id:'mock-usdc-stellar',decimals:7};
  const user={chain:x.chain,fixtureId:'mock-stellar-user'};
  const leg={kind:'swap',provider:'mock-xoxno',assetIn:x,assetOut:y,amountIn:1000n,amountOut:200n,minOut:195n};
  const route={environment:'synthetic',kind:'swap',observedAt:now-1000,expiresAt:now+1000,assetIn:x,assetOut:y,amountIn:1000n,minOut:195n,sender:user,receiver:user,legs:[leg]};
  const policy={assetIn:x,assetOut:y,amountIn:1000n,requiredMinOut:190n,sender:user,receiver:user,allowedLanes:[laneKey(leg.provider,leg.kind,x,y)]};
  assert.equal(evaluate(route,policy,now).executable,false);
  route.receiver.chain='mvx:T'; assert.throws(()=>evaluate(route,policy,now));
});
test('zero policy minimum rejected',()=>{const {route,policy}=fixture();policy.requiredMinOut=0n;assert.throws(()=>evaluate(route,policy,now));});
test('same ticker representations never inferred equivalent',()=>{const {route,policy}=fixture();route.assetIn={...route.assetIn,chain:'stellar:testnet',id:'mock-usdc-stellar',decimals:7};assert.throws(()=>evaluate(route,policy,now));});
