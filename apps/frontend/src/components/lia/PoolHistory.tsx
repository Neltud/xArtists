import { useState } from 'react'

type Point={observed_at:number;liquidity_usd:number}
type History={pool:string;points:Point[]}
const address=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/
function parse(raw:unknown):History{
 if(!raw||typeof raw!=='object')throw Error('format')
 const r=raw as Record<string,unknown>
 if(r.schema!=='solana_pool_history/v1'||r.paper_only!==true||r.actionable!==false||r.public_redistribution!==false||typeof r.pool!=='string'||!address.test(r.pool)||r.source!=='https://api.geckoterminal.com/api/v2/networks/solana/pools/'+r.pool||!Array.isArray(r.points)||r.points.length>288)throw Error('format')
 const now=Date.now()/1000
 let previous=0
 const points=r.points.map(p=>{
  if(!p||!Number.isSafeInteger(p.observed_at)||p.observed_at<=previous||p.observed_at>now||p.observed_at<now-86400||typeof p.liquidity_usd!=='number'||!Number.isFinite(p.liquidity_usd)||p.liquidity_usd<0)throw Error('point')
  previous=p.observed_at
  return {observed_at:p.observed_at,liquidity_usd:p.liquidity_usd}
 })
 return {pool:r.pool,points}
}
export default function PoolHistory(){
 const [history,setHistory]=useState<History|null>(null)
 const [error,setError]=useState('')
 const [index,setIndex]=useState(0)
 const points=history?.points??[]
 const first=points[0]?.observed_at??0,last=points.at(-1)?.observed_at??0
 const max=Math.max(1,...points.map(p=>p.liquidity_usd))
 const x=(p:Point)=>24+312*(p.observed_at-first)/Math.max(1,last-first)
 const y=(p:Point)=>144-120*(p.liquidity_usd/max)
 const selected=points[index]
 async function load(file:File){
  setHistory(null);setError('');setIndex(0)
  try{if(file.size>500000)throw Error('size');setHistory(parse(JSON.parse(await file.text())))}catch{setError('Historique invalide ou expiré.')}
 }
 return <section className="space-y-2 border-t border-zinc-700 pt-3" aria-label="Historique de liquidité">
  <label className="block text-sm">Historique privé du pool (JSON)<input className="block w-full" type="file" accept=".json,application/json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f)}}/></label>
  {error&&<p role="alert">{error}</p>}
  {history&&<><button type="button" className="btn-secondary" onClick={()=>setHistory(null)}>Effacer</button><p className="break-all text-xs">{history.pool}</p>
   {points.length===0?<p>Aucune observation disponible.</p>:<>
   <svg viewBox="0 0 360 160" className="w-full" role="img" aria-label="Liquidité USD selon les dates de collecte">
    <path d="M24 24V144H336" fill="none" stroke="currentColor" opacity=".4"/>
    {points.map((p,i)=>i>0&&p.observed_at-points[i-1].observed_at<=900?<line key={p.observed_at} x1={x(points[i-1])} y1={y(points[i-1])} x2={x(p)} y2={y(p)} stroke="#a78bfa" strokeWidth="2"/>:null)}
    {points.map(p=><circle key={p.observed_at} cx={x(p)} cy={y(p)} r="2" fill="#a78bfa"/>)}
    {selected&&<circle cx={x(selected)} cy={y(selected)} r="5" fill="#fbbf24"/>}
   </svg>
   <label className="block text-sm">Observation<input className="block w-full" type="range" min={0} max={points.length-1} value={index} onChange={e=>setIndex(Number(e.currentTarget.value))}/></label>
   {selected&&<p aria-live="polite">{selected.liquidity_usd.toLocaleString()} USD · {new Date(selected.observed_at*1000).toISOString()}</p>}
   </>}
   <p className="text-xs text-zinc-400">GeckoTerminal · collecte locale · interruptions non interpolées · lecture seule.</p>
  </>}
 </section>
}
