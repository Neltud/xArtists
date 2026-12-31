import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluatePulse} from '../src/lib/xorusPulseForecast.mjs';
function fixture(n=120){const candles=Array.from({length:n},(_,i)=>({date:new Date(Date.UTC(2025,0,1)+i*86400000).toISOString().slice(0,10),close:100*Math.exp(i*.001+Math.sin(i/4)*.03),quoteVolume:1000+100*Math.sin(i/5)}));return {asset:'EGLD',quote:'USDT',sources:[{id:'synthetic-a',candles},{id:'synthetic-b',candles:candles.map(c=>({...c,close:c.close*1.001}))}]}}
const now=Date.UTC(2025,4,1);
test('walk-forward forecasts and hard locks',()=>{const r=evaluatePulse(fixture(),now);assert.equal(r.ok,true);assert.equal(r.horizons[3].backtest.n,60);assert.equal(r.verdict,'ABSTAIN');assert.equal(r.commercialEnabled,false);assert.equal(r.executable,false);assert.equal(r.independenceVerified,false);for(const h of r.horizons){assert.ok(h.low<=h.center&&h.center<=h.high);assert.ok(h.backtest.coverage>=0&&h.backtest.coverage<=1)}});
test('rejects duplicate markets and inconsistent prices',()=>{let d=fixture();d.sources[1].id=' SYNTHETIC-A ';assert.equal(evaluatePulse(d,now).ok,false);d=fixture();d.sources[1].candles[5].close*=2;assert.equal(evaluatePulse(d,now).reason,'cross_market_gap_above_2_percent')});
test('rejects incomplete future, invalid volumes and missing days',()=>{assert.equal(evaluatePulse(fixture(),Date.UTC(2025,0,4)).ok,false);let d=fixture();d.sources[0].candles[5].quoteVolume=0;assert.equal(evaluatePulse(d,now).ok,false);d=fixture();for(const s of d.sources)s.candles.splice(5,1);assert.equal(evaluatePulse(d,now).reason,'unclosed_future_or_missing_day')});
test('later observations do not alter earlier forecasts',()=>{const d=fixture();const first=evaluatePulse(d,now);const longer=fixture(121);longer.sources.forEach((s,i)=>s.candles[120].close*=1.8);const earlier={...longer,sources:longer.sources.map(s=>({...s,candles:s.candles.slice(0,120)}))};assert.deepEqual(evaluatePulse(earlier,now),first)});
test('old histories are explicitly stale',()=>{assert.equal(evaluatePulse(fixture(),Date.UTC(2025,5,1)).stale,true)});
test('finite source values cannot produce infinite, NaN or zero price scenarios',()=>{
 const d=fixture(90);for(const source of d.sources)for(let i=0;i<source.candles.length;i++){
   source.candles[i].close=i%2?1e14:Number.MIN_VALUE;
   source.candles[i].quoteVolume=i%2?1e14:Number.MIN_VALUE;
 }
 const r=evaluatePulse(d,Date.UTC(2025,3,2));assert.deepEqual(r,{ok:false,reason:'non_finite_model_output',verdict:'ABSTAIN',commercialEnabled:false,executable:false});
});
test('extreme volume ratios fail closed even with constant finite prices',()=>{
 const d=fixture(90);for(const source of d.sources)for(let i=0;i<source.candles.length;i++){
   source.candles[i].close=100;
   source.candles[i].quoteVolume=i>=83?1e14:Number.MIN_VALUE;
 }
 const r=evaluatePulse(d,Date.UTC(2025,3,2));assert.equal(r.ok,false);assert.equal(r.reason,'non_finite_model_output');assert.equal(r.executable,false);
});
test('constant finite histories remain usable as local scenarios',()=>{
 const d=fixture(90);for(const source of d.sources)for(const candle of source.candles){candle.close=100;candle.quoteVolume=1000;}
 const r=evaluatePulse(d,Date.UTC(2025,3,2));assert.equal(r.ok,true);assert.equal(r.verdict,'ABSTAIN');
 for(const h of r.horizons){assert.equal(h.low,h.center);assert.equal(h.center,h.high);assert.equal(h.backtest.coverage,1);}
});
