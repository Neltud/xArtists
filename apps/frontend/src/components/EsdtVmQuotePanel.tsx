import {useState} from 'react'
import {WEGLD,USDC,RPC,CONFIG,quoteMex,readGasConfig,gasBudget,atomicText,type VmQuote,type GasConfig} from '../lib/esdtVmQuote.mjs'
export default function EsdtVmQuotePanel(){
 const [amount,setAmount]=useState('8000000'),[target,setTarget]=useState(WEGLD)
 const [quote,setQuote]=useState<VmQuote|null>(null),[config,setConfig]=useState<GasConfig|null>(null)
 const [limit,setLimit]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 let budget:string|null=null
 try{if(config&&/^\d+$/.test(limit))budget=atomicText(gasBudget(config,Number(limit),target===USDC?2:1),18)}catch{/* invalid input */}
 async function read(){
  setBusy(true);setError('');setQuote(null);setConfig(null)
  const [q,g]=await Promise.allSettled([quoteMex(amount,target),readGasConfig()])
  if(q.status==='fulfilled')setQuote(q.value)
  if(g.status==='fulfilled')setConfig(g.value)
  if(q.status==='rejected'||g.status==='rejected')setError('Une lecture réseau a échoué. Les résultats manquants restent indisponibles.')
  setBusy(false)
 }
 return <section className="card space-y-3" aria-labelledby="vm-quote-title">
  <p className="section-label">LIA · VM research</p><h2 id="vm-quote-title" className="text-xl font-semibold">Lecture on-chain xExchange</h2>
  <p className="text-sm text-zinc-400">Recherche en lecture seule sur deux pools identifiés. Montants calculés par la VM à des instants distincts ; ni garantie de swap, ni ordre, ni estimation de transaction.</p>
  <label className="block text-sm">Montant MEX<input disabled={busy} className="block w-full rounded border border-zinc-700 bg-transparent p-2" value={amount} inputMode="decimal" onChange={e=>{setAmount(e.target.value);setQuote(null)}}/></label>
  <label className="block text-sm">Actif de destination<select disabled={busy} className="block w-full rounded border border-zinc-700 bg-zinc-900 p-2" value={target} onChange={e=>{setTarget(e.target.value);setQuote(null)}}><option value={WEGLD}>WEGLD</option><option value={USDC}>USDC via WEGLD</option></select></label>
  <button type="button" className="btn-secondary text-sm" disabled={busy} onClick={()=>void read()}>{busy?'Lecture VM…':'Interroger la VM et le réseau'}</button>
  {error&&<p role="alert" className="text-sm text-amber-300">{error}</p>}
  {quote&&<div className="text-sm space-y-1"><strong className="break-all">{atomicText(quote.output,quote.decimals)} {quote.target}</strong><p>Entrée : {atomicText(quote.initial,18)} MEX</p><p className="text-xs text-zinc-400">Instantané collecté {quote.startedAt} — {quote.collectedAt}. Actualiser avant toute nouvelle comparaison.</p>{quote.legs.map(l=><p key={l.pool} className="text-xs break-all">{l.from} → {l.to} · {l.pool}</p>)}</div>}
  {config&&<div className="text-sm space-y-2"><p>Gaz minimum : {config.minPrice.toLocaleString('fr-FR')} unités atomiques EGLD/gaz · coefficient {config.modifier}</p><p>Collecte : {config.collectedAt}</p><label className="block">Limite de gaz hypothétique par transaction<input className="block w-full rounded border border-zinc-700 bg-transparent p-2" inputMode="numeric" value={limit} onChange={e=>setLimit(e.target.value)}/></label>{budget&&<p>Budget nominal aller : {budget} EGLD (limite × prix minimal × nombre de transactions supposé). Hors réduction, ce n’est pas le gaz réel consommé.</p>}</div>}
  <p className="text-xs text-zinc-400">Sources : <a className="underline" href={RPC} target="_blank" rel="noreferrer">VM</a> · <a className="underline" href={CONFIG} target="_blank" rel="noreferrer">configuration</a>. Aucun transfert ou mandat.</p>
 </section>
}
