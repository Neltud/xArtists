import {useEffect,useState} from 'react'
import {useI18n} from '../../i18n/I18nContext'
import {GENESIS_TARGETS_BY_ID} from '../../config/commercialTargets'
import type {PackId} from '../../config/agentPacks'
const networks={
 multiversx:['EGLD','TRO','USDC','USDT','WBTC','WETH','MEX'],
 solana:['SOL','USDC','USDT'],ethereum:['ETH','USDC','USDT','WBTC'],
 base:['ETH','USDC'],bitcoin:['BTC'],bnb:['BNB','USDC','USDT'],
} as const
type Network=keyof typeof networks
type Preview={status:'indicative_only'|'route_not_certified'|'reference_rate_unavailable';amount_display:string|null;source:string|null;observed_at:string|null;expires_at:string|null}
const names:Record<Network,string>={multiversx:'MultiversX',solana:'Solana',ethereum:'Ethereum',base:'Base',bitcoin:'Bitcoin',bnb:'BNB Chain'}
export default function GenesisPaymentPreview({pack}:{pack:PackId}){
 const {lang}=useI18n(),fr=lang==='fr'
 const [network,setNetwork]=useState<Network>('multiversx'),[asset,setAsset]=useState<string>('EGLD')
 const [result,setResult]=useState<Preview|null>(null),[status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading')
 const [refresh,setRefresh]=useState(0)
 useEffect(()=>{
  let disposed=false
  const abort=new AbortController(),timer=window.setTimeout(()=>abort.abort(),6500)
  setResult(null);setStatus('loading')
  void(async()=>{
   try{
    const base=new URL((import.meta.env.VITE_ACCESS_API_BASE||'https://xartists-access-api.onrender.com').trim())
    if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw Error('invalid_api')
    const query=new URLSearchParams({pack,network,asset})
    const response=await fetch(base.toString().replace(/\/+$/,'')+'/v1/genesis/preview?'+query,{method:'GET',credentials:'omit',cache:'no-store',signal:abort.signal,headers:{Accept:'application/json'}})
    if(!response.ok)throw Error('unavailable')
    const p=await response.json()
    if(p?.schema!=='xartists.genesis_preview.v1'||p.ok!==true||p.preview_only!==true||p.checkout_enabled!==false||p.mint_enabled!==false||p.reservation_enabled!==false||p.settlement_verified!==false||p.route_certified!==false||p.recipient!==null||p.pack_id!==pack||p.network!==network||p.asset!==asset||p.currency!=='EUR'||p.target_cents!==GENESIS_TARGETS_BY_ID[pack].targetEur*100||!['indicative_only','route_not_certified','reference_rate_unavailable'].includes(p.status))throw Error('invalid_preview')
    if(p.status==='indicative_only'){
     if(network!=='multiversx'||asset!=='EGLD'||typeof p.amount_display!=='string'||!/^\d{1,30}(?:\.\d{1,18})?$/.test(p.amount_display)||typeof p.amount_atomic!=='string'||!/^\d{1,48}$/.test(p.amount_atomic)||typeof p.source!=='string'||!/^[-a-zA-Z0-9._]{2,64}$/.test(p.source)||!Number.isFinite(Date.parse(p.observed_at))||!Number.isFinite(Date.parse(p.expires_at))||Date.parse(p.expires_at)<=Date.now()||Date.parse(p.expires_at)-Date.parse(p.observed_at)!==180000||Date.parse(p.observed_at)>Date.now())throw Error('invalid_reference')
    }else if(p.amount_display!==null||p.amount_atomic!==null||p.source!==null||p.observed_at!==null||p.expires_at!==null)throw Error('invalid_unavailable')
    if(!disposed){setResult(p);setStatus('ready')}
   }catch{if(!disposed){setResult(null);setStatus('unavailable')}}finally{window.clearTimeout(timer)}
  })()
  return()=>{disposed=true;abort.abort();window.clearTimeout(timer)}
 },[pack,network,asset,refresh])
 useEffect(()=>{
  if(!result?.expires_at)return
  const timer=window.setTimeout(()=>{setResult(null);setStatus('unavailable')},Math.max(0,Date.parse(result.expires_at)-Date.now()))
  return()=>window.clearTimeout(timer)
 },[result])
 return <section className="card space-y-4 xa-genesis-payment-preview" aria-label="Universal Checkout preview">
  <p className="xa-eyebrow">xArtists Pay · Genesis</p>
  <h2 className="text-xl font-semibold">{fr?'Référence MultiversX · autres réseaux fermés':'MultiversX reference · other networks closed'}</h2>
  <p>{fr?'Prévisualisation uniquement : aucun paiement, aucune réservation. Les tokens proposés sont des candidats, pas des moyens de paiement certifiés.':'Preview only: no payment or reservation. Listed tokens are candidates, not verified payment routes.'}</p>
  <div className="grid gap-3 sm:grid-cols-2">
   <label className="grid gap-2">{fr?'Réseau':'Network'}<select className="min-h-[44px]" value={network} onChange={e=>{const n=e.target.value as Network;setResult(null);setStatus('loading');if(n!=='multiversx')return;setNetwork(n);setAsset(networks[n][0])}}>{(Object.keys(networks) as Network[]).map(n=><option key={n} value={n} disabled={n!=='multiversx'}>{names[n]}{n==='multiversx'?' mainnet':fr?' · fermé':' · closed'}</option>)}</select></label>
   <label className="grid gap-2">Token<select className="min-h-[44px]" value={asset} onChange={e=>{setResult(null);setStatus('loading');setAsset(e.target.value)}}>{networks[network].map(a=><option key={a} value={a}>{a}</option>)}</select></label>
  </div>
  <p className="tabular-nums">{fr?'Objectif':'Target'} : {GENESIS_TARGETS_BY_ID[pack].targetEur} EUR</p>
  <div role="status" aria-live="polite">
   {status==='loading'?(fr?'Vérification du serveur…':'Checking server…'):status==='unavailable'?(fr?'Estimation serveur indisponible ou expirée.':'Server estimate unavailable or expired.'):result?.status==='indicative_only'?<><strong>{result.amount_display} EGLD</strong><p>{fr?'Référence indicative, non payable':'Indicative reference, not payable'} · {result.source} · {result.observed_at}</p><p>{fr?'Expiration':'Expires'} : {result.expires_at}</p></>:result?.status==='route_not_certified'?(fr?'Route non certifiée. Aucun montant à payer.':'Route not certified. No payable amount.'):(fr?'Aucun taux de référence frais admis.':'No fresh admitted reference rate.') }
  </div>
  <button type="button" className="xa-button secondary" onClick={()=>{setResult(null);setStatus('loading');setRefresh(v=>v+1)}}>{fr?'Actualiser la référence':'Refresh reference'}</button>
  <p className="text-sm">{fr?'MoonPay : financement du wallet uniquement. PayBox / Stripe : prestations distinctes. Vente Genesis fermée.':'MoonPay: wallet funding only. PayBox / Stripe: separate services. Genesis sales closed.'}</p>
 </section>
}
