import { createHash } from 'node:crypto';

// Offline audit of one specifically pinned release; no network, quote, signer or oracle.
const POLICY=Object.freeze({
  address:'erd1qqqqqqqqqqqqqpgqeel2kumf0r8ffyhth7pqdujjat9nx0862jpsg2pqaq',
  owner:'erd1qqqqqqqqqqqqqpgqq66xk9gfr4esuhem3jru86wg5hvp33a62jps2fy57p',
  codeHash:'PT7gHWG9n6lGmLjk2NpHNsaAX/n9P/cL+xPjljMCvXk=',
  codeSha256:'c1cac2e7c2a5b92dc9c52396449be1f2613f8b9844f5e64813918387fe1c360d',
  first:'WEGLD-bd4d79', second:'USDC-c76f1f', firstDecimals:18, secondDecimals:6, shard:1,
});
const fixed=Object.freeze({executable:false,eligibleForOracle:false,publicQuote:false,independentFinality:false});
const fail=reason=>({status:'rejected',reason,...fixed});
const hex32=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const posInt=v=>Number.isSafeInteger(v)&&v>0;
const canonicalUnsigned=(b,max=16)=>{
  if(typeof b!=='string'||b.length>4*Math.ceil(max/3)||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(b)) throw Error('encoding');
  const bytes=Buffer.from(b,'base64');
  if(bytes.length>max||bytes.toString('base64')!==b||(bytes.length&&bytes[0]===0)) throw Error('encoding');
  return bytes.length?BigInt('0x'+bytes.toString('hex')):0n;
};
const exactToken=(o,id,decimals)=>o?.identifier===id&&o.decimals===decimals&&o.type==='FungibleESDT';
const sameBlock=(v,b)=>v?.nonce===b.nonce&&v.hash===b.hash&&v.rootHash===b.rootHash;
const vmValues=(v,b,count)=>{
  if(v?.code!=='successful'||!sameBlock(v.data?.blockInfo,b)||v.data?.data?.returnCode!=='ok') throw Error('block_bound_vm');
  const a=v.data.data.returnData;
  if(!Array.isArray(a)||a.length!==count) throw Error('abi_count');
  return a;
};
const ascii=id=>Buffer.from(id,'ascii').toString('base64');
export function inspectPinnedPoolEvidence(e,{now=Date.now()}={}){
  try {
    if(!posInt(now)||e?.config?.data?.config?.erd_chain_id!=='1') return fail('chain');
    if(!exactToken(e.first,POLICY.first,POLICY.firstDecimals)||!exactToken(e.second,POLICY.second,POLICY.secondDecimals)) return fail('asset');
    const final=e.shardStatus?.data?.status?.erd_highest_final_nonce;
    const b=e.gatewayBlock?.data?.block;
    if(e.shardStatus?.code!=='successful'||e.gatewayBlock?.code!=='successful'||!posInt(final)||!posInt(b?.nonce)||b.nonce>final||b.shard!==POLICY.shard||b.status!=='on-chain'||b.chainID!=='1'||!hex32(b.hash)) return fail('final_block');
    if(!posInt(b.timestampMs)||Math.floor(b.timestampMs/1000)!==b.timestamp||b.timestampMs>now||now-b.timestampMs>=60000) return fail('stale_block');
    // Both endpoints are official MultiversX services, not independent validator proofs.
    const a=e.apiBlock;
    if(a?.hash!==b.hash||a.nonce!==b.nonce||a.shard!==b.shard||a.timestampMs!==b.timestampMs||a.timestamp!==b.timestamp) return fail('block_disagreement');
    // Supernova separates header consensus and execution. Header N's root can refer to N−1.
    const carrier=e.executionBlock?.data?.block;
    if(e.executionBlock?.code!=='successful'||carrier?.nonce!==b.nonce+1||carrier.nonce>final||carrier.shard!==b.shard||carrier.chainID!=='1'||carrier.status!=='on-chain'||carrier.prevBlockHash!==b.hash||!hex32(carrier.hash)) return fail('execution_carrier');
    const er=carrier.lastExecutionResult;
    if(er?.headerHash!==b.hash||er.headerNonce!==b.nonce||er.headerRound!==b.round||er.headerEpoch!==b.epoch||!hex32(er.rootHash)||carrier.stateRootHash!==er.rootHash||!Array.isArray(carrier.executionResults)||carrier.executionResults.filter(x=>x.headerHash===b.hash&&x.headerNonce===b.nonce&&x.rootHash===er.rootHash).length!==1) return fail('execution_root');
    const bound={...b,rootHash:er.rootHash};
    const account=e.accountAtBlock?.data?.account;
    if(e.accountAtBlock?.code!=='successful'||!sameBlock(e.accountAtBlock.data?.blockInfo,bound)||account?.address!==POLICY.address||account.ownerAddress!==POLICY.owner||account.codeHash!==POLICY.codeHash) return fail('account');
    if(typeof account.code!=='string'||account.code.length!==68630||!/^[a-f0-9]+$/.test(account.code)||createHash('sha256').update(Buffer.from(account.code,'hex')).digest('hex')!==POLICY.codeSha256) return fail('unknown_bytecode');
    const v=e.views;
    if(vmValues(v?.first,bound,1)[0]!==ascii(POLICY.first)||vmValues(v?.second,bound,1)[0]!==ascii(POLICY.second)) return fail('pool_pair');
    const reserves=vmValues(v?.reserves,bound,3).map(x=>canonicalUnsigned(x));
    if(reserves.some(x=>x<=0n)) return fail('empty_reserve_or_supply');
    if(canonicalUnsigned(vmValues(v?.state,bound,1)[0],1)!==1n) return fail('pool_inactive');
    // Check decoded fee range only, not a fee quote or swap calculation.
    const fee=canonicalUnsigned(vmValues(v?.fee,bound,1)[0],8);
    if(fee>=100000n) return fail('fee_range');
    // No numeric market observations may escape; rights and independent proof remain separate.
    return {status:'gateway_block_consistent',chainId:'1',blockHash:b.hash,blockNonce:b.nonce,blockTimestampMs:b.timestampMs,bytecodeRelease:'v3.5.0-rc7',...fixed};
  } catch(err){return fail(['encoding','block_bound_vm','abi_count'].includes(err.message)?err.message:'invalid_evidence')}
}
