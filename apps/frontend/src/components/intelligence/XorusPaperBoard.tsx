import {useEffect,useState} from 'react'
import {useI18n} from '../../i18n/I18nContext'
import {interpretXorusSnapshot} from '../../lib/xorusDecisionReadout.mjs'
type Readout=ReturnType<typeof interpretXorusSnapshot>
const source=`${import.meta.env.BASE_URL||'/'}data/xorus_board.json`
export function PaperBoardEvidence({status}:{status:Readout}){
 const {lang}=useI18n(),fr=lang==='fr'
 const date=status.sourceTs?new Date(status.sourceTs).toISOString():null
 const reason=status.reason==='stale_snapshot'?(fr?'Instantané périmé':'Stale snapshot'):status.reason==='thin_tape'?(fr?'Données insuffisantes':'Insufficient inputs'):status.state==='unavailable'?(fr?'Instantané indisponible':'Snapshot unavailable'):(fr?'Preuves non attestées':'Inputs not attested')
 return <section className="xa-intelligence-card" data-testid="chorus-paper-board" aria-label="Chorus · PAPER">
  <h3>Chorus / xOrus · PAPER · ABSTAIN</h3>
  <p role="status">{reason} · {fr?'aucune exécution, aucun ordre':'non-executable, no order'}</p>
  <p>{fr?'Signaux déclarés dans l’archive':'Signals reported in archive'} : {status.signalsReported??'—'} / {status.signalsDefined} · {fr?'Familles':'Families'} : {status.familiesReported??'—'} / 12</p>
  <p>{fr?'Seuil : 12 signaux et 3 familles. Preuves indépendamment vérifiées : 0.':'Threshold: 12 signals and 3 families. Independently verified evidence: 0.'}</p>
  {status.signalsReported!==null&&status.familiesReported!==null&&(status.signalsReported<12||status.familiesReported<3)&&<p>{fr?'Couverture insuffisante (thin_tape) dans cette archive.':'Insufficient coverage (thin_tape) in this archive.'}</p>}
  <p>{fr?'Date de l’archive':'Archive timestamp'} : {date?<time dateTime={date}>{date}</time>:(fr?'indisponible':'unavailable')}</p>
  <p>{fr?'Verdict historique, jamais un signal ou un cours en temps réel.':'Historical verdict, never a real-time signal or price.'}</p>
 </section>
}
export default function XorusPaperBoard(){
 const [raw,setRaw]=useState<unknown>(null),[now,setNow]=useState(Date.now)
 useEffect(()=>{
  const ctl=new AbortController(),timeout=window.setTimeout(()=>ctl.abort(),6000)
  void fetch(source,{cache:'no-store',credentials:'omit',signal:ctl.signal,redirect:'error'}).then(async r=>{if(!r.ok)throw Error('unavailable');const j=await r.json();if(!ctl.signal.aborted){setRaw(j);setNow(Date.now())}}).catch(()=>{}).finally(()=>window.clearTimeout(timeout))
  const tick=window.setInterval(()=>setNow(Date.now()),30000)
  return ()=>{ctl.abort();window.clearTimeout(timeout);window.clearInterval(tick)}
 },[])
 return <PaperBoardEvidence status={interpretXorusSnapshot(raw,now)}/>
}
