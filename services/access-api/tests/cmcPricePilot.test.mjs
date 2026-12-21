import test from 'node:test';
import assert from 'node:assert/strict';
import {AGE_MS,REFRESH_MS,createCmcPricePilot,parseCoinMarketCapQuotes} from '../src/cmcPricePilot.mjs';
import {renderPricePanel} from '../src/render-price-panel.mjs';

const at=Date.parse('2026-12-21T12:41:00Z'),origin='https://xartists.art';
const approved={CMC_DISPLAY_ENABLED:'1',CMC_DISPLAY_PRODUCT:'xartists.art',CMC_PRO_API_KEY:'synthetic-provider-key'};
const fixture=t=>({status:{error_code:0},data:[['BTC',1,78921.10],['ETH',1027,2345.67],['EGLD',6892,3.8]].map(([symbol,id,price])=>({symbol,id,quote:[{symbol:'EUR',price,last_updated:new Date(t).toISOString()}]}))});
test('only registered EUR assets at the provider observation time pass',()=>{
 const rows=parseCoinMarketCapQuotes(fixture(at),at);
 assert.deepEqual([...rows.keys()],['BTC','ETH','EGLD']);
 assert.equal(rows.get('BTC').observedAt,at);
 assert.equal(parseCoinMarketCapQuotes(fixture(at-AGE_MS),at).size,0);
 assert.equal(parseCoinMarketCapQuotes(fixture(at+1),at).size,0);
 assert.equal(parseCoinMarketCapQuotes({ ...fixture(at),data:[{...fixture(at).data[0],id:2}] },at).size,0);
 const usd=fixture(at);usd.data[0].quote[0].symbol='USD';
 assert.equal(parseCoinMarketCapQuotes(usd,at).has('BTC'),false);
});
test('closed without the exact product approval and origin; batches three boards once in four minutes',async()=>{
 const env={...approved,CMC_DISPLAY_ENABLED:'0'};let t=at,calls=0;
 const read=createCmcPricePilot({env,now:()=>t,render:renderPricePanel,fetchImpl:async(url,options)=>{
  calls++;const u=new URL(url);assert.equal(u.origin,'https://pro-api.coinmarketcap.com');
  assert.equal(u.searchParams.get('id'),'1,1027,6892');assert.equal(u.searchParams.get('convert'),'EUR');
  assert.equal(options.headers['X-CMC_PRO_API_KEY'],env.CMC_PRO_API_KEY);assert.equal(options.redirect,'error');
  return Response.json(fixture(at));
 }});
 assert.equal((await read({origin,symbol:'BTC'})).status,404);
 env.CMC_DISPLAY_ENABLED='1';
 assert.equal((await read({origin:'https://other.invalid',symbol:'BTC'})).status,404);
 assert.equal((await read({origin,symbol:'x'})).status,404);
 assert.equal(calls,0);
 const panels=await Promise.all(['BTC','ETH','EGLD'].map(symbol=>read({origin,symbol})));
 assert(panels.every(p=>p.status===200&&p.body.readUInt32BE(0)===0x89504e47));
 assert(!panels[0].body.includes(env.CMC_PRO_API_KEY));
 assert.equal(calls,1);
 t+=REFRESH_MS-1;assert.equal((await read({origin,symbol:'EGLD'})).status,200);assert.equal(calls,1);
 t=at+AGE_MS;assert.equal((await read({origin,symbol:'BTC'})).status,404);assert.equal(calls,2);
});
test('upstream errors never leave a board pretending to be fresh after an unsuccessful refresh',async()=>{
 let t=at,n=0;
 const read=createCmcPricePilot({env:approved,render:renderPricePanel,now:()=>t,
  fetchImpl:async()=>++n===1?Response.json(fixture(at)):new Response('',{status:429})});
 assert.equal((await read({origin,symbol:'ETH'})).status,200);
 t=at+REFRESH_MS;assert.equal((await read({origin,symbol:'ETH'})).status,404);
 assert.equal((await read({origin,symbol:'ETH'})).status,404);assert.equal(n,2);
});
