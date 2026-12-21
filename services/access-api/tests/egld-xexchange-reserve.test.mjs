import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectXExchangePool} from '../src/egld-xexchange-reserve.mjs';
import {evaluateEGLDObservations,XEXCHANGE_POOL} from '../src/egld-observation-oracle.mjs';
const a=Buffer.from('USDC-c76f1f').toString('base64'),b=Buffer.from('WEGLD-bd4d79').toString('base64');
const n=v=>Buffer.from([v]).toString('base64');
const fake=(first=a,second=b)=>async(url,opts)=>{
 assert.equal(url,'https://gateway.multiversx.com/vm-values/query');
 const body=JSON.parse(opts.body);
 assert.deepEqual(Object.keys(body),['scAddress','funcName','args']);
 assert.equal(body.scAddress,XEXCHANGE_POOL.address);
 const out={getFirstTokenId:[first],getSecondTokenId:[second],getReservesAndTotalSupply:[n(10),n(20),n(1)]};
 return Response.json({code:'successful',data:{data:{returnCode:'ok',returnData:out[body.funcName]}}});
};
test('reads fixed public views and associates balances by token ID, not response order',async()=>{
 const p=await inspectXExchangePool({fetchImpl:fake(),now:()=>2000});
 assert.equal(p.status,'diagnostic');assert.equal(p.base.reserveAtomic,'20');assert.equal(p.quote.reserveAtomic,'10');
 assert.equal(p.finalized,false);
 assert.equal(evaluateEGLDObservations([p],{now:2000}).status,'unavailable');
});
test('refuses another token, duplicate token, and network error',async()=>{
 for(const impl of [fake(b,b),fake(Buffer.from('NOT-USDC').toString('base64'),b),async()=>new Response('',{status:503})])
  assert.equal((await inspectXExchangePool({fetchImpl:impl})).status,'unavailable');
});
