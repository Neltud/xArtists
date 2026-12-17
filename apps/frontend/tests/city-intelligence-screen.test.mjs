import test from 'node:test';
import assert from 'node:assert/strict';
import {marketSymbol,drawMarketPanel,collectMarkets} from '../public/game/city-market.mjs';
import {facadeScreen,interiorScreen} from '../public/game/city-market-screen.mjs';

test('LIA uses a physical intelligence screen without changing other markets',()=>{
 const b={id:'lia',x:10,z:20,height:30,w:12,depth:10};
 assert.equal(marketSymbol(b),'LIA');
 assert.equal(marketSymbol({id:'trading'}),'MEX');
 assert.ok(facadeScreen(b).z>25);
 assert.ok(interiorScreen(b,{height:5,depth:8}).y>3);
});
test('offline intelligence screen never renders fabricated market prices',async()=>{
 const labels=[];
 const ctx={save(){},restore(){},translate(){},fillRect(){},strokeRect(){},fillText(s){labels.push(s)}};
 drawMarketPanel(ctx,null,'LIA',0,0,512,256);
 assert.ok(labels.includes('SOLANA  /  MULTIVERSX'));
 assert.ok(labels.includes('Flux privé non connecté'));
 assert.ok(labels.some(s=>s.includes('LIVE OFF')));
 assert.ok(!labels.some(s=>s.includes('$')));
 const rows=await collectMarkets(()=>{throw Error('unexpected network')},['LIA']);
 assert.deepEqual(rows,{});
});
