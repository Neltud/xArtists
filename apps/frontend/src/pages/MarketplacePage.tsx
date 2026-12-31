import {useI18n} from '../i18n/I18nContext'
import {artMarketCopy} from '../experience/artMarketCopy'
/**
 * xArtists marketplace: separate artist originals, physical art and Agent Packs.
 * The existing API is only a listings discovery source; buying remains gated
 * on fresh on-chain codehash / reconciled contract status.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import RwaPhysicalPanel from '../components/market/RwaPhysicalPanel'
import OpenSeaCollectionPanel from '../components/market/OpenSeaCollectionPanel'
import ArtpriceOfficialPanel from '../components/market/ArtpriceOfficialPanel'
import ExistingNftReadiness from '../components/market/ExistingNftReadiness'
import LiaAndEscrowNfts from '../components/market/LiaAndEscrowNfts'
import MarketplaceDiscoveryGrid from '../components/market/MarketplaceDiscoveryGrid'
import MarketplaceVerifiedBuy from '../components/market/MarketplaceVerifiedBuy'
import MarketplaceLiveShelf from '../components/market/MarketplaceLiveShelf'
import FeaturedArtGallery from '../components/market/FeaturedArtGallery'
import MerchCollectionPanel from '../components/market/MerchCollectionPanel'
import NetworkSelector from '../components/NetworkSelector'
import NetworkClosed from '../components/NetworkClosed'
import {useWalletNetwork} from '../context/NetworkContext'
import MainnetJourney from '../components/MainnetJourney'
import MyOwnedNftsPanel from '../components/MyOwnedNftsPanel'
import {useMarketplaceReadiness} from '../hooks/useMarketplaceReadiness'
import {useCopy} from '../experience/state'
import type {VerifiedMarketplaceQuote} from '../lib/verifiedMarketplaceBuy.mjs'

type Shelf='art'|'rwa'|'packs'|'opensea'
type Listing={
  listing_id?:string|number; identifier?:string;token?:string
  name?:string;price?:string|number;price_egld?:string|number
  creator?:string;collection?:string;media?:Array<{url?:string}>|string
  url?:string;thumbnail?:string
}
const SHELVES:{id:Shelf;name:string;summary:string}[]=[
  {id:'art',name:'marketShelfArtName',summary:'marketShelfArtSummary'},
  {id:'rwa',name:'marketShelfRwaName',summary:'marketShelfRwaSummary'},
  {id:'opensea',name:'marketShelfOpenSeaName',summary:'marketShelfOpenSeaSummary'},
]
function priceEgld(l:Listing):number|null{
  const raw=l.price_egld // Never infer EGLD from a currency-less index price.
  if(raw===undefined||raw===null||String(raw)==='')return null
  const value=Number(raw)
  return Number.isFinite(value)&&value>0?value:null
}
function isPackListing(l:Listing):boolean{
  const tag=String(l.collection||l.token||l.identifier||'').toUpperCase()
  return ['XAIPLS','XAIYLD','XAISNT'].some(prefix=>tag.startsWith(prefix+'-'))
}
export default function MarketplacePage(){
 const {network}=useWalletNetwork()
 return network==='solana'?<NetworkClosed back="/explore/market"/>:<MultiversxMarketplace/>
}
function MultiversxMarketplace(){
  const c=useCopy(),{lang}=useI18n()
  const marketDepthRef=useRef<HTMLDetailsElement>(null)
  const live=useMarketplaceReadiness()
  const [params,setParams]=useSearchParams()
  const param=params.get('tab')
  const selected:Shelf=param==='rwa'||param==='packs'||param==='opensea'?param:'art'
  const [verifiedQuotes,setVerifiedQuotes]=useState<VerifiedMarketplaceQuote[]>([])
  const [listings,setListings]=useState<Listing[]>([])
  const [loading,setLoading]=useState(false)
  const [sourceReady,setSourceReady]=useState(false)
  const [showTech,setShowTech]=useState(false)
  const [showMarketData,setShowMarketData]=useState(false)
  const [query,setQuery]=useState('')
  const [verifiedSaleStatus,setVerifiedSaleStatus]=useState<'pending'|'verified'|'unavailable'>('pending')
  const [sort,setSort]=useState<'recent'|'price_asc'|'price_desc'>('recent')

  const refresh=useCallback(async()=>{
    setLoading(true)
    try{
      const base=(import.meta.env.VITE_API_BASE as string|undefined)||''
      if(!/^https:\/\//.test(base)){setListings([]);setSourceReady(false);return}
      const r=await fetch(base.replace(/\/$/,'')+'/marketplace/listings',
        {cache:'no-store',signal:AbortSignal.timeout(10000)})
      if(!r.ok)throw new Error('market_index_unavailable')
      const json=await r.json() as {listings?:unknown;items?:unknown}|unknown[]
      const rows=Array.isArray(json)?json:Array.isArray(json.listings)?json.listings:json.items
      if(!Array.isArray(rows))throw new Error('market_index_invalid')
      setListings(rows.filter((item):item is Listing=>Boolean(item)&&typeof item==='object').slice(0,200))
      setSourceReady(true)
    }catch{setListings([]);setSourceReady(false)}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{if(selected==='art')void refresh()},[selected,refresh])
  const items=useMemo(()=>{
    const needle=query.trim().toLowerCase()
    const filtered=listings.filter(l=>!isPackListing(l)).filter(l=>
      !needle||[l.name,l.identifier,l.collection,l.creator].some(v=>
        String(v||'').toLowerCase().includes(needle)))
    if(sort==='price_asc')filtered.sort((a,b)=>(priceEgld(a)??Infinity)-(priceEgld(b)??Infinity))
    else if(sort==='price_desc')filtered.sort((a,b)=>(priceEgld(b)??-1)-(priceEgld(a)??-1))
    return filtered.slice(0,48)
  },[listings,query,sort])

  const navigate=(next:Shelf)=>{
    const v=new URLSearchParams(params)
    if(next==='opensea'){v.set('network','multiversx');v.set('tab','opensea')}
    else if(next==='art')v.delete('tab')
    else v.set('tab',next)
    setParams(v)
  }
  const openSeller=()=>{
    if(marketDepthRef.current)marketDepthRef.current.open=true
    const seller=document.getElementById('xa-market-sell')
    seller?.scrollIntoView({block:'start',behavior:'instant'})
    seller?.focus({preventScroll:true})
  }
  // Preserve deep links into verified listings and personal selling when the
  // editorial gallery is otherwise the simple default experience.
  useEffect(()=>{
    const reveal=()=>{if(params.has('buy')||params.has('list')||/^#xa-market-(grid|sell)$/.test(window.location.hash))marketDepthRef.current?.setAttribute('open','');if(window.location.hash==='#xa-market-live-shelf'&&selected==='art')document.getElementById('xa-market-live-shelf')?.scrollIntoView({block:'start',behavior:'instant'});if(window.location.hash==='#city-purchase'&&selected==='art')document.getElementById('city-purchase')?.scrollIntoView({block:'start',behavior:'instant'})}
    reveal();window.addEventListener('hashchange',reveal)
    return()=>window.removeEventListener('hashchange',reveal)
  },[params,selected])
  // Preserve bookmarked pack links, but place agent products in their own space.
  if(selected==='packs')return <Navigate replace to={{pathname:'/intelligence/agents',search:params.toString()?'?'+params.toString():''}}/>
  return <div className={"xa-page xa-marketplace animate-fade-in space-y-6 pb-24 max-w-6xl mx-auto"+(selected==='art'?" xa-marketplace--art":"")}>
    <div className="xa-market-network-row"><NetworkSelector/></div>
    {selected!=='art'&&<header className="xa-marketplace-hero">
      <div className="xa-marketplace-hero__copy">
        <p className="xa-marketplace-hero__eyebrow">{c('marketHeroEyebrow')}</p>
        <h1>{c('marketHeroTitleA')}<span>{c('marketHeroTitleB')}</span></h1>
        <p className="xa-marketplace-hero__lead">{c('marketHeroLead')}</p>
        <div className="xa-marketplace-hero__actions">
          <a href="#xa-market-grid" className="xa-marketplace-hero__primary">
            {c('marketPrimaryCta')} <span aria-hidden="true">↓</span>
          </a>
          <Link to="/studio" className="xa-marketplace-hero__secondary">
            {c('marketStudioCta')} <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <nav className="xa-marketplace-hero__links" aria-label={c('marketSecondaryLabel')}>
          <Link to="/rwa">{c('marketPhysicalLink')}</Link>
          <Link to="/auction">{c('marketAuctionPreview')}</Link>
        </nav>
      </div>
      <div className="xa-marketplace-hero__index" aria-hidden="true">
        <span className="xa-marketplace-hero__index-label">{c('marketIndexLabel')}</span>
        <div><span>01</span><strong>{c('marketIndexDigital')}</strong></div>
        <div><span>02</span><strong>{c('marketIndexPhysical')}</strong></div>
        <div><span>03</span><strong>{c('marketIndexCreative')}</strong></div>
      </div>
    </header>}



    {selected==='art'&&<FeaturedArtGallery><MarketplaceLiveShelf onList={openSeller} onQuotes={setVerifiedQuotes}/><details className="xa-historical-sale" open={params.get('buy')==='2'||undefined}><summary>BlackArtPass · ASFT-a6273a-01 · {artMarketCopy(lang,'receipt')}</summary><section className="xa-direct-nft-sale" aria-label="MultiversX mainnet NFT"><div className="xa-direct-nft-media"><img src="https://media.multiversx.com/nfts/asset/QmTHS7wWXdTrLWbJUNoZy3u88ENX3K9rLY71G2LaagUg6Q" alt="BlackArtPass" decoding="async" onError={e=>{e.currentTarget.hidden=true}}/><h2>BlackArtPass</h2><a href="https://explorer.multiversx.com/nfts/ASFT-a6273a-01" target="_blank" rel="noopener noreferrer">ASFT-a6273a-01 ↗</a></div><MarketplaceVerifiedBuy onQuoteStatus={setVerifiedSaleStatus}/></section></details></FeaturedArtGallery>}

    <section className="xa-marketplace-categories" id="xa-market-categories" aria-labelledby="xa-market-categories-title">
      <div className="xa-marketplace-categories__heading">
        <h2 id="xa-market-categories-title">{c('marketExploreTitle')}</h2>
        <p>{c('marketExploreIntro')}</p>
      </div>
      <nav aria-label={c('marketCategoriesLabel')} className="xa-marketplace-categories__grid">
        {SHELVES.map((s,i)=><button key={s.id} type="button" onClick={()=>navigate(s.id)}
          aria-current={selected===s.id?'page':undefined}
          className={'xa-marketplace-category'+(selected===s.id?' is-active':'')}>
          <span className="xa-marketplace-category__number">{String(i+1).padStart(2,'0')}</span>
          <strong>{c(s.name)}</strong>
          <span className="xa-marketplace-category__summary">{c(s.summary)}</span>
        </button>)}
      </nav>
    </section>

    {selected==='art'&&<details className="xa-market-depth" ref={marketDepthRef}>
      <summary><strong>{c('simpleMarketAll')}</strong><small>{c('simpleMarketAllDesc')}</small></summary>
      <div className="xa-market-depth-content"><MarketplaceDiscoveryGrid
      verifiedQuotes={verifiedQuotes} listings={items} sourceReady={sourceReady} loading={loading} query={query} sort={sort} verifiedSaleStatus={verifiedSaleStatus}
      onQuery={setQuery} onSort={setSort} onRefresh={()=>void refresh()}
    />

    <section id="xa-market-sell" tabIndex={-1} className="space-y-3 rounded-2xl border border-white/10 p-3 sm:p-5" aria-label={c('simpleMarketSellTitle')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-semibold">{c('simpleMarketSellTitle')}</h2>
          <p className="text-sm text-zinc-400">{c('simpleMarketSellDesc')}</p></div>
        <Link to="/portfolio" className="btn-secondary text-sm">{c('navWallet')}</Link>
      </div>
      <MyOwnedNftsPanel />
    </section>

    <details className="xa-market-tech"
      onToggle={e=>setShowTech(e.currentTarget.open)}>
      <summary>{c('marketGridTechTitle')}</summary>
      {showTech&&<div><LiaAndEscrowNfts /><ExistingNftReadiness /></div>}
    </details></div></details>}

    <p className="xa-marketplace-status" role="note">
      <span className="xa-marketplace-status__dot" aria-hidden="true" />
      <span>
        {c('marketStatusPrefix')}: {c(live?'marketStatusLive':'marketStatusOff')}.
        {c('marketStatusOwnership')}
      </span>
    </p>

    {selected==='opensea'&&<OpenSeaCollectionPanel />}

    {(selected==='art'||selected==='rwa')&&<details className="xa-market-tech" onToggle={e=>setShowMarketData(e.currentTarget.open)}><summary>{c('analytics')}</summary><Link className="xa-text-link" to="/explore/analytics">{c('analytics')} →</Link>{showMarketData&&<ArtpriceOfficialPanel/>}</details>}

    {selected==='rwa'&&<section className="space-y-4" aria-label="Œuvres physiques">
      <div>
        <h2 className="text-lg font-semibold text-white">Art physique · provenance & livraison</h2>
        <p className="mt-1 text-xs text-zinc-400">La certification, la vente et la réception sont trois étapes distinctes.</p>
      </div>
      <RwaPhysicalPanel />
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ['01','Certifier','Photo originale, technique, dimensions, empreinte et certificat.'],
          ['02','Documenter','Dossier de provenance et prix de vente distincts de l’analyse du marché. Aucune vente directe active.'],
          ['03','Attester','Transport et réception nécessitent des preuves indépendantes ; service logistique indisponible.'],
        ].map(step=><div key={step[0]} className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
          <p className="text-xs font-mono text-amber-300">{step[0]}</p>
          <p className="mt-2 font-semibold text-white text-sm">{step[1]}</p>
          <p className="mt-1 text-xs text-zinc-400">{step[2]}</p>
        </div>)}
      </div>
      <p className="rounded-xl border border-amber-500/20 p-3 text-xs text-amber-100">
        Aucun marchand tiers ni paiement externe n’est connecté à ce catalogue.
        Les archives de ventes et les prix du marché nécessitent une source et une licence vérifiées.
        Les NFT et la propriété matérielle restent juridiquement distincts.
      </p>
      <Link to="/rwa" className="btn-primary inline-flex min-h-[44px] items-center px-4 text-sm">
        Enregistrer ou suivre mon œuvre
      </Link>
    </section>}


    {selected==='art'&&<MerchCollectionPanel/>}
    <MainnetJourney current="market" />

    <footer className="flex flex-wrap gap-3 border-t border-white/10 pt-5 text-xs text-zinc-400">
      <Link to="/studio" className="hover:text-cyan-200">Creator Studio</Link>
      <Link to="/marketplace?tab=opensea" className="hover:text-cyan-200">OpenSea · Solana</Link>
      <Link to="/rwa" className="hover:text-cyan-200">Provenance RWA</Link>
      <Link to="/museum" className="hover:text-cyan-200">Musée</Link>
      <Link to="/auction" className="hover:text-cyan-200">Enchères</Link>
      <Link to="/agents" className="hover:text-cyan-200" title={c('marketShelfPacksSummary')}>{c('marketShelfPacksName')}</Link>
      <span className="text-zinc-600">xArtists · Aucun achat sans contrôle wallet/contrat</span>
    </footer>
  </div>
}

