import test from 'node:test'
import assert from 'node:assert/strict'
import {parseResearchReport} from '../src/components/intelligence/researchReport.mjs'
function fixture(){
 const start=1790000000000, stage={capital_initial:121,capital_final:120,return_pct:(120/121-1)*100,
  trade_count:1,wins:0,funding_pnl:0,fees:.1,close_mark_drawdown_pct:1,journal:[{simulated:true,net_pnl:-1}]}
 return {source:'Binance Futures BTCUSDT',decision:'ABSTAIN',executable:false,live_trading:false,
  funding_enabled:false,commercial_admission:'ABSTAIN',license_status:'unverified',bar_count:100,
  funding_count:3,first_ms:start,last_ms:start+99*900000,split_ms:start+70*900000,
  results:Object.fromEntries(['breakout','fade','mom'].map(m=>[m,Object.fromEntries(['train','test','stress'].map(s=>[s,structuredClone(stage)]))]))}
}
test('reads only a reconciled local simulated report',()=>{
 const r=parseResearchReport(JSON.stringify(fixture()))
 assert.equal(r.results.length,3);assert.equal(r.results[0].stages[0].capitalFinal,120)
 assert.equal(Object.hasOwn(r.results[0].stages[0],'journal'),false)
})
test('rejects live, malformed or inconsistent reports',()=>{
 for(const patch of [{executable:true},{live_trading:true},{commercial_admission:'ALLOW'},{bar_count:101}]){
  assert.throws(()=>parseResearchReport(JSON.stringify({...fixture(),...patch})))
 }
 const f=fixture();f.results.mom.test.journal[0].net_pnl=2
 assert.throws(()=>parseResearchReport(JSON.stringify(f)))
 assert.throws(()=>parseResearchReport('x'.repeat(5000001)))
})
