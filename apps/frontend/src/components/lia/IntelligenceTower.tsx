import { useState } from 'react'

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
    <div className="flex justify-between gap-2 text-xs text-zinc-400">
      <span>Live feed: —</span><span>Execution: OFF</span>
    </div>
  </section>
}
