/** Private paper snapshot only. No account IDs accepted from callers. */
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const unsigned=s=>typeof s==='string'&&/^(0|[1-9][0-9]{0,77})$/.test(s)
const signed=s=>typeof s==='string'&&/^-?(0|[1-9][0-9]{0,77})$/.test(s)
const timestamp=s=>typeof s==='string'&&s.length<=40&&Number.isFinite(Date.parse(s))&&/Z$|[+-]\d\d:\d\d$/.test(s)
const day=n=>n===null||Number.isSafeInteger(n)&&n>=0&&n%86400000===0
const statuses=['idle','running','paused','stopped']
const reasons=new Set(['initialized','start','pause','stop','guardian_equity_floor','guardian_defense_mode','guardian_leverage_cap','guardian_spiral_score','guardian_win_streak_under_leverage','missing_cycle_requires_review','missing_or_invalid_reference','hold_reference','stop_loss','take_profit','signal_exit','drawdown_stop','portfolio_drawdown_pause','exit_cost_exceeds_position','signal_below_threshold','assumed_cost_too_high','paper_reference_entry'])
const deny=(status,error)=>({status,body:{ok:false,error}})
export function projectRunnerStatus(raw){
 const s=raw?.state
 if(!s||s.schema!==1||s.paper_only!==true||!statuses.includes(s.status)||!unsigned(s.initial_mex)||s.initial_mex==='0'||!unsigned(s.mex)||!unsigned(s.locked_mex)||!signed(s.realized_mex)||!unsigned(s.cost_mex)||!day(s.last_day)||!Array.isArray(raw.journal)||raw.journal.length>20)throw Error('invalid_paper_state')
 let position=null
 if(s.position!==null){
  const p=s.position
  if(!p||!['EGLD','HTM'].includes(p.asset)||!unsigned(p.quantity)||p.quantity==='0'||!unsigned(p.basis_mex)||p.basis_mex==='0'||p.entry_day===null||!day(p.entry_day))throw Error('invalid_paper_position')
  position={asset:p.asset,quantityAtomic:p.quantity,basisMexAtomic:p.basis_mex,entryDay:p.entry_day}
 }
 const journal=raw.journal.map(e=>{
  if(!e||e.paper_only!==true||e.actionable!==false||!reasons.has(e.reason)||!timestamp(e.recorded_at)||!statuses.includes(e.status)||!day(e.day??null))throw Error('invalid_paper_event')
  const result={reason:e.reason,at:e.recorded_at,status:e.status,day:e.day??null}
  if(e.mex_equivalent_atomic!==undefined){if(!unsigned(e.mex_equivalent_atomic))throw Error('invalid_equity');result.mexEquivalentAtomic=e.mex_equivalent_atomic}
  return result
 })
 return {mode:'paper_reference',paper_only:true,actionable:false,status:s.status,initialMexAtomic:s.initial_mex,freeMexAtomic:s.mex,lockedMexAtomic:s.locked_mex,realizedMexAtomic:s.realized_mex,assumedCostMexAtomic:s.cost_mex,lastDay:s.last_day,position,journal}
}
export function validateProjection(p){
 if(!p||p.mode!=='paper_reference'||p.paper_only!==true||p.actionable!==false||!statuses.includes(p.status)||!Array.isArray(p.journal)||p.journal.length>20)throw Error('invalid_projection')
 // Rebuild using the same allowlisted mapping; do not return unknown database fields.
 return projectRunnerStatus({state:{schema:1,paper_only:true,status:p.status,initial_mex:p.initialMexAtomic,mex:p.freeMexAtomic,locked_mex:p.lockedMexAtomic,realized_mex:p.realizedMexAtomic,cost_mex:p.assumedCostMexAtomic,last_day:p.lastDay,position:p.position===null?null:{asset:p.position?.asset,quantity:p.position?.quantityAtomic,basis_mex:p.position?.basisMexAtomic,entry_day:p.position?.entryDay}},journal:p.journal.map(e=>({paper_only:true,actionable:false,reason:e.reason,recorded_at:e.at,status:e.status,day:e.day,mex_equivalent_atomic:e.mexEquivalentAtomic}))})
}
export function createLiaPaperProfile({enabled=false,profileService,pool}={}){
 return {async read({authorization,origin}={}){
  if(enabled!==true)return deny(503,'lia_paper_not_enabled')
  if(!profileService||!pool)return deny(503,'lia_paper_unavailable')
  try{
   const identity=await profileService.read({authorization,origin})
   if(identity?.status!==200)return deny(identity?.status===401?401:identity?.status===403?403:identity?.status===404?404:503,'lia_paper_identity_unavailable')
   const id=identity.body?.account?.id
   if(identity.body?.ok!==true||!UUID.test(id||''))return deny(503,'lia_paper_identity_unavailable')
   const result=await pool.query('SELECT snapshot, updated_at FROM public.xa_lia_paper_projections WHERE account_id=$1',[id])
   if(result.rows.length===0)return deny(404,'lia_paper_session_not_found')
   if(result.rows.length!==1)return deny(503,'lia_paper_unavailable')
   const row=result.rows[0],at=new Date(row.updated_at).toISOString()
   return {status:200,body:{ok:true,snapshot:validateProjection(row.snapshot),publishedAt:at,liveTrading:false}}
  }catch{return deny(503,'lia_paper_unavailable')}
 }}
}
