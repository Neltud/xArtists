import test from 'node:test';
import assert from 'node:assert/strict';
import {cmcBoardAsset,createCmcBoards} from '../public/game/city-cmc-panels.mjs';
const delay=()=>new Promise(r=>setImmediate(r));
test('maps selected displays to the named asset; no TRO, wrapped-token or native-price substitution',()=>{
 assert.equal(cmcBoardAsset({id:'analytics'}),'BTC');
 assert.equal(cmcBoardAsset({id:'tro-crosschain'}),'ETH');
 assert.equal(cmcBoardAsset({id:'liquidity'}),'EGLD');
 assert.equal(cmcBoardAsset({id:'tro'}),null);
 assert.equal(cmcBoardAsset({id:'constructor'}),null);
});
test('only fresh fixed-size raster panels are accepted, and age-out closes the bitmap',async()=>{
 let time=Date.parse('2026-12-21T12:41:00Z'),closed=false,count=0;
 const stamp=time+240_000;
 const renderer=createCmcBoards({now:()=>time,visible:()=>true,decode:async()=>({width:512,height:256,close(){closed=true}}),
  request:async(url,opts)=>{count++;assert.match(url,/xartists-access-api\.onrender\.com\/v1\/public\/market-display\/BTC\.png$/);assert.equal(opts.credentials,'omit');
   return new Response('png',{headers:{'Content-Type':'image/png','X-Panel-Expires':String(stamp)}});}});
 renderer.warm('BTC');renderer.warm('BTC');await delay();
 assert.equal(count,1);assert.equal(renderer.peek('BTC').expiresAt,stamp);
 time=stamp;assert.equal(renderer.peek('BTC'),null);assert(closed);
});
