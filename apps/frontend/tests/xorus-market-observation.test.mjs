import {test} from 'node:test'
import assert from 'node:assert/strict'
import {summarizeCrypto,parseLatestMvxBlock} from '../src/lib/xorusMarketObservation.mjs'
const now=Date.parse('2026-12-02T19:43:00Z')
const row=(symbol,change24h,at=now)=>({group:'crypto',symbol,usd:10,change24h,at})
test('market breadth counts only fresh distinct crypto prices, not tokenized gold',()=>{
  assert.deepEqual(summarizeCrypto([row('BTC',-1),row('ETH',1),row('EGLD',0),row('BTC',-1),row('PAXG',9),row('SOL',2,now-900001),row('TAO',3,now+6000),row('XRP',NaN)],now),{count:3,up:1,down:1,flat:1,oldestAt:now})
  assert.equal(summarizeCrypto([row('BTC',1),row('ETH',-1)],now),null)
})
test('metachain source time is never replaced with collection time',()=>{
  const b={nonce:123,shard:4294967295,hash:'a'.repeat(64),timestamp:now/1000-60}
  assert.deepEqual(parseLatestMvxBlock([b],now),{nonce:123,hash:b.hash,at:now-60000})
  for(const x of [{...b,timestamp:b.timestamp-61},{...b,timestamp:now/1000+6},{...b,shard:0},{...b,hash:'invalid'},{...b,nonce:0},{...b,timestamp:String(b.timestamp)}]){
    assert.equal(parseLatestMvxBlock([x],now),null)
  }
  assert.equal(parseLatestMvxBlock([],now),null)
  assert.equal(parseLatestMvxBlock([b,b],now),null)
})
