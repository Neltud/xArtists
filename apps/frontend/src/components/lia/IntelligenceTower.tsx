import { useState } from 'react'

const sources = [
  {name:'Solana', modules:['Gems Radar','Liquidity Watch','RPC','Risk Intelligence','Promotion Research']},
  {name:'MultiversX', modules:['xExchange','OneDex','AshSwap']},
]

/** Status-only UI: never implies a live connection or publishes unlicensed observations. */
export default function IntelligenceTower(){
  const [chain,setChain]=useState(0)
  return <section aria-label="LIA Global Intelligence Tower" className="card space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h2 className="display text-lg">LIA · Intelligence Tower</h2>
      <span className="text-xs text-zinc-400">Research / Paper</span>
    </div>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Blockchain">
      {sources.map((s,i)=><button key={s.name} type="button" aria-pressed={chain===i}
        className={chain===i?'btn-primary min-h-[44px]':'btn-secondary min-h-[44px]'}
        onClick={()=>setChain(i)}>{s.name}</button>)}
    </div>
    <div className="grid grid-cols-2 gap-2 text-sm" aria-live="polite">
      {sources[chain].modules.map(name=><div key={name} className="rounded-lg border border-zinc-700 p-3">
        <div>{name}</div><div className="text-xs text-zinc-400">Offline / Research</div>
      </div>)}
    </div>
    <div className="flex justify-between gap-2 text-xs text-zinc-400">
      <span>Live feed: —</span><span>Execution: OFF</span>
    </div>
  </section>
}
