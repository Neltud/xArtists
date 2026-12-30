import {Suspense,useCallback,useEffect,useRef,useState} from 'react'
import {PageLink as Link} from './PageLink'
import {useParams,useSearchParams} from 'react-router-dom'
import {modules,type Group,type Module} from './modules'
import {isSoftLaunchVisible,showLabModules} from './softLaunch'
import { publicStage, PUBLIC_STAGE_ORDER, type PublicStage } from './publicReadiness'
import {AREAS,PRIMARY_AREAS,MODULE_PLACEMENT,areaFor,areaDefinition,moduleLabel,navigationRank,contextualModules,type AreaId} from './informationArchitecture'
import {useCopy} from './state'
import {useI18n} from '../i18n/I18nContext'
import Icon from './Icon'
import ContextInformation from './ContextInformation'
import ModuleJourney from './ModuleJourney'
import {universeFor,universeLinks} from './universesV3'
import {matchesModuleSearch} from './moduleSearch'
import RouteErrorBoundary from '../components/RouteErrorBoundary'
import MainnetJourney from '../components/MainnetJourney'
import { MultiversXProvider } from '../context/MultiversXContext'
const API='https://api.multiversx.com'

export function Loader(){const c=useCopy();return <div className="xa-loading" role="status"><span className="xa-loader"/><span>{c('commonLoading')}</span></div>}
export function StageBadge({stage}:{stage:PublicStage}){const c=useCopy();return <span className="xa-module-status" data-stage={stage}><span className="xa-module-status-dot"/>{c(stage==='browse'?'stageBrowse':stage==='preview'?'stagePreview':'stageRoadmap')}</span>}
export function ModuleCard({module:m,index=0}:{module:Module;index?:number}){const c=useCopy(),stage=publicStage(m.id);return <Link className="xa-module-card" to={m.path}><div className="xa-card-top"><span className="xa-module-icon"><Icon name={m.icon} size={23}/></span><span className="xa-card-number">{String(index+1).padStart(2,'0')}</span><Icon name="diagonal" size={17}/></div><h3>{c(moduleLabel(m))}</h3><div className="xa-card-tags"><span>{c(areaDefinition(areaFor(m.id)).label)}</span></div><StageBadge stage={stage}/></Link>}
export function NetworkStrip(){
 const c=useCopy(),{lang}=useI18n(),[data,setData]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState(false)
 const load=useCallback(()=>{const abort=new AbortController();setLoading(true);setError(false);const timer=setTimeout(()=>abort.abort(),10000);Promise.all([fetch(`${API}/economics`,{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}),fetch(`${API}/stats`,{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.json()})]).then(([e,s])=>setData({...e,epoch:s.epoch})).catch(()=>setError(true)).finally(()=>{setLoading(false);clearTimeout(timer)});return()=>{abort.abort();clearTimeout(timer)}},[])
 useEffect(load,[load])
 const nf=new Intl.NumberFormat(lang,{maximumFractionDigits:2}),valid=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)
 return <section className="xa-network-strip" aria-label={c('liveData')}><div className="xa-network-brand"><span className="xa-network-glyph">✳</span><div><b>MultiversX</b><small>{c('liveData')}</small></div></div><div><span>{c('price')}</span><b>{valid(data?.price)?new Intl.NumberFormat(lang,{style:'currency',currency:'USD',maximumFractionDigits:2}).format(data.price):loading?'···':'—'}</b></div><div><span>{c('supply')}</span><b>{valid(data?.circulatingSupply)?nf.format(data.circulatingSupply):loading?'···':'—'}<small>EGLD</small></b></div><div><span>{c('block')}</span><b>{valid(data?.epoch)?nf.format(data.epoch):loading?'···':'—'}</b></div><button className="xa-icon-button" onClick={load} disabled={loading} aria-label={c('refresh')} title={error?c('unavailable'):c('refresh')}><Icon name="refresh" size={17}/></button>{error&&<small className="xa-data-status" role="status">{c('unavailable')}</small>}</section>
}
export function Home(){
 const c=useCopy(), {lang}=useI18n(), fr=lang==='fr',[gameParams]=useSearchParams()
 return <div className="xa-container xa-first-visit xa-workspace-home xa-editorial-v3">
  <section className="xa-first-hero xa-home-editorial" aria-labelledby="xa-first-title"><div className="xa-home-editorial-copy">
   <p className="xa-eyebrow">xArtists · {fr?'Explore. Crée. Construis.':'Explore. Create. Build.'}</p>
   <h1 id="xa-first-title">{c('navHomeTitle')}</h1>
   <p className="xa-first-lead">{c('navHomeIntro')}</p>
  <section className="xa-home-feature" aria-labelledby="xa-culture-city-title">
   <a href={'/game/'+(lang==='fr'&&!gameParams.has('lang')?'':'?lang='+lang)} className="xa-home-feature-card" data-feature="culture-city">
    <span className="xa-home-feature-badge"><img src="/brands/xartists-dimension.svg" alt="" width="31" height="22"/>xArtists · ALPHA</span>
    <h2 id="xa-culture-city-title">{fr?'L’expérience culturelle en 3D':'The cultural 3D experience'}</h2>
    <p>{fr?'Explorez une ville culturelle, découvrez ses quêtes et ses univers. Alpha gratuite, sans wallet ni paiement.':'Explore a cultural city, discover its quests and worlds. Free alpha, no wallet or payment required.'}</p>
    <span className="xa-home-feature-cta">{fr?'Entrer dans la ville':'Enter the city'}<Icon name="arrow" size={18}/></span>
   </a>
  </section>
   <div className="xa-first-actions xa-classic-alternatives"><a className="xa-text-link" href="#xa-first-what">{fr?'Autres services':'Other services'}<Icon name="arrow" size={16}/></a><Link className="xa-text-link" to="/marketplace">{fr?'Découvrir les œuvres':'Discover artworks'}<Icon name="diagonal" size={16}/></Link></div>
  </div><figure className="xa-home-editorial-art xa-classic-home-art">
    <Link to="/explore/museum" className="xa-home-artwork" aria-label={fr?'Découvrir les œuvres originales':'Discover the original artworks'}>
      <img src="/art/drive/xArtists0291.png" alt="xArtists 0291" decoding="async"/>
      <span className="xa-home-artwork-caption"><span>xArtists 0291 · {fr?'Collection originale':'Original collection'}</span><Icon name="diagonal" size={15}/></span>
    </Link>
    <figcaption>{fr?'Deux autres œuvres à découvrir sur MultiversX :':'Two other works to discover on MultiversX:'} <a href="https://explorer.multiversx.com/nfts/ALISTOR-a646bc-03" target="_blank" rel="noopener noreferrer">TRANSMUNDO 03 ↗</a> · <a href="https://explorer.multiversx.com/nfts/BGG-2b627c-05" target="_blank" rel="noopener noreferrer">Line Up #03 ↗</a></figcaption>
   </figure></section>
  <section className="xa-first-journeys" aria-labelledby="xa-first-what"><div className="xa-first-heading"><h2 id="xa-first-what" tabIndex={-1}>{c('navHomeChoose')}</h2><Link to={'/guide?world=page&lang='+lang} className="xa-text-link">{c('help')}<Icon name="arrow" size={16}/></Link></div>
   <div className="xa-v3-universes">
    {PRIMARY_AREAS.map(area=>{
     switch(area.id){
      case 'art':return <Link key={area.id} to="/explore/museum" className="xa-v3-world" data-world="gallery"><span>{c('navArt')}</span><strong>Art World</strong><p>{fr?'Visiter les galeries 3D.':'Visit the 3D galleries.'}</p><Icon name="diagonal" size={24}/></Link>
      case 'studio':return <Link key={area.id} to="/studio" className="xa-v3-world" data-world="studio"><span>{c('navStudio')}</span><strong>Studio</strong><p>{fr?'Préparer et présenter une œuvre.':'Prepare and present an artwork.'}</p><Icon name="diagonal" size={24}/></Link>
      case 'intelligence':return <Link key={area.id} to="/intelligence/xorus" className="xa-v3-world" data-world="intelligence"><span>{c('navAgents')}</span><strong>xOrus</strong><p>{fr?'Lire les observations de marché.':'Read the market observations.'}</p><Icon name="diagonal" size={24}/></Link>
      case 'ecosystem':return <Link key={area.id} to="/finance" className="xa-v3-world" data-world="ecosystem"><span>{c('navEcosystem')}</span><strong>TRO &amp; DAO</strong><p>{c('navEcosystemDesc')}</p><Icon name="diagonal" size={24}/></Link>
     }
    })}
   </div>
  </section>
  <details className="xa-home-more"><summary>{c('simpleHomeMore')}</summary><section className="xa-home-workflow" aria-labelledby="xa-home-workflow-title"><div><p className="xa-eyebrow">{c('navStudio')}</p><h2 id="xa-home-workflow-title">{c('welcomeExhibit')}</h2><p>{c('welcomeExhibitDesc')}</p></div><nav aria-label={c('navStudio')}>{contextualModules(modules,'studio').map(m=><Link to={m.path} key={m.id}><Icon name={m.icon} size={20}/><span>{c(moduleLabel(m))}</span><StageBadge stage={publicStage(m.id)}/><Icon name="arrow" size={16}/></Link>)}</nav></section></details>
  <div className="xa-home-utilities"><Link to="/wallet" className="xa-home-personal"><Icon name="wallet" size={18}/>{c('navWallet')}<Icon name="arrow" size={16}/></Link><Link to="/offres">{c('navAgentCatalogue')}<Icon name="arrow" size={16}/></Link><Link to="/directory">{c('directory')}<Icon name="search" size={16}/></Link><Link to="/roadmap">{c('roadmapLabel')}<Icon name="arrow" size={16}/></Link></div>
  <details className="xa-first-details"><summary>{c('navHelpProject')}</summary><MainnetJourney current="home"/><p>{c('welcomeMx')}. {c('welcomeOpenSea')}. {c('welcomeEuros')}. {c('welcomeNoBridge')}</p><Link to="/marketplace?tab=opensea" className="xa-text-link">{c('welcomeOpenSea')}<Icon name="arrow" size={14}/></Link></details>
 </div>
}
const LEGACY_GROUP_AREA:Record<Group,AreaId>={explore:'art',create:'studio',intelligence:'intelligence',finance:'ecosystem',workspace:'wallet'}
export function GroupPage({group}:{group:Group}){
 const c=useCopy(),area=areaDefinition(LEGACY_GROUP_AREA[group])
 const list=modules.filter(m=>areaFor(m.id)===area.id&&isSoftLaunchVisible(m)).sort((a,b)=>navigationRank(a.id)-navigationRank(b.id))
 return <div className={"xa-container xa-group-page xa-group-"+area.id}><div className="xa-page-intro"><div><div className="xa-breadcrumb"><Link to="/">xArtists</Link><Icon name="chevron" size={12}/><span>{c(area.label)}</span></div><h1>{c(area.label)}</h1><p>{c(area.description)}</p></div></div><div className="xa-module-grid">{list.map((m,i)=><ModuleCard module={m} index={i} key={m.id}/>)}</div><p className="xa-area-more"><Link className="xa-text-link" to={`/directory?area=${area.id}&lab=1`}>{c('navMore')}<Icon name="arrow" size={17}/></Link></p></div>
}
export function Directory(){
 const c=useCopy(),{lang}=useI18n(),[params,setParams]=useSearchParams()
 const oldGroup=params.get('group') as Group|null
 const requestedArea=params.get('area')||(oldGroup&&LEGACY_GROUP_AREA[oldGroup])
 const area=AREAS.some(a=>a.id===requestedArea)?requestedArea!:'all',q=params.get('q')||'',stage=params.get('stage')||'all'
 const set=(key:string,val:string)=>setParams(p=>{const next=new URLSearchParams(p);next.delete('group');val&&val!=='all'?next.set(key,val):next.delete(key);return next},{replace:true})
 // Explicit inventory mode is entered from roadmap totals; includes legacy routes, without granting access.
 const inventory=params.get('inventory')==='1'
 const lab=showLabModules(),hasFilters=inventory||area!=='all'||q.trim().length>0||stage!=='all'
 const list=modules.filter(m=>(inventory||isSoftLaunchVisible(m,lab))&&(area==='all'||areaFor(m.id)===area)&&matchesModuleSearch(q,[c(moduleLabel(m)),c(m.label),c(areaDefinition(areaFor(m.id)).label),...m.tags,m.path,...m.aliases],lang)&&(stage==='all'||publicStage(m.id)===stage)).sort((a,b)=>navigationRank(a.id)-navigationRank(b.id))
 return <div className="xa-container xa-directory-page">
  <div className="xa-page-intro"><div><div className="xa-eyebrow">xArtists</div><h1>{c('directory')}</h1><p>{c('navHomeIntro')}</p>{inventory&&<p role="status">{lang==='fr'?'Inventaire complet : inclut les parcours historiques et les services non actifs. Aucun accès supplémentaire.':'Complete inventory: includes historical routes and inactive services. No additional access.'}</p>}</div><span className="xa-directory-count" role="status" aria-live="polite">{list.length}<small>{c('modules')}</small></span></div>
  <div className="xa-directory-controls xa-directory-simple-controls">
   <label className="xa-filter-search"><Icon name="search" size={17}/><input type="search" value={q} onChange={e=>set('q',e.target.value)} placeholder={c('search')} aria-label={c('search')}/></label>
   <label className="xa-directory-area-field"><span>{c('filter')}</span><select value={area} onChange={e=>set('area',e.target.value)}><option value="all">{c('all')}</option>{AREAS.filter(a=>inventory||lab||a.id!=='operations'||area===a.id).map(a=><option key={a.id} value={a.id}>{c(a.label)}</option>)}</select></label>
   {hasFilters&&<button type="button" className="xa-directory-reset" onClick={()=>setParams(p=>{const next=new URLSearchParams(p);for(const key of ['group','area','q','stage','inventory'])next.delete(key);return next},{replace:true})}>{c('directoryReset')}</button>}
  </div>
  <details className="xa-directory-options" open={stage!=='all'||undefined}><summary>{c('navMore')}</summary><label className="xa-directory-advanced-toggle"><input type="checkbox" checked={lab} onChange={e=>setParams(p=>{const next=new URLSearchParams(p);if(e.target.checked)next.set('lab','1');else{next.set('lab','0');try{localStorage.removeItem('xa_show_lab')}catch{}}return next},{replace:true})}/>{c('advancedModules')}</label><div className="xa-directory-stage-controls" role="group" aria-label={c('roadmapLabel')}>{(['all',...PUBLIC_STAGE_ORDER] as const).map(item=><button type="button" key={item} aria-pressed={stage===item} onClick={()=>set('stage',item)}>{c(item==='all'?'stageAll':item==='browse'?'stageBrowse':item==='preview'?'stagePreview':'stageRoadmap')}</button>)}</div></details>
  {AREAS.map(a=>{const items=list.filter(m=>areaFor(m.id)===a.id);return items.length?<section className="xa-directory-area" key={a.id} aria-labelledby={`directory-${a.id}`}><header><h2 id={`directory-${a.id}`}>{c(a.label)}</h2></header><ul className="xa-directory-list">{items.map(m=><li key={m.id}><Link to={m.path}><span className="xa-module-icon"><Icon name={m.icon} size={18}/></span><strong>{c(moduleLabel(m))}</strong><StageBadge stage={publicStage(m.id)}/><Icon name="arrow" size={17}/></Link></li>)}</ul></section>:null})}
  {!list.length&&<p className="xa-empty" role="status">{c('directoryEmpty')}</p>}
 </div>
}
export function ModulePage({module:m}:{module:Module}){
 const c=useCopy(),Page=m.page,area=areaDefinition(areaFor(m.id)),[navOpen,setNavOpen]=useState(false)
 useEffect(()=>setNavOpen(false),[m.id])
 const {lang}=useI18n(),fr=lang==='fr',universe=universeFor(m.id,m.group),related=universeLinks(m.id)
 const current=MODULE_PLACEMENT[m.id],activeId=current.mergedInto??m.id
 const siblings=contextualModules(modules,m.id),additional=contextualModules(modules,m.id,true).filter(x=>!siblings.includes(x))
 const strip=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const row=strip.current
  const selected=row?.querySelector<HTMLElement>('[aria-current="page"]')
  if(!row||!selected)return
  const box=row.getBoundingClientRect(),tab=selected.getBoundingClientRect()
  if(tab.left<box.left||tab.right>box.right)row.scrollLeft+=tab.left-box.left-(box.width-tab.width)/2
 },[activeId,lang])
 const visible=siblings.slice()
 const selected=additional.find(x=>x.id===activeId)
 if(selected)visible.push(selected)
 const more=additional.filter(x=>x!==selected)
 const navLink=(x:Module)=><Link to={x.path} key={x.id} className={activeId===x.id?'active':''} aria-current={activeId===x.id?'page':undefined} onClick={e=>{
  if(x.id===m.id&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0)e.preventDefault()
  setNavOpen(false)
 }}><Icon name={x.icon} size={17}/>{c(moduleLabel(x))}</Link>
 const navigation=<nav className="xa-section-links" aria-label={c(area.label)} onKeyDown={e=>{
  if(e.key==='Escape'&&navOpen){setNavOpen(false);e.currentTarget.querySelector('button')?.focus()}
 }}>
  <div className="xa-section-line">
   <div ref={strip} className="xa-section-strip">{visible.map(navLink)}</div>
   <button type="button" aria-expanded={navOpen} aria-controls="xa-context-navigation" onClick={()=>setNavOpen(v=>!v)}>
    {c('navMore')}<Icon name="chevron" size={15}/>
   </button>
  </div>
  <div hidden={!navOpen} id="xa-context-navigation">
   {more.map(navLink)}
   <Link to={`/directory?area=${area.id}`} onClick={()=>setNavOpen(false)}><Icon name="search" size={17}/>{c('directory')}</Link>
  </div>
 </nav>
 if(m.id==='gallery-builder')return <div data-module={m.id}>{navigation}
  <ContextInformation id={m.id} fr={fr}/>
  <Suspense fallback={<Loader/>}><RouteErrorBoundary key={m.id} label={c(moduleLabel(m))}><Page/></RouteErrorBoundary></Suspense><ModuleJourney id={m.id} fr={fr}/>
 </div>
 return <div className="xa-container xa-module-page" data-module={m.id} data-universe={universe}><div className="xa-breadcrumb"><Link to="/">xArtists</Link><Icon name="chevron" size={12}/><Link to={area.to}>{c(area.label)}</Link><Icon name="chevron" size={12}/><span>{c(moduleLabel(m))}</span>{publicStage(m.id)!=='browse'&&<StageBadge stage={publicStage(m.id)}/>}</div>
  {navigation}<div className="xa-module-layout xa-section-layout">
   <div className="xa-module-content">{['analytics'].includes(m.id)&&<header className="xa-module-heading"><h1>{c(moduleLabel(m))}</h1></header>}<ContextInformation id={m.id} fr={fr}/><section className="xa-module-body" aria-label={c(moduleLabel(m))}><Suspense fallback={<Loader/>}><RouteErrorBoundary key={m.id} label={c(moduleLabel(m))}>{m.id==='hatom'?<MultiversXProvider><Page/></MultiversXProvider>:<Page/>}</RouteErrorBoundary></Suspense></section><ModuleJourney id={m.id} fr={fr}/>{related.length>0&&<nav className="xa-v3-related" aria-label={fr?'Actions associées':'Related actions'}><p>{fr?'Continuer dans cet univers':'Continue in this world'}</p>{related.map(link=><Link key={link.to} to={link.to}>{fr?link.fr:link.en}<Icon name="arrow" size={16}/></Link>)}</nav>}</div>
  </div>
 </div>
}

type Artwork={identifier:string;name?:string;collection?:string;url?:string;thumbnailUrl?:string;media?:{url?:string;thumbnailUrl?:string}[];attributes?:any;metadata?:any;creator?:string;owner?:string}
const imageOf=(n:Artwork)=>n.media?.[0]?.thumbnailUrl||n.thumbnailUrl||n.media?.[0]?.url||n.url
export function ArtworkGrid({limit=4}:{limit?:3|4}={}){const c=useCopy(),[list,setList]=useState<Artwork[]>([]),[state,setState]=useState('loading'),[attempt,setAttempt]=useState(0);useEffect(()=>{const a=new AbortController(),timer=setTimeout(()=>a.abort(),10000);setState('loading');fetch(`${API}/collections/NFTUDURI-2990b6/nfts?size=${limit}`,{signal:a.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{if(!Array.isArray(j))throw Error();setList(j);setState('ready')}).catch(()=>{if(!a.signal.aborted)setState('error');else setState('error')}).finally(()=>clearTimeout(timer));return()=>{a.abort();clearTimeout(timer)}},[attempt,limit]);return <section className="xa-artwork-section"><div className="xa-section-head"><div><div className="xa-eyebrow">NFTUDURI—2990B6</div><h2>{c('galleryLive')}</h2></div><Link to="/explore/museum" className="xa-text-link">{c('museum')}<Icon name="diagonal" size={16}/></Link></div>{state==='loading'?<div className="xa-artwork-grid" aria-busy="true">{[0,1,2,3].map(i=><div key={i} className="xa-artwork-skeleton"/>)}</div>:list.length?<div className="xa-artwork-grid">{list.map(n=><Link key={n.identifier} to={'/explore/artwork/'+encodeURIComponent(n.identifier)} className="xa-artwork-card"><div className="xa-artwork-image">{imageOf(n)?<img src={imageOf(n)} alt={n.name||n.identifier} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/>:<Icon name="cube" size={50}/>}<span>{c('details')}<Icon name="diagonal" size={15}/></span></div><div className="xa-artwork-caption"><h3>{n.name||n.identifier}</h3><Icon name="diagonal" size={16}/><small>{n.identifier}</small></div></Link>)}</div>:<div className="xa-gallery-empty"><Icon name="museum" size={38}/><p>{c('collectionUnavailable')}</p><button className="xa-button secondary" onClick={()=>setAttempt(i=>i+1)}>{c('refresh')}<Icon name="refresh" size={16}/></button></div>}</section>}
export function ArtworkDetail(){const {identifier=''}=useParams(),c=useCopy(),[n,setN]=useState<Artwork|null>(null),[state,setState]=useState('loading'),[attempt,setAttempt]=useState(0);useEffect(()=>{const a=new AbortController(),timer=setTimeout(()=>a.abort(),12000);setState('loading');setN(null);if(!/^[a-zA-Z0-9-]+$/.test(identifier)){setState('error');return()=>clearTimeout(timer)}fetch(`${API}/nfts/${encodeURIComponent(identifier)}`,{signal:a.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{setN(j);setState('ready')}).catch(()=>setState('error')).finally(()=>clearTimeout(timer));return()=>{a.abort();clearTimeout(timer)}},[identifier,attempt]);return <div className="xa-container xa-artwork-detail"><Link to="/explore" className="xa-text-link"><Icon name="arrow" size={16}/>{c('back')}</Link>{state==='loading'?<Loader/>:n?<div className="xa-artwork-detail-grid"><div className="xa-artwork-detail-image">{imageOf(n)?<img src={imageOf(n)} alt={n.name||identifier}/>:<Icon name="cube" size={100}/>}</div><div><div className="xa-eyebrow">{n.collection||'NFT'}</div><h1>{n.name||identifier}</h1><p className="xa-detail-id">{identifier}</p>{typeof n.metadata?.description==='string'&&<p className="xa-detail-description">{n.metadata.description}</p>}<a className="xa-button primary" href={`https://explorer.multiversx.com/nfts/${encodeURIComponent(identifier)}`} target="_blank" rel="noreferrer">{c('source')}<Icon name="external" size={17}/></a><Link to="/explore/market?tab=digital" className="xa-button secondary">{c('market')}<Icon name="arrow" size={17}/></Link>{n.creator&&<div className="xa-provenance"><b>{c('creator')}</b><a href={`https://explorer.multiversx.com/accounts/${n.creator}`} target="_blank" rel="noreferrer">{n.creator}<Icon name="external" size={13}/></a></div>}<div className="xa-detail-traits">{Array.isArray(n.metadata?.attributes)&&n.metadata.attributes.filter((a:any)=>a.trait_type&&a.value!=null).map((a:any,i:number)=><div key={i}><span>{a.trait_type}</span><b>{String(a.value)}</b></div>)}</div></div></div>:<div className="xa-empty"><h1>{c('unavailable')}</h1><p>{c('collectionUnavailable')}</p><button onClick={()=>setAttempt(i=>i+1)} className="xa-button secondary">{c('refresh')}</button></div>}</div>}
export function NotFound(){const c=useCopy();return <div className="xa-container xa-not-found"><div className="xa-error-number">404<span>↗</span></div><h1>{c('notFound')}</h1><p>{c('notFoundLead')}</p><Link to="/directory" className="xa-button primary">{c('directory')}<Icon name="arrow" size={18}/></Link><Link to="/" className="xa-button quiet">{c('home')}</Link></div>}
