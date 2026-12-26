import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectPinnedPoolEvidence } from './pool-evidence.mjs';

const dir=process.env.XARTISTS_PRIVATE_POOL_CAPTURE_DIR;
const H='a'.repeat(64), R='b'.repeat(64), C='c'.repeat(64), NOW=100000;
const b={hash:H,nonce:11,round:12,epoch:1,shard:1,chainID:'1',status:'on-chain',timestampMs:NOW-1000,timestamp:99};
const er={headerHash:H,headerNonce:11,headerRound:12,headerEpoch:1,rootHash:R};
function fixture(){
 return {config:{data:{config:{erd_chain_id:'1'}}},
  first:{identifier:'WEGLD-bd4d79',decimals:18,type:'FungibleESDT'},second:{identifier:'USDC-c76f1f',decimals:6,type:'FungibleESDT'},
  shardStatus:{code:'successful',data:{status:{erd_highest_final_nonce:12}}},
  gatewayBlock:{code:'successful',data:{block:{...b}}},
  apiBlock:{...b},
  executionBlock:{code:'successful',data:{block:{nonce:12,hash:C,prevBlockHash:H,chainID:'1',status:'on-chain',shard:1,stateRootHash:R,lastExecutionResult:{...er},executionResults:[{...er}]}}}
 };
}
function reject(mutate,reason){const e=fixture();mutate(e);assert.deepEqual(inspectPinnedPoolEvidence(e,{now:NOW}),{status:'rejected',reason,executable:false,eligibleForOracle:false,publicQuote:false,independentFinality:false})}
for(const [name,mutate,reason] of [
 ['wrong chain',e=>e.config.data.config.erd_chain_id='T','chain'],
 ['wrong asset',e=>e.second.identifier='USDC-fake','asset'],
 ['wrong decimals',e=>e.first.decimals=6,'asset'],
 ['not fungible',e=>e.first.type='NonFungibleESDT','asset'],
 ['missing finalized block',e=>e.shardStatus.data.status.erd_highest_final_nonce=10,'final_block'],
 ['unknown shard',e=>e.gatewayBlock.data.block.shard=2,'final_block'],
 ['header chain disagreement',e=>e.gatewayBlock.data.block.chainID='T','final_block'],
 ['old block',e=>{e.gatewayBlock.data.block.timestampMs=40000;e.gatewayBlock.data.block.timestamp=40},'stale_block'],
 ['future block',e=>e.gatewayBlock.data.block.timestampMs=NOW+1,'stale_block'],
 ['nonfinite timestamp',e=>e.gatewayBlock.data.block.timestampMs=Infinity,'stale_block'],
 ['second service mismatch',e=>e.apiBlock.hash=C,'block_disagreement'],
 ['execution carrier nonfinal',e=>e.shardStatus.data.status.erd_highest_final_nonce=11,'execution_carrier'],
 ['execution carrier disconnected',e=>e.executionBlock.data.block.prevBlockHash=C,'execution_carrier'],
 ['incorrect execution root',e=>e.executionBlock.data.block.lastExecutionResult.rootHash=C,'execution_root'],
 ['missing execution result',e=>e.executionBlock.data.block.executionResults=[],'execution_root'],
 ['wrong execution header',e=>e.executionBlock.data.block.lastExecutionResult.headerHash=C,'execution_root'],
 ['missing account',()=>{},'account'],
]) test(name,()=>reject(mutate,reason));

// Optional private diagnostic replay. Raw provider observations and third-party WASM
// are deliberately not committed here. Test clock fixed to historical capture, not today's freshness.
function loadCapture(){
 const get=n=>JSON.parse(readFileSync(dir+'/'+n+'.json','utf8'));
 return {config:get('chain'),first:get('base'),second:get('quote'),shardStatus:get('shard-status-after'),
 gatewayBlock:get('shard-block'),apiBlock:get('api-block'),executionBlock:get('execution-block'),
 accountAtBlock:get('account-at-block'),views:{first:get('getFirstTokenId'),second:get('getSecondTokenId'),reserves:get('getReservesAndTotalSupply'),fee:get('getTotalFeePercent'),state:get('getState')}};
}
test('real capture checks code, ABI shape, execution root and exact asset IDs; no quote leaks',{skip:!dir},()=>{
 const e=loadCapture(), now=e.gatewayBlock.data.block.timestampMs+3000;
 const r=inspectPinnedPoolEvidence(e,{now});
 assert.equal(r.status,'gateway_block_consistent'); for(const k of ['executable','eligibleForOracle','publicQuote','independentFinality']) assert.equal(r[k],false);
 assert.deepEqual(Object.keys(r).sort(),['status','chainId','blockHash','blockNonce','blockTimestampMs','bytecodeRelease','executable','eligibleForOracle','publicQuote','independentFinality'].sort());
 const cases=[
  [x=>x.accountAtBlock.data.account.code='f'+x.accountAtBlock.data.account.code.slice(1),'unknown_bytecode'],
  [x=>x.views.first.data.blockInfo.rootHash=H,'block_bound_vm'],
  [x=>x.views.first.data.data.returnData=['ZmFrZQ=='],'pool_pair'],
  [x=>x.views.reserves.data.data.returnData[0]='AAE=','encoding'],
  [x=>x.views.reserves.data.data.returnData[0]='','empty_reserve_or_supply'],
  [x=>x.views.reserves.data.data.returnData.pop(),'abi_count'],
  [x=>x.views.state.data.data.returnData=['Ag=='],'pool_inactive'],
  [x=>x.views.fee.data.data.returnData=['/w==/w=='],'encoding'],
 ];
 for(const [mutate,reason] of cases){const x=structuredClone(e);mutate(x);assert.equal(inspectPinnedPoolEvidence(x,{now}).reason,reason)}
 assert.equal(inspectPinnedPoolEvidence(e,{now:now+60000}).reason,'stale_block');
});
