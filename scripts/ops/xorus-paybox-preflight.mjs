/** Operator-only read-only readiness diagnostic. No wallet or order API. */
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { interpretXorusAnalysisReport } from '../../packages/core/src/xorusAnalysisContract.mjs'

const AGE_MS=15*60*1000
const validCount=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
export function inspectReadiness(board, report=null, now=Date.now()) {
  if(!Number.isFinite(now)) throw new Error('invalid_clock')
  const cut=board?.crosscut
  const t=typeof board?.ts==='string'?Date.parse(board.ts):NaN
  const valid=board?.engine==='xorus'&&board?.snapshot_kind==='static_paper_snapshot'&&
    board?.live_trading===false&&board?.live_locked===true&&cut?.executable===false&&
    cut?.live_trading===false&&cut?.signals_defined===120&&
    validCount(cut?.signals_fed,120)&&validCount(cut?.families_fed,12)&&Number.isFinite(t)&&t<=now
  const current=report===null?null:interpretXorusAnalysisReport(report,now)
  const observed=Boolean(current&&!current.stale&&current.collection?.state==='observed')
  return {
    checked_at:new Date(now).toISOString(),
    historical_board:valid?{timestamp:board.ts,age_minutes:Math.floor((now-t)/60000),
      stale:now-t>=AGE_MS,signals_defined:120,signals_fed:cut.signals_fed,
      families_fed:cut.families_fed,quorum_met:cut.signals_fed>=12&&cut.families_fed>=3,
      usable_for_execution:false}:null,
    analysis_report:current?{generated_at:current.generatedAt,source_ts:current.sourceTs,
      stale:current.stale,observed,signals_analyzed:current.signalsAnalyzed,
      families_analyzed:current.familiesAnalyzed,
      independently_verified_signals:current.independentlyVerifiedSignals}:null,
    blockers:[
      ...(!valid||now-t>=AGE_MS?['historical_board_missing_or_stale']:[]),
      ...(!observed?['fresh_analysis_not_verified']:[]),
      'independent_source_quorum_not_demonstrated','commercial_data_rights_unverified',
      'strategy_profitability_not_demonstrated','paybox_owner_control_not_verified',
      'provider_permissions_not_verified','release_and_runtime_not_verified'
    ],
    wallet_linked:false, funds_verified:false, signing_authorized:false,
    executable:false,live_trading:false,trade_authorized:false,
    decision:'ABSTAIN',status:'NO_GO'
  }
}
function readLocal(file){
  const raw=readFileSync(file)
  if(raw.length>2_000_000) throw new Error('input_too_large')
  return JSON.parse(raw.toString('utf8'))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const args=process.argv.slice(2)
    if(args.length>1) throw new Error('usage')
    const board=readLocal(new URL('../../apps/frontend/public/data/xorus_board.json',import.meta.url))
    const report=args.length?readLocal(args[0]):null
    console.log(JSON.stringify(inspectReadiness(board,report),null,2))
  }catch{
    console.error('xorus_preflight_input_unavailable')
    process.exitCode=1
  }
}
