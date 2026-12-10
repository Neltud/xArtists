import { useState } from 'react'
import { PAIR_URL, MEX, normalizePairs, routeFor, type Pair } from '../lib/esdtPaperReplay.mjs'

import { STORAGE_KEY, newVault, restoreVault, transition, appendScenario, type Vault } from '../lib/paperVault.mjs'
import { formatAtomic } from '../lib/personalPaperWallet.mjs'
function loadVault():{vault:Vault;warning:string}{try{return {vault:restoreVault(localStorage.getItem(STORAGE_KEY)),warning:''}}catch{return {vault:newVault(),warning:'Journal local illisible ou stockage inaccessible. Aucun résultat restauré.'}}}
const usd=(n:number)=>n.toLocaleString('fr-FR',{style:'currency',currency:'USD',maximumFractionDigits:6})
const mex=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})
export default function EsdtPaperReplay(){
 const [pairs,setPairs]=useState<Pair[]>([])
 const [collected,setCollected]=useState('')
 const [target,setTarget]=useState('')
 const [capital,setCapital]=useState('8000000')
 const [fee,setFee]=useState('30')
 const [slippage,setSlippage]=useState('10')
 const [gas,setGas]=useState('')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [initial]=useState(loadVault)
 const [vault,setVault]=useState(initial.vault)
 const [warning,setWarning]=useState(initial.warning)
 const [vaultCapital,setVaultCapital]=useState('8000000')
 const entries=vault.entries
 function save(next:Vault){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));setWarning('')}catch{setWarning('Stockage local indisponible : exporte le journal avant de quitter.')}setVault(next)}
 function control(action:'start'|'pause'|'stop'){try{save(transition(vault.status==='idle'&&action==='start'?newVault(vaultCapital):vault,action));setError('')}catch{setError('Transition ou capital virtuel invalide.')}}
 const targets=[...new Set(pairs.flatMap(p=>[p.baseId,p.quoteId]))].filter(t=>t!==MEX&&routeFor(pairs,t)).sort()
 const route=routeFor(pairs,target)
 async function load(){
  setBusy(true);setError('');setPairs([]);setTarget('');setCollected('')
  const controller=new AbortController()
  const timeout=window.setTimeout(()=>controller.abort(),15000)
  try{
   const r=await fetch(PAIR_URL,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'})
   if(!r.ok)throw Error('HTTP '+r.status)
   const next=normalizePairs(await r.json())
   if(!next.length)throw Error('No valid pools')
   setPairs(next);setCollected(new Date().toISOString())
  }catch{setError('Pools indisponibles ou données incomplètes. Aucun résultat de remplacement.')}
  finally{window.clearTimeout(timeout);setBusy(false)}
 }
 function calculate(){
  try{
   if(!route||!collected||![capital,fee,slippage,gas].every(s=>/^\d+(\.\d+)?$/.test(s)))throw Error('Invalid inputs')
   if(entries.length>=100)throw Error('Ledger full')
   save(appendScenario(vault,{asset:target,capital:Number(capital),fee:Number(fee),slippage:Number(slippage),gas:Number(gas),collected,route}));setError('')
  }catch{setError('Scénario refusé : session active, capital entier sous le plafond, données valides et gaz obligatoire. Doublons interdits, maximum 100 scénarios.')}
 }
 function exportLedger(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({mode:'retrospective-paper-only',source:PAIR_URL,session:vault,entries},null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='lia-esdt-paper-scenarios.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="card space-y-4" aria-labelledby="paper-replay-title">
  <div><p className="section-label">LIA · Research lab</p><h2 id="paper-replay-title" className="text-xl font-semibold">Scénarios ESDT sur 24 h</h2></div>
  <div className="space-y-2 rounded-lg border border-zinc-700 p-3"><h3 className="font-semibold">Personal Trading Vault · Simulation locale</h3><p className="text-sm">État : {vault.status==='running'?'Recherche active':vault.status==='paused'?'En pause':vault.status==='stopped'?'Arrêtée':'Non démarrée'}</p>{vault.status==='idle'?<label className="block text-sm">Plafond virtuel MEX<input className="block w-full rounded border border-zinc-700 bg-transparent p-2" value={vaultCapital} onChange={e=>setVaultCapital(e.target.value)} inputMode="decimal"/></label>:<p className="text-sm">Capital virtuel de référence : {formatAtomic(BigInt(vault.capitalAtomic))} MEX</p>}<div className="flex flex-wrap gap-2">{(vault.status==='idle'||vault.status==='paused')&&<button type="button" className="btn-secondary text-sm" onClick={()=>control('start')}>{vault.status==='paused'?'Reprendre':'Démarrer la recherche'}</button>}{vault.status==='running'&&<button type="button" className="btn-secondary text-sm" onClick={()=>control('pause')}>Pause</button>}{(vault.status==='running'||vault.status==='paused')&&<button type="button" className="btn-secondary text-sm" onClick={()=>control('stop')}>Arrêter</button>}{vault.status==='stopped'&&<button type="button" className="btn-secondary text-sm" onClick={()=>{if(window.confirm('Créer une nouvelle session et effacer le journal local ? Exporte-le avant.')){save(newVault());setVaultCapital('8000000')}}}>Nouvelle session</button>}</div><p className="text-xs text-zinc-400">Démarrer autorise seulement les calculs manuels ci-dessous. Aucun dépôt, mandat, moteur autonome, transaction ou association à un wallet. À la réouverture une session active revient en pause.</p>{warning&&<p role="alert" className="text-xs text-amber-300">{warning}</p>}</div>
  <p className="text-sm text-zinc-400">Rejeu rétrospectif des prix de référence API, sans exécution ni prédiction. Chaque ligne est un scénario indépendant, pas une position réelle ou une performance cumulée.</p>
  <button type="button" className="btn-secondary text-sm" disabled={busy} onClick={()=>void load()}>{busy?'Collecte…':'Collecter les pools xExchange'}</button>
  {collected&&<p className="text-xs text-zinc-400">{pairs.length} pools avec données valides dans le premier échantillon de 100 · {targets.length} actifs reliés au MEX · {collected} · <a href={PAIR_URL} className="underline" target="_blank" rel="noreferrer">Source brute</a></p>}
  {targets.length>0&&<div className="space-y-3">
   <label className="block text-sm">Actif étudié<select className="block w-full rounded-lg border border-zinc-700 bg-zinc-900 p-2" value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choisir un ESDT</option>{targets.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
   {route&&<p className="text-xs text-zinc-400">Route indicative : {MEX} → {route.length===2?'WEGLD-bd4d79 → ':''}{target} · {route.length*2} swaps aller-retour</p>}
   <div className="grid gap-2 sm:grid-cols-2">{([{label:'Capital MEX',value:capital,set:setCapital},{label:'Frais hypothétiques / swap (bps)',value:fee,set:setFee},{label:'Slippage hypothétique / swap (bps)',value:slippage,set:setSlippage},{label:'Gaz total estimé (USD, obligatoire)',value:gas,set:setGas}]).map(f=><label key={f.label} className="text-xs">{f.label}<input className="block w-full rounded-lg border border-zinc-700 bg-transparent p-2" inputMode="decimal" value={f.value} onChange={e=>f.set(e.target.value)}/></label>)}</div>
   <button type="button" className="btn-secondary text-sm" disabled={!route||entries.length>=100||vault.status!=='running'} onClick={calculate}>Calculer et journaliser le scénario</button>
  </div>}
  {error&&<p role="alert" className="text-sm text-amber-300">{error}</p>}
  {entries.length>0&&<div className="space-y-3"><div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary text-sm" onClick={exportLedger}>Exporter JSON</button></div>
   {entries.slice().reverse().map(e=><article key={e.id} className="rounded-lg border border-zinc-700 p-3 text-sm space-y-1"><strong>#{e.id} · {e.asset}</strong><p>Capital initial : {mex(e.capital)} MEX · {usd(e.result.startUsd)}</p><p>Valeur si conservation MEX : {usd(e.result.holdUsd)}</p><p>Valeur brute scénario : {usd(e.result.grossUsd)}</p><p>Coûts estimés : {usd(e.result.costUsd)}</p><p>Valeur nette théorique : {usd(e.result.netUsd)} · {mex(e.result.netMex)} MEX équivalents</p><p>Écart vs conservation : {usd(e.result.deltaVsHoldUsd)}</p>{e.result.gasExceedsValue&&<p className="text-amber-300">Coûts supérieurs à la valeur brute : scénario non finançable.</p>}<p className="text-xs text-zinc-400">{e.collected} · {e.result.swaps} swaps · {e.fee} bps frais + {e.slippage} bps slippage / swap · gaz {usd(e.gas)}</p></article>)}
  </div>}
  <p className="text-xs text-zinc-400">Le gaz est une hypothèse saisie, pas un devis réseau. Les routes et prix historiques ne prouvent pas la disponibilité passée d’un swap. Historique local au navigateur, exportable, non synchronisé et modifiable par le propriétaire du navigateur. Aucun coffre ou moteur autonome activé.</p>
 </section>
}
