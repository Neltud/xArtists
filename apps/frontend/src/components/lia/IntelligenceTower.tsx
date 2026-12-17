import { useState } from 'react'
import PoolHistory from './PoolHistory'
import { parsePrivateResearch } from '../../lib/liaPrivateResearch.mjs'

const sources = [
  {name:'Solana', modules:[
    {name:'Gems Radar',detail:'Capitalisation, liquidité et activité des pools.'},
    {name:'Liquidity Watch',detail:'Historique des pools et variations de liquidité.'},
    {name:'RPC',detail:'Vérification indépendante des comptes et autorités.'},
    {name:'Risk Intelligence',detail:'Concentration, autorités et risques de liquidité.'},
    {name:'Promotion Research',detail:'Promotions payantes distinctes des signaux organiques.'},
    {name:'Whale Research',detail:'Comparaison des concentrations observées.'},
  ]},
  {name:'MultiversX', modules:[
    {name:'xExchange',detail:'Indices et recherche de cotations.'},
    {name:'OneDex',detail:'Recherche de cotations, sans exécution.'},
    {name:'AshSwap',detail:'Recherche de routes et liquidité.'},
  ]},
]

/** Local navigation only. No private observations or implied live connection. */
export default function IntelligenceTower(){
  const [snapshot,setSnapshot]=useState<ReturnType<typeof parsePrivateResearch>|null>(null)
  const [error,setError]=useState('')
  async function importSnapshot(file:File){
    setSnapshot(null);setError('')
    try{
      if(file.size>500000)throw Error('size')
      setSnapshot(parsePrivateResearch(JSON.parse(await file.text())))
    }catch{setError('Fichier invalide ou observation expirée.')}
  }
  const [chain,setChain]=useState(0)
  const [selected,setSelected]=useState<number|null>(null)
  const module=selected===null?null:sources[chain].modules[selected]
  return <section aria-label="LIA Global Intelligence Tower" className="card space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h2 className="display text-lg">LIA · Intelligence Tower</h2>
      <span className="text-xs text-zinc-400">Research / Paper</span>
    </div>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Blockchain">
      {sources.map((s,i)=><button key={s.name} type="button" aria-pressed={chain===i}
        className={chain===i?'btn-primary min-h-[44px]':'btn-secondary min-h-[44px]'}
        onClick={()=>{setChain(i);setSelected(null)}}>{s.name}</button>)}
    </div>
    <div className="grid grid-cols-2 gap-2 text-sm" role="group" aria-label="Research modules">
      {sources[chain].modules.map((m,i)=><button key={m.name} type="button" aria-pressed={selected===i}
        onClick={()=>setSelected(selected===i?null:i)}
        className={(selected===i?'border-violet-400':'border-zinc-700')+' min-h-[64px] rounded-lg border p-3 text-left'}>
        <span className="block">{m.name}</span><span className="block text-xs text-zinc-400">Offline / Research</span>
      </button>)}
    </div>
    <div aria-live="polite">
      {module&&<div className="rounded-lg border border-zinc-700 p-3 text-sm space-y-1">
        <h3 className="font-semibold">{module.name}</h3>
        <p>{module.detail}</p>
        <p className="text-xs text-zinc-400">Flux privé non connecté · aucune observation disponible.</p>
      </div>}
    </div>
    {chain===0&&<div className="space-y-2 border-t border-zinc-700 pt-3">
      <label className="block text-sm">Importer un rapport privé Solana (JSON)
        <input type="file" accept=".json,application/json" className="block w-full text-sm" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void importSnapshot(file)}}/>
      </label>
      <p className="text-xs text-zinc-400">Lecture locale uniquement · aucun envoi ni stockage.</p>
      {error&&<p role="alert">{error}</p>}
      {snapshot&&<div className="space-y-2">
        <button type="button" className="btn-secondary" onClick={()=>setSnapshot(null)}>Effacer le rapport</button>
        <p>{snapshot.rows.length} observations · {snapshot.complete?'collecte complète':'collecte partielle'}</p>
        {snapshot.rows.slice(0,20).map(r=><article key={r.mint} className="rounded border border-zinc-700 p-2 text-sm break-words">
          <strong>{r.name}</strong><p>Liquidité USD : {r.liquidity??'—'} · FDV : {r.fdv??'—'}</p>
          <p>Capitalisation : {r.cap??'—'} · 24h : {r.change??'—'} %</p>
          <p className="text-xs">{r.status} · {r.collectedAt} · GeckoTerminal</p>
          <p className="text-xs">{r.mint}</p>
        </article>)}
      </div>}
    </div>}
    {chain===0&&<PoolHistory/>}
    <div className="flex justify-between gap-2 text-xs text-zinc-400">
      <span>Live feed: —</span><span>Execution: OFF</span>
    </div>
  </section>
}
