/** Offline diagnostic for #347. Local JSON only; never collects or publishes. */
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {interpretXorusSnapshot} from '../apps/frontend/src/lib/xorusDecisionReadout.mjs'
import {interpretXorusAnalysisReport} from '../packages/core/src/xorusAnalysisContract.mjs'

const MAX_BYTES=1_000_000
function readLocal(path){
  if(!statSync(path).isFile()||statSync(path).size>MAX_BYTES)throw new Error('invalid_file')
  const bytes=readFileSync(path)
  if(bytes.length>MAX_BYTES)throw new Error('invalid_file')
  return {value:JSON.parse(bytes.toString('utf8')),sha256:createHash('sha256').update(bytes).digest('hex')}
}

export function diagnoseBoards(xorus,chorus,reportEnvelope=null,now=Date.now()){
  const x=interpretXorusSnapshot(xorus,now)
  // Legacy compatibility snapshot has no snapshot_kind. Normalize only here,
  // and do not infer missing timestamps, numbers or safety flags.
  const c=interpretXorusSnapshot(chorus?.engine==='chorus'
    ? {...chorus,engine:'xorus',snapshot_kind:'static_paper_snapshot'}
    : null,now)
  const archiveMatch=x.state!=='unavailable'&&c.state!=='unavailable'&&
    x.sourceTs===c.sourceTs&&x.signalsReported===c.signalsReported&&
    x.familiesReported===c.familiesReported&&x.reportedStance===c.reportedStance
  const report=reportEnvelope?.ok===true&&reportEnvelope.report?.schema==='xorus_analysis/v2'
    ? interpretXorusAnalysisReport(reportEnvelope.report,now) : null
  const archive=(p)=>({
    state:p.state,source_ts:p.sourceTs,reported_signals:p.signalsReported,
    reported_families:p.familiesReported,independently_verified_signals:0,
    stance:'ABSTAIN',reason:p.reason,
  })
  return {
    schema:'xorus_board_diagnostic/v1',
    mode:'paper_only',stance:'ABSTAIN',executable:false,
    archive_match:archiveMatch,
    archive:{xorus:archive(x),chorus:archive(c)},
    report:report?{
      state:report.stale?'stale':report.collection?.state??'unavailable',
      source_ts:report.sourceTs,generated_at:report.generatedAt,
      analyzed_indicators:report.signalsAnalyzed,analyzed_families:report.familiesAnalyzed,
      independently_verified_signals:0,stance:'ABSTAIN',reason:report.reason,
      executable:false,commercial_enabled:false,
    }:null,
    // These archive/readout contracts do not authenticate a board publisher.
    authenticated_board_publisher_attested:false,
    freshness_gate:'BLOCKED_NO_ATTESTED_PUBLISHER',
  }
}

function main(){
  const args=process.argv.slice(2)
  if(args.length!==0&&(args.length!==2||args[0]!=='--report-file')){
    console.error('Usage: node scripts/diagnose-xorus-board.mjs [--report-file saved-envelope.json]')
    process.exitCode=2
    return
  }
  try{
    const xorus=readLocal(new URL('../apps/frontend/public/data/xorus_board.json',import.meta.url))
    const chorus=readLocal(new URL('../apps/frontend/public/data/chorus_board.json',import.meta.url))
    const report=args.length===2?readLocal(args[1]):null
    const diagnostic=diagnoseBoards(xorus.value,chorus.value,report?.value)
    console.log(JSON.stringify({...diagnostic,archive_sha256:{xorus:xorus.sha256,chorus:chorus.sha256}},null,2))
    // Deliberately non-green: static archives or optional report cannot certify
    // producer identity, independent provenance or the real freshness SLA.
    process.exitCode=1
  }catch{
    // Do not leak local file names, raw JSON or provider payloads.
    console.error('Diagnostic unavailable: invalid or unreadable local JSON.')
    process.exitCode=2
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main()
