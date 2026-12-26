// Isolated synthetic fee evidence comparison. No network, wallets, routes,
// signatures, transactions, FX conversion or provider verification.
// This does not replace the route/settlement validator in #876.
const FIXTURE_NETWORKS = new Set(['mvx:T','eip155:43113','eip155:11155111','solana:devnet','bitcoin:regtest','stellar:testnet']);
const FEE_KINDS = ['network','venue','bridge','service'];
const MAX_AGE_MS = 15_000;
const MAX_TTL_MS = 60_000;
const MAX_SKEW_MS = 5_000;
const validId = value => typeof value === 'string' && /^mock-[a-z0-9-]{1,60}$/.test(value);
class FixtureError extends Error {}
const requireTrue = (ok,reason) => {if(!ok)throw new FixtureError(reason);};
function atoms(value,positive=false) {
  requireTrue(typeof value==='string' && /^(0|[1-9][0-9]{0,79})$/.test(value),'invalid_atoms');
  const n=BigInt(value); requireTrue(!positive||n>0n,'zero_amount'); return n;
}
function identity(asset) {
  requireTrue(asset&&FIXTURE_NETWORKS.has(asset.chain)&&validId(asset.id)&&
    Number.isInteger(asset.decimals)&&asset.decimals>=0&&asset.decimals<=18,'invalid_fixture_asset');
  return JSON.stringify([asset.chain,asset.id,asset.decimals]);
}
function account(a,chain) {
  requireTrue(a&&a.chain===chain&&validId(a.fixtureId),'invalid_fixture_account');
  return JSON.stringify([a.chain,a.fixtureId]);
}
function readSummary(q,now) {
  requireTrue(q&&q.environment==='synthetic'&&q.kind==='swap'&&
    q.routeAssessment==='paper-valid'&&q.executable===false,'not_isolated_paper_fixture');
  requireTrue(validId(q.quoteId)&&validId(q.sourceId),'invalid_fixture_quote_id');
  requireTrue(['atomic','async'].includes(q.settlementMode),'unknown_settlement_mode');
  requireTrue(Number.isSafeInteger(q.observedAt)&&q.observedAt>=0&&q.observedAt<=now&&now-q.observedAt<=MAX_AGE_MS,'stale_or_future_quote');
  requireTrue(Number.isSafeInteger(q.expiresAt)&&q.expiresAt>now&&q.expiresAt-q.observedAt<=MAX_TTL_MS,'invalid_expiry');
  const input=identity(q.assetIn),output=identity(q.assetOut);
  const sender=account(q.sender,q.assetIn.chain),receiver=account(q.receiver,q.assetOut.chain);
  requireTrue(input!==output,'same_exact_asset');
  requireTrue(q.settlementMode!=='atomic'||q.assetIn.chain===q.assetOut.chain,'atomic_cross_chain');
  const inputAmount=atoms(q.amountInAtomic,true),minimum=atoms(q.minimumOutAtomic,true);
  // Embedded fees are accounted for in the declared input/minimum. Only a
  // separately debited fee in exactly the output denomination can be netted.
  // Fees denominated in other assets remain an explicit vector, never priced.
  requireTrue(q.minimumIncludesEmbeddedFees===true&&q.feeCoverage==='declared_all_ceilings','fee_basis_unknown');
  requireTrue(Array.isArray(q.fees)&&q.fees.length>=FEE_KINDS.length&&q.fees.length<=32,'fee_coverage_unknown');
  const seen=new Set(),kinds=new Set(),external=new Map();let outputDebit=0n;
  for(const f of q.fees){
    requireTrue(f&&validId(f.id)&&!seen.has(f.id)&&FEE_KINDS.includes(f.kind),'invalid_or_duplicate_fee');
    seen.add(f.id);kinds.add(f.kind);
    const asset=identity(f.asset),amount=atoms(f.maxAtomic);
    requireTrue(['embedded','external'].includes(f.treatment),'fee_treatment_unknown');
    if(f.kind==='bridge'&&q.settlementMode==='atomic')requireTrue(amount===0n,'bridge_fee_on_atomic');
    if(f.treatment==='external'){
      if(asset===output)outputDebit+=amount;
      else if(amount>0n)external.set(asset,(external.get(asset)||0n)+amount);
    }
  }
  requireTrue(FEE_KINDS.every(k=>kinds.has(k)),'fee_category_unknown');
  requireTrue(outputDebit<minimum,'external_debit_exhausts_minimum');
  const vector=[...external.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([asset,max])=>({asset:JSON.parse(asset),maxAtomic:max.toString()}));
  return {quoteId:q.quoteId,sourceId:q.sourceId,observedAt:q.observedAt,expiresAt:q.expiresAt,
    settlementMode:q.settlementMode,terms:JSON.stringify([input,output,inputAmount.toString(),sender,receiver]),
    declaredMinimumAtomic:minimum.toString(),externalOutputDebitAtomic:outputDebit.toString(),
    conservativeOutputEquivalentAtomic:(minimum-outputDebit).toString(),otherExternalFees:vector};
}
const base=Object.freeze({environment:'synthetic',mode:'cost_evidence_only',executionAuthorized:false,executable:false,provenanceAttested:false,quoteRankIsRiskRank:false});
export function compareSyntheticFeeEvidence(quotes,now) {
  try {
    requireTrue(Number.isSafeInteger(now)&&now>=0&&Array.isArray(quotes)&&quotes.length>=2&&quotes.length<=8,'invalid_batch');
    const rows=quotes.map(q=>readSummary(q,now));
    requireTrue(new Set(rows.map(r=>r.quoteId)).size===rows.length,'duplicate_quote_id');
    requireTrue(new Set(rows.map(r=>r.terms)).size===1,'different_intent');
    const observations=rows.map(r=>r.observedAt);
    requireTrue(Math.max(...observations)-Math.min(...observations)<=MAX_SKEW_MS,'incoherent_observation_time');
    const publicRows=rows.map(({terms,...r})=>r);
    if(new Set(rows.map(r=>r.settlementMode)).size!==1)
      return {...base,status:'incomparable',reason:'different_settlement_semantics',rows:publicRows,orderedByCostOnly:null};
    if(new Set(rows.map(r=>JSON.stringify(r.otherExternalFees))).size!==1)
      return {...base,status:'incomparable',reason:'different_external_fee_vectors',rows:publicRows,orderedByCostOnly:null};
    // Same exact intent, mode and other-asset max-debit vector only. Ordering
    // compares synthetic numbers, without selecting or recommending a route.
    const groups=new Map();
    for(const r of rows){
      const ids=groups.get(r.conservativeOutputEquivalentAtomic)||[];
      ids.push(r.quoteId);groups.set(r.conservativeOutputEquivalentAtomic,ids);
    }
    const orderedByCostOnly=[...groups].sort(([a],[b])=>BigInt(a)>BigInt(b)?-1:BigInt(a)<BigInt(b)?1:0)
      .map(([conservativeOutputEquivalentAtomic,ids])=>({conservativeOutputEquivalentAtomic,quoteIds:ids.sort()}));
    return {...base,status:'cost-comparable',reason:null,rows:publicRows,orderedByCostOnly};
  }catch(error){
    return {...base,status:'unavailable',reason:error instanceof FixtureError?error.message:'invalid_fixture',rows:[],orderedByCostOnly:null};
  }
}
