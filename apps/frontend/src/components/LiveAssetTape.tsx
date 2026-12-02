/** Public indicative quotes. Never admitted as xOrus trading signals. */
import {useEffect,useState} from 'react'
import {useI18n} from '../i18n/I18nContext'
import {summarizeCrypto,parseLatestMvxBlock,MAX_BLOCK_AGE_MS,MAX_CRYPTO_AGE_MS} from '../lib/xorusMarketObservation.mjs'
const MVX_BLOCK_URL='https://api.multiversx.com/blocks?size=1&shard=4294967295&order=desc&fields=nonce,hash,shard,timestamp'

export type AssetQuote={id:string;symbol:string;usd:number|null;change24h?:number|null;at?:number;group:'crypto'|'fx'|'metal'}
const CRYPTO=[['bitcoin','BTC'],['ethereum','ETH'],['solana','SOL'],['elrond-erd-2','EGLD'],['bittensor','TAO'],['ripple','XRP'],['pax-gold','PAXG']]
const FX=['EUR','GBP','CHF','JPY']
const METALS=['XAU','XAG','XPT','XPD']
const positive=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0
const fresh=(at:number,age:number,now=Date.now())=>Number.isFinite(at)&&at<=now+60000&&now-at<=age
const blank=():AssetQuote[]=>[
 ...CRYPTO.map(([id,symbol])=>({id,symbol,usd:null,group:'crypto' as const})),
 ...FX.map(id=>({id,symbol:'USD/'+id,usd:null,group:'fx' as const})),
 ...METALS.map(id=>({id,symbol:id,usd:null,group:'metal' as const}))
]
async function json(url:string,signal:AbortSignal){
 const r=await fetch(url,{signal,cache:'no-store',redirect:'error'})
 if(!r.ok)throw Error('unavailable')
 return r.json()
}
export default function LiveAssetTape({compact,refreshToken=0}:{compact?:boolean;refreshToken?:number}){
 const {lang}=useI18n(),fr=lang==='fr'
 const [rows,setRows]=useState<AssetQuote[]>(blank)
 const [busy,setBusy]=useState(true)
 const [ts,setTs]=useState<number|null>(null)
 const [revision,setRevision]=useState(0)
 const [block,setBlock]=useState<ReturnType<typeof parseLatestMvxBlock>>(null)
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),10000);return()=>window.clearInterval(timer)},[])
 useEffect(()=>{
  let stopped=false,active:AbortController|null=null
  const run=async()=>{
   if(stopped||active)return
   const c=new AbortController();active=c
   const timer=window.setTimeout(()=>c.abort(),12000)
   setBusy(true)
   setBlock(null)
   const next=blank()
   const publish=()=>{if(!stopped){setRows(next.map(row=>({...row})));setTs(Date.now());setNow(Date.now())}}
   const crypto=json('https://api.coingecko.com/api/v3/simple/price?ids='+CRYPTO.map(([id])=>id).join(',')+'&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true',c.signal).then(j=>{
    for(const row of next.filter(v=>v.group==='crypto')){
     const q=j?.[row.id],at=typeof q?.last_updated_at==='number'?q.last_updated_at*1000:NaN
     if(positive(q?.usd)&&fresh(at,15*60000)){row.usd=q.usd;row.at=at;row.change24h=typeof q.usd_24h_change==='number'&&Number.isFinite(q.usd_24h_change)?q.usd_24h_change:null}
    }
    publish()
   }).catch(()=>{})
   const fx=json('https://api.frankfurter.dev/v1/latest?base=USD&symbols='+FX.join(','),c.signal).then(j=>{
    const at=typeof j?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(j.date)?Date.parse(j.date):NaN
    if(j?.base==='USD'&&fresh(at,7*86400000))for(const row of next.filter(v=>v.group==='fx')){
     if(positive(j.rates?.[row.id])){row.usd=j.rates[row.id];row.at=at}
    }
    publish()
   }).catch(()=>{})
   const metals=METALS.map(id=>json('https://api.gold-api.com/price/'+id,c.signal).then(j=>{
    const row=next.find(v=>v.id===id),at=typeof j?.updatedAt==='string'?Date.parse(j.updatedAt):NaN
    if(row&&j?.symbol===id&&positive(j.price)&&fresh(at,5*86400000)){row.usd=j.price;row.at=at}
    publish()
   }).catch(()=>{}))
   const chain=json(MVX_BLOCK_URL,c.signal).then(j=>{if(!stopped&&!c.signal.aborted)setBlock(parseLatestMvxBlock(j))}).catch(()=>{})
   try{await Promise.allSettled([crypto,fx,...metals,chain]);publish()}finally{window.clearTimeout(timer);active=null;if(!stopped)setBusy(false)}
  }
  void run()
  const interval=window.setInterval(()=>{if(!document.hidden)void run()},60000)
  return()=>{stopped=true;active?.abort();window.clearInterval(interval)}
 },[revision,refreshToken])
 const visibleRows=rows.map(q=>q.at!=null&&fresh(q.at,q.group==='crypto'?MAX_CRYPTO_AGE_MS:q.group==='fx'?7*86400000:5*86400000,now)?q:{...q,usd:null,change24h:null,at:undefined})
 const hasMarketPrices = visibleRows.some(q=>q.usd!==null)
 const coverage=visibleRows.filter(row=>row.usd!==null).length
 const breadth=summarizeCrypto(visibleRows,now)
 const currentBlock=block&&block.at<=now+5000&&now-block.at<=MAX_BLOCK_AGE_MS?block:null
 const names:Record<string,string>={XAU:fr?'Or':'Gold',XAG:fr?'Argent':'Silver',XPT:fr?'Platine':'Platinum',XPD:fr?'Palladium':'Palladium'}
 const groups=[['crypto',fr?'Cryptomonnaies':'Crypto'],['fx',fr?'Devises · référence quotidienne':'FX · daily reference'],['metal',fr?'Métaux précieux · USD/once troy':'Precious metals · USD/troy oz']] as const
 const format=(row:AssetQuote)=>row.usd===null?'—':new Intl.NumberFormat(fr?'fr-FR':'en-US',row.group==='fx'?{maximumFractionDigits:4,minimumFractionDigits:2}:{style:'currency',currency:'USD',maximumFractionDigits:row.usd<1?5:2}).format(row.usd)
 return <section aria-label={fr?'Cours des marchés':'Market prices'} id="xorus-market-quotes" data-testid="market-quotes-first" className={'min-w-0 space-y-3 rounded-2xl border border-[color:var(--xa-border)] bg-[color:var(--xa-bg-elevated)] '+(compact?'p-2':'p-4')}>
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h2 className="text-xl font-semibold text-[color:var(--xa-text)]">{fr?'Cours des marchés':'Market prices'}</h2>
   <button type="button" className="xa-button secondary min-h-[44px]" disabled={busy} onClick={()=>setRevision(n=>n+1)}>{fr?'Actualiser':'Refresh'}</button>
  </div>
  <p role="status" className="text-xs text-[color:var(--xa-text-secondary)]">{busy?(fr?'Actualisation…':'Refreshing…'):hasMarketPrices?(fr?'Cotations indicatives · actualisation toutes les 60 s':'Indicative quotes · refreshed every 60s'):(fr?'SOURCES INDISPONIBLES':'SOURCES UNAVAILABLE')}{hasMarketPrices && ts ? ' · '+(fr?'Consulté à ':'Checked at ')+new Date(ts).toLocaleTimeString():''}</p>
  <p className="xa-market-coverage" data-testid="xorus-market-coverage"><strong>{coverage} / {visibleRows.length}</strong><span>{fr?'cotations disponibles · selon la fraîcheur propre à chaque marché':'quotes available · according to each market’s freshness policy'}</span></p>
  <div className="xa-market-observations" data-testid="xorus-live-observations">
   <article className="rounded-xl border border-[color:var(--xa-border)] p-3">
    <h3 className="font-semibold">{fr?'Synthèse des cotations observées':'Observed market summary'}</h3>
    {breadth?<><div className="xa-market-breadth-track" aria-hidden="true">{breadth.up>0&&<span className="is-up" style={{flexGrow:breadth.up}}/>}{breadth.down>0&&<span className="is-down" style={{flexGrow:breadth.down}}/>}{breadth.flat>0&&<span className="is-flat" style={{flexGrow:breadth.flat}}/>}</div><p className="xa-market-breadth-legend"><span>↑ {breadth.up} {fr?'en hausse':'up'}</span><span>↓ {breadth.down} {fr?'en baisse':'down'}</span><span>— {breadth.flat} {fr?'stables':'flat'}</span><span>{breadth.count} {fr?'actifs':'assets'}</span></p><p className="text-xs">{fr?'Plus ancienne observation : ':'Oldest observation: '}{new Date(breadth.oldestAt).toLocaleString(fr?'fr-FR':'en-GB')}</p></>:<p className="text-sm">{fr?'Moins de trois variations récentes disponibles.':'Fewer than three recent changes available.'}</p>}
    <p className="text-xs">{fr?'Lecture descriptive sur 24 h, source CoinGecko. Ni prédiction, ni signal commercial admis.':'Descriptive 24h context, CoinGecko source. Not a forecast or commercially admitted signal.'}</p>
   </article>
   <article className="rounded-xl border border-[color:var(--xa-border)] p-3">
    <h3 className="font-semibold">{fr?'MultiversX · dernier bloc métachaîne observé':'MultiversX · latest observed metachain block'}</h3>
    {currentBlock?<><p className="font-bold tabular-nums">#{new Intl.NumberFormat(fr?'fr-FR':'en-GB').format(currentBlock.nonce)}</p><p className="text-xs">{fr?'Horodatage du bloc : ':'Block timestamp: '}{new Date(currentBlock.at).toLocaleString(fr?'fr-FR':'en-GB')}</p><a className="text-xs" href={'https://explorer.multiversx.com/blocks/'+currentBlock.hash} target="_blank" rel="noreferrer">{fr?'Vérifier le bloc':'Verify block'}</a></>:<p className="text-sm">{fr?'Aucun bloc récent confirmé par cette lecture.':'No recent block confirmed by this read.'}</p>}
    <p className="text-xs"><a href={MVX_BLOCK_URL} target="_blank" rel="noreferrer">API MultiversX</a> · {fr?'observation indexée, pas une preuve de finalité indépendante.':'indexed observation, not independent finality proof.'}</p>
   </article>
  </div>
  {groups.map(([group,label])=><section key={group} className="space-y-2">
   <h3 className="text-sm font-semibold text-[color:var(--xa-text)]">{label}</h3>
   <div className="xa-market-quote-grid">
    {visibleRows.filter(row=>row.group===group).map(row=><article key={row.id} className="min-w-0 rounded-xl border border-[color:var(--xa-border)] p-2.5">
     <p className="text-xs font-semibold text-[color:var(--xa-text-secondary)]">{names[row.id]?names[row.id]+' · ':''}{row.symbol}</p>
     <p className="text-base font-bold tabular-nums text-[color:var(--xa-text)]">{format(row)}</p>
     {row.change24h!=null&&<p className={'text-xs tabular-nums '+(row.change24h>=0?'text-emerald-700 dark:text-emerald-300':'text-rose-700 dark:text-rose-300')}>{row.change24h>=0?'+':''}{row.change24h.toFixed(2)} % · 24h</p>}
     <p className="text-xs text-[color:var(--xa-text-secondary)]">{row.at?new Date(row.at).toLocaleString(fr?'fr-FR':'en-GB',group==='fx'?{dateStyle:'short',timeZone:'UTC'}:{dateStyle:'short',timeStyle:'short'}):(fr?'Indisponible':'Unavailable')}</p>
    </article>)}
   </div>
  </section>)}
  <p className="text-xs text-[color:var(--xa-text-secondary)]"><a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data provided by CoinGecko</a> · <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a> · <a href="https://gold-api.com/" target="_blank" rel="noreferrer">Gold API</a>. {fr?'PAXG est un jeton, pas le cours spot de l’or. Les métaux peuvent être en différé ou hors séance. Aucun ordre automatique.':'PAXG is a token, not spot gold. Metals may be delayed or outside trading hours. No automated orders.'}</p>
 </section>
}
