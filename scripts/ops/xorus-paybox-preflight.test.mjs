import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectReadiness } from './xorus-paybox-preflight.mjs'
const now=Date.parse('2026-12-16T21:10:00Z')
const board={engine:'xorus',snapshot_kind:'static_paper_snapshot',ts:'2026-11-11T17:40:00Z',
  live_trading:false,live_locked:true,crosscut:{signals_defined:120,signals_fed:9,families_fed:4,
  executable:false,live_trading:false}}
test('historical coverage is not fresh or executable',()=>{
 const r=inspectReadiness(board,null,now)
 assert.equal(r.historical_board.signals_fed,9)
 assert.equal(r.historical_board.stale,true)
 assert.equal(r.historical_board.quorum_met,false)
 assert.equal(r.status,'NO_GO')
})
test('untrusted flags cannot unlock wallet or execution',()=>{
 const forged={...board,ts:new Date(now).toISOString(),wallet_linked:true,
   crosscut:{...board.crosscut,signals_fed:120}}
 const r=inspectReadiness(forged,{executable:true,trade_authorized:true},now)
 assert.equal(r.historical_board.quorum_met,true)
 assert.equal(r.analysis_report,null)
 assert.equal(r.wallet_linked,false)
 assert.equal(r.trade_authorized,false)
})
test('rejects future and malformed board',()=>{
 for(const b of [null,{...board,ts:new Date(now+1000).toISOString()},{...board,live_trading:true}]){
  assert.equal(inspectReadiness(b,null,now).historical_board,null)
 }
})
