import { useEffect, useState } from 'react'
import { MARKET_URL, normalizeMarkets, rankMarkets, dataStatus, type MarketRow, type RankKey } from '../lib/esdtMarkets.mjs'

const usd = (n:number|null) => n===null?'N/D':n.toLocaleString('fr-FR',{style:'currency',currency:'USD',maximumFractionDigits:0})
const price = (n:number|null) => n===null?'N/D':n.toPrecision(5)+' $'
const statuses = {'pause-unknown':'Pause / statut inconnu','incomplete':'Données incomplètes','no-activity':'Activité nulle','observed':'Données observées'}
export default function EsdtMarketBoard(){
  const [rows,setRows]=useState<MarketRow[]>([])
  const [rank,setRank]=useState<RankKey>('marketCap')
  const [revision,setRevision]=useState(0)
  const [collected,setCollected]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(true)
  const [search,setSearch]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    let active=true
    const timeout=window.setTimeout(()=>controller.abort(),15000)
    setBusy(true);setError('');setRows([]);setCollected('')
    void fetch(MARKET_URL,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'})
      .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
      .then(raw=>{const normalized=normalizeMarkets(raw);if(active){setRows(normalized);setCollected(new Date().toISOString())}})
      .catch(()=>{if(active)setError('Marchés ESDT indisponibles ou réponse invalide. Aucune valeur de remplacement.')})
      .finally(()=>{window.clearTimeout(timeout);if(active)setBusy(false)})
    return()=>{active=false;controller.abort();window.clearTimeout(timeout)}
  },[revision])
  const filtered=rankMarkets(rows,rank).filter(row=>row.id.toLowerCase().includes(search.trim().toLowerCase()))
  return <section className="card space-y-4" aria-labelledby="esdt-market-title">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="section-label">LIA · Market intelligence</p><h2 id="esdt-market-title" className="text-xl font-semibold">Marchés ESDT</h2></div>
      <button type="button" className="btn-secondary text-sm" disabled={busy} onClick={()=>{setRows([]);setCollected('');setRevision(n=>n+1)}}>{busy?'Collecte…':'Actualiser'}</button>
    </div>
    <p className="text-sm text-zinc-400">Échantillon des 100 premiers tokens demandés par capitalisation à l’API MultiversX. Tri local par liquidité et volume, pas un classement exhaustif de ces métriques. Actifs enveloppés et dérivés inclus.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="text-sm">Trier par<select className="block w-full rounded-lg border border-zinc-700 bg-zinc-900 p-2" value={rank} onChange={e=>setRank(e.target.value as RankKey)}><option value="marketCap">Capitalisation</option><option value="liquidity">Liquidité</option><option value="volume">Volume 24 h</option></select></label>
      <label className="text-sm">Rechercher<input className="block w-full rounded-lg border border-zinc-700 bg-transparent p-2" placeholder="MEX, HTM, USDC…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    </div>
    {error&&<p role="alert" className="text-amber-300 text-sm">{error}</p>}
    {collected&&<p className="text-xs text-zinc-400">{rows.length} actifs normalisés · collecte locale {collected} · <a className="underline" href={MARKET_URL} target="_blank" rel="noreferrer">JSON source</a></p>}
    {collected&&<div className="overflow-x-auto"><table className="w-full text-left text-xs">
      <thead><tr className="text-zinc-400"><th scope="col" className="p-2">Token / état</th><th scope="col" className="p-2">Prix</th><th scope="col" className="p-2">Cap.</th><th scope="col" className="p-2">Liquidité</th><th scope="col" className="p-2">Vol. 24 h</th></tr></thead>
      <tbody>{filtered.map(row=><tr key={row.id} className="border-t border-zinc-800">
        <th scope="row" className="p-2 font-normal"><strong>{row.ticker}</strong><div className="text-zinc-400">{row.id}</div><div className={dataStatus(row)==='observed'?'text-zinc-400':'text-amber-300'}>{statuses[dataStatus(row)]}</div></th>
        <td className="p-2 whitespace-nowrap">{price(row.price)}</td><td className="p-2 whitespace-nowrap">{usd(row.marketCap)}</td><td className="p-2 whitespace-nowrap">{usd(row.liquidity)}</td><td className="p-2 whitespace-nowrap">{usd(row.volume)}</td>
      </tr>)}</tbody>
    </table>{!filtered.length&&<p className="p-2 text-sm">Aucun token correspondant.</p>}</div>}
    <p className="text-xs text-zinc-400">Prix indicatifs, données manquantes distinctes de zéro. Horodatage de collecte et non de cotation. Aucun signal, ordre, prix exécutable ni autorisation de trading.</p>
  </section>
}
