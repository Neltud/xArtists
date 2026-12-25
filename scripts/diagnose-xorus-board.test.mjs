import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diagnoseBoards} from './diagnose-xorus-board.mjs'
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
const xorus=read('../apps/frontend/public/data/xorus_board.json')
const chorus=read('../apps/frontend/public/data/chorus_board.json')
const report=read('../tests/fixtures/xorus_analysis_collected.json')

test('legacy alias matches static archive, never establishes freshness',()=>{
  const result=diagnoseBoards(xorus,chorus,null,Date.parse('2026-12-24T13:00:00Z'))
  assert.equal(result.archive_match,true)
  assert.equal(result.archive.xorus.state,'stale')
  assert.equal(result.archive.xorus.source_ts,'2026-11-11T17:40:00Z')
  assert.equal(result.archive.chorus.reported_signals,9)
  assert.equal(result.authenticated_board_publisher_attested,false)
  assert.equal(result.freshness_gate,'BLOCKED_NO_ATTESTED_PUBLISHER')
  assert.equal(result.executable,false)
})
test('observed report is independent of archive, not evidence of board publisher',()=>{
  const now=Date.parse(report.generated_at)
  const result=diagnoseBoards(xorus,chorus,{ok:true,report},now)
  assert.equal(result.report.state,'observed')
  assert.equal(result.report.analyzed_indicators,6)
  assert.equal(result.report.source_ts,report.source_ts)
  assert.equal(result.report.independently_verified_signals,0)
  assert.equal(result.archive.xorus.source_ts,xorus.ts)
  assert.equal(result.freshness_gate,'BLOCKED_NO_ATTESTED_PUBLISHER')
})
test('different counts or malformed flags cannot certify archive compatibility',()=>{
  assert.equal(diagnoseBoards(xorus,{...chorus,crosscut:{...chorus.crosscut,signals_fed:10}}).archive_match,false)
  const result=diagnoseBoards({...xorus,live_trading:true},chorus,{ok:true,report:{...report,commercial_enabled:true}})
  assert.equal(result.archive.xorus.state,'unavailable')
  assert.equal(result.report,null)
  assert.equal(result.executable,false)
})
