import {useState} from 'react'
import {fetchLiaPaperProfile,displayMex,type PaperProfileResult} from '../../lib/liaPaperProfile.mjs'

type Props={accountId:string;authBase:string;apiBase:string;lang:string}
export default function PrivatePaperProfile({accountId,authBase,apiBase,lang}:Props){
 const fr=lang==='fr'
 const [result,setResult]=useState<PaperProfileResult|null>(null)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState(false)
 const refresh=async()=>{
  if(busy)return
  setResult(null);setBusy(true);setError(false)
  try{setResult(await fetchLiaPaperProfile({accountId,authBase,apiBase}))}
  catch{setError(true)}
  finally{setBusy(false)}
 }
 const ready=result?.status==='ready'?result:null
 const snapshot=ready?.snapshot
 const labels=fr?{idle:'Non démarré',running:'Recherche active',paused:'En pause',stopped:'Arrêté'}:{idle:'Not started',running:'Research running',paused:'Paused',stopped:'Stopped'}
 const rows=snapshot?[
  [fr?'Capital initial':'Initial capital',snapshot.initialMexAtomic],
  [fr?'MEX disponibles (virtuels)':'Available virtual MEX',snapshot.freeMexAtomic],
  [fr?'MEX réservés (virtuels)':'Reserved virtual MEX',snapshot.lockedMexAtomic],
  [fr?'Résultat réalisé simulé':'Simulated realized result',snapshot.realizedMexAtomic],
  [fr?'Coûts hypothétiques':'Assumed costs',snapshot.assumedCostMexAtomic],
 ]:[]
 return <section className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900" aria-label="LIA Paper Vault">
  <h2 className="font-serif text-2xl">LIA · Personal Paper Vault</h2>
  <p className="text-sm">{fr?'Vue privée du dernier état publié. Aucune transaction, aucun dépôt, aucun mandat.':'Private view of the last published state. No transaction, deposit or delegation.'}</p>
  <button type="button" disabled={busy} onClick={()=>void refresh()} className="min-h-[44px] rounded-xl border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">{busy?(fr?'Chargement…':'Loading…'):(fr?'Actualiser mon état de simulation':'Refresh my paper state')}</button>
  {error&&<p role="status" className="text-sm">{fr?'Session ou service non vérifié. Reconnecte-toi si nécessaire.':'Session or service could not be verified. Sign in again if needed.'}</p>}
  {result?.status==='unavailable'&&<p role="status" className="text-sm">{fr?'Service privé pas encore disponible.':'Private service not available yet.'}</p>}
  {result?.status==='not_found'&&<p role="status" className="text-sm">{fr?'Aucun état de simulation publié pour ce compte.':'No paper state published for this account.'}</p>}
  {snapshot&&ready&&<div className="space-y-4">
   <p role="status" className="text-sm font-semibold">{labels[snapshot.status]} · PAPER</p>
   <p className="text-xs break-all">{fr?'Publication':'Published'} : {ready.publishedAt}</p>
   <dl className="grid gap-3 sm:grid-cols-2">{rows.map(([label,value])=><div key={label} className="min-w-0 rounded-xl border border-zinc-200 p-3 dark:border-zinc-700"><dt className="text-xs text-zinc-500">{label}</dt><dd className="break-all font-semibold tabular-nums">{displayMex(value)} MEX</dd></div>)}</dl>
   <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-700"><h3 className="font-semibold">{fr?'Position virtuelle':'Virtual position'}</h3>
    {snapshot.position?<p className="break-all text-sm">{displayMex(snapshot.position.quantityAtomic)} {snapshot.position.asset} · {fr?'Base':'Basis'} {displayMex(snapshot.position.basisMexAtomic)} MEX</p>:<p className="text-sm">{fr?'Aucune position':'No position'}</p>}
   </div>
   <h3 className="font-semibold">{fr?'Dernières décisions':'Latest decisions'}</h3>
   {snapshot.journal.length===0?<p className="text-sm">{fr?'Journal vide':'Empty journal'}</p>:<ol className="space-y-2">{snapshot.journal.map((event,i)=><li key={event.at+'-'+i} className="rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-700"><time>{event.at}</time><p className="mt-1 break-all font-mono">{event.reason}</p><p>{labels[event.status]}</p></li>)}</ol>}
   <p className="text-xs">{fr?'Instantané de recherche, non temps réel. Montants affichés tronqués à six décimales. Aucun résultat financier réel.':'Research snapshot, not real time. Amounts truncated to six decimals. No real financial performance.'}</p>
  </div>}
 </section>
}
