import {Suspense,useCallback,useEffect,useState} from 'react'
import {Link,useParams,useSearchParams} from 'react-router-dom'
import {modules,type Group,type Module} from './modules'
import {isSoftLaunchVisible,showLabModules} from './softLaunch'
import { publicStage, PUBLIC_STAGE_ORDER, type PublicStage } from './publicReadiness'
import {AREAS,PRIMARY_AREAS,MOBILE_AREAS,MODULE_PLACEMENT,areaFor,areaDefinition,moduleLabel,navigationRank,contextualModules,type AreaId} from './informationArchitecture'
import {useCopy} from './state'
import {useI18n} from '../i18n/I18nContext'
import Icon from './Icon'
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
 const c=useCopy(), {lang}=useI18n(), fr=lang==='fr'
 return <div className="xa-container xa-first-visit xa-workspace-home xa-editorial-v3">
  <section className="xa-first-hero xa-home-editorial" aria-labelledby="xa-first-title"><div className="xa-home-editorial-copy">
   <p className="xa-eyebrow">xArtists · Art × Création × Intelligence</p>
   <h1 id="xa-first-title">{c('navHomeTitle')}</h1>
   <p className="xa-first-lead">{c('navHomeIntro')}</p>
   <div className="xa-first-actions">
    <Link className="xa-button primary" to="/explore/museum">Art World<Icon name="arrow" size={17}/></Link>
    <Link className="xa-button secondary" to="/marketplace">{c('market')}<Icon name="diagonal" size={17}/></Link>
    <a className="xa-button secondary" href="/game/">Culture City<Icon name="arrow" size={17}/></a>
   </div>
   <p className="xa-first-privacy">{c('optional')}</p>
  </div><div className="xa-home-editorial-art">
    <a className="xa-home-artwork" href="https://explorer.multiversx.com/nfts/ALISTOR-a646bc-03" target="_blank" rel="noopener noreferrer" aria-label={c('editorialViewOnExplorer')+' : TRANSMUNDO 03'}>
     <img src="https://media.multiversx.com/nfts/asset/bafybeibimkykepq73n3wqajjjlc4yzhflkzyaxqhxw4qn364htfbxuf6te/item.jpg" alt="TRANSMUNDO 03" decoding="async" onError={e=>{e.currentTarget.hidden=true}}/>
     <span className="xa-home-artwork-caption"><span>TRANSMUNDO 03</span><Icon name="diagonal" size={15}/></span>
    </a>
    <a className="xa-home-artwork" href="https://explorer.multiversx.com/nfts/BGG-2b627c-05" target="_blank" rel="noopener noreferrer" aria-label={c('editorialViewOnExplorer')+' : Line Up #03'}>
     <img src="https://media.multiversx.com/nfts/asset/bafybeiawuydtvjnlt6qhmgtxdrs2thpi62cnkpflhmw6bedop3o4uzjp3e/item.JPG" alt="Line Up #03" decoding="async" onError={e=>{e.currentTarget.hidden=true}}/>
     <span className="xa-home-artwork-caption"><span>Line Up #03</span><Icon name="diagonal" size={15}/></span>
    </a>
   </div></section>

  <section className="xa-home-feature" aria-labelledby="xa-culture-city-title">
   <a href="/game/" className="xa-home-feature-card" data-feature="culture-city">
    <div className="xa-home-feature-badge">05 · PLAY · ALPHA</div>
    <h2 id="xa-culture-city-title">Culture City</h2>
    <p>{fr?'Jeu urbain original. Explore, quête, apprends. Sans wallet, sans paiement.':'Original urban game. Explore, quest, learn. No wallet, no payment required.'}</p>
    <span className="xa-home-feature-cta">{fr?'Entrer dans la ville':'Enter the city'}<Icon name="arrow" size={18}/></span>
   </a>
  </section>

  <section className="xa-v3-universes" aria-label={fr?'Les univers xArtists':'xArtists worlds'}>
   <Link to="/explore/museum" className="xa-v3-world" data-world="gallery"><span>01 / ART WORLD</span><strong>Art World <em>Immersive</em></strong><p>{fr?'Sept espaces 3D. Des œuvres à découvrir.':'Seven 3D spaces. Art to discover.'}</p><Icon name="diagonal" size={24}/></Link>
   <Link to="/studio" className="xa-v3-world" data-world="studio"><span>02 / CREATE</span><strong>Creator Studio <em>Pro</em></strong><p>{fr?'De votre œuvre à votre NFT.':'From your artwork to your NFT.'}</p><Icon name="diagonal" size={24}/></Link>
   <Link to="/intelligence/xorus" className="xa-v3-world" data-world="intelligence"><span>03 / INTELLIGENCE</span><strong>xOrus <em>Intelligence</em></strong><p>{fr?'Observer les marchés. Comprendre les données.':'Observe markets. Understand data.'}</p><Icon name="diagonal" size={24}/></Link>
   <Link to="/finance" className="xa-v3-world" data-world="ecosystem"><span>04 / ECOSYSTEM</span><strong>TRO <em> & DAO</em></strong><p>{c('navEcosystemDesc')}</p><Icon name="diagonal" size={24}/></Link>
  </section>

  <section className="xa-first-journeys" aria-labelledby="xa-first-what"><div className="xa-first-heading"><h2 id="xa-first-what">{c('navHomeChoose')}</h2><Link to="/guide" className="xa-text-link">{c('help')}<Icon name="arrow" size={16}/></Link></div>
   <ul className="xa-first-tiles">{PRIMARY_AREAS.map((area,i)=><li key={area.id}><Link className="xa-first-tile" to={area.to}><span className="xa-first-tile-top"><Icon name={area.icon} size={24}/><span>0{i+1}</span></span><strong>{c(area.label)}</strong><span className="xa-first-tile-desc">{c(area.description)}</span><span className="xa-first-tile-bottom">{c('open')}<Icon name="arrow" size={17}/></span></Link></li>)}</ul>
  </section>
  <details className="xa-home-more"><summary>{c('simpleHomeMore')}</summary><section className="xa-home-workflow" aria-labelledby="xa-home-workflow-title"><div><p className="xa-eyebrow">{c('navStudio')}</p><h2 id="xa-home-workflow-title">{c('welcomeExhibit')}</h2><p>{c('welcomeExhibitDesc')}</p></div><nav aria-label={c('navStudio')}>{contextualModules(modules,'studio').map(m=><Link to={m.path} key={m.id}><Icon name={m.icon} size={20}/><span>{c(moduleLabel(m))}</span><StageBadge stage={publicStage(m.id)}/><Icon name="arrow" size={16}/></Link>)}</nav></section></details>
  <div className="xa-home-utilities"><a href="/game/">Culture City — {fr?'jouer maintenant':'play now'}<Icon name="arrow" size={16}/></a><Link to="/wallet" className="xa-home-personal"><Icon name="wallet" size={18}/>{c('navWallet')}<Icon name="arrow" size={16}/></Link><Link to="/offres">{c('navAgentCatalogue')}<Icon name="arrow" size={16}/></Link><Link to="/directory">{c('directory')}<Icon name="search" size={16}/></Link><Link to="/roadmap">{c('roadmapLabel')}<Icon name="arrow" size={16}/></Link></div>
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
 const area=params.get('area')||(oldGroup&&LEGACY_GROUP_AREA[oldGroup])||'all',q=params.get('q')||'',stage=params.get('stage')||'all'
 const set=(key:string,val:string)=>setParams(p=>{const next=new URLSearchParams(p);next.delete('group');val&&val!=='all'?next.set(key,val):next.delete(key);return next},{replace:true})
 const lab=showLabModules(),hasFilters=area!=='all'||q.trim().length>0||stage!=='all'
 const list=modules.filter(m=>isSoftLaunchVisible(m,lab)&&(area==='all'||areaFor(m.id)===area)&&matchesModuleSearch(q,[c(moduleLabel(m)),c(m.label),c(areaDefinition(areaFor(m.id)).label),...m.tags,m.path,...m.aliases],lang)&&(stage==='all'||publicStage(m.id)===stage)).sort((a,b)=>navigationRank(a.id)-navigationRank(b.id))
 return <div className="xa-container xa-directory-page">
  <div className="xa-page-intro"><div><div className="xa-eyebrow">xArtists</div><h1>{c('directory')}</h1><p>{c('navHomeIntro')}</p></div><span className="xa-directory-count" role="status" aria-live="polite">{list.length}<small>{c('modules')}</small></span></div>
  <nav className="xa-directory-starters" aria-label={c('navHomeChoose')}><div className="xa-directory-starter-grid">{MOBILE_AREAS.map(item=><Link to={item.to} key={item.id} className="xa-directory-starter"><Icon name={item.icon} size={22}/><strong>{c(item.label)}</strong><small>{c(item.description)}</small></Link>)}</div></nav>
  <div className="xa-directory-controls"><div className="xa-filter-tabs" role="group" aria-label={c('filter')}><button type="button" className={area==='all'?'active':''} onClick={()=>set('area','all')} aria-pressed={area==='all'}>{c('all')}</button>{AREAS.filter(a=>lab||a.id!=='operations').map(a=><button type="button" key={a.id} className={area===a.id?'active':''} onClick={()=>set('area',a.id)} aria-pressed={area===a.id}>{c(a.label)}</button>)}</div><label className="xa-filter-search"><Icon name="search" size={17}/><input type="search" value={q} onChange={e=>set('q',e.target.value)} placeholder={c('search')} aria-label={c('search')}/></label>{hasFilters&&<button type="button" className="xa-directory-reset" onClick={()=>setParams(p=>{const next=new URLSearchParams(p);for(const key of ['group','area','q','stage'])next.delete(key);return next},{replace:true})}>{c('directoryReset')}</button>}</div>
  <details className="xa-directory-options"><summary>{c('navMore')}</summary><label className="xa-directory-advanced-toggle"><input type="checkbox" checked={lab} onChange={e=>setParams(p=>{const next=new URLSearchParams(p);if(e.target.checked)next.set('lab','1');else{next.set('lab','0');try{localStorage.removeItem('xa_show_lab')}catch{}}return next},{replace:true})}/>{c('advancedModules')}</label><div className="xa-directory-stage-controls" role="group" aria-label={c('roadmapLabel')}>{(['all',...PUBLIC_STAGE_ORDER] as const).map(item=><button type="button" key={item} aria-pressed={stage===item} onClick={()=>set('stage',item)}>{c(item==='all'?'stageAll':item==='browse'?'stageBrowse':item==='preview'?'stagePreview':'stageRoadmap')}</button>)}</div></details>
  {AREAS.map(a=>{const items=list.filter(m=>areaFor(m.id)===a.id);return items.length?<section className="xa-directory-area" key={a.id} aria-labelledby={`directory-${a.id}`}><header><h2 id={`directory-${a.id}`}>{c(a.label)}</h2><p>{c(a.description)}</p></header><div className="xa-module-grid">{items.map((m,i)=><ModuleCard module={m} index={i} key={m.id}/>)}</div></section>:null})}
  {!list.length&&<p className="xa-empty" role="status">{c('directoryEmpty')}</p>}
 </div>
}
export function ModulePage({module:m}:{module:Module}){
 const c=useCopy(),Page=m.page,area=areaDefinition(areaFor(m.id)),[navOpen,setNavOpen]=useState(false)
 const {lang}=useI18n(),fr=lang==='fr',universe=universeFor(m.id,m.group),related=universeLinks(m.id)
 const current=MODULE_PLACEMENT[m.id],activeId=current.mergedInto??m.id
 const siblings=contextualModules(modules,m.id),additional=contextualModules(modules,m.id,true).filter(x=>!siblings.includes(x))
 const navLink=(x:Module)=><Link to={x.path} key={x.id} className={activeId===x.id?'active':''} aria-current={activeId===x.id?'page':undefined} onClick={()=>setNavOpen(false)}><Icon name={x.icon} size={17}/>{c(moduleLabel(x))}</Link>
 return <div className="xa-container xa-module-page" data-module={m.id} data-universe={universe}><div className="xa-breadcrumb"><Link to="/">xArtists</Link><Icon name="chevron" size={12}/><Link to={area.to}>{c(area.label)}</Link><Icon name="chevron" size={12}/><span>{c(moduleLabel(m))}</span>{publicStage(m.id)!=='browse'&&<StageBadge stage={publicStage(m.id)}/></div>
  <div className="xa-module-layout"><aside className={`xa-module-sidebar ${navOpen?'is-open':''}`}><button className="xa-sidebar-toggle" onClick={()=>setNavOpen(!navOpen)} aria-expanded={navOpen} aria-controls="xa-context-navigation"><Icon name={area.icon} size={18}/>{c(area.label)}<Icon name="chevron" size={14}/></button><nav id="xa-context-navigation" aria-label={c(area.label)}><p className="xa-context-caption">{c('navContext')}</p>{siblings.map(navLink)}{additional.length>0&&<details key={m.id} className="xa-context-more" open={additional.some(x=>x.id===m.id)||undefined}><summary>{c('navMore')}<Icon name="chevron" size={14}/></summary>{additional.map(navLink)}</details>><div className="xa-sidebar-bottom"><Link to={`/directory?area=${area.id}`}><Icon name="search" size={17}/>{c('directory')}</Link></div></nav></aside>
   <div className="xa-module-content">{['analytics'].includes(m.id)&&<header className="xa-module-heading"><h1>{c(moduleLabel(m))}</h1></header>}<section className="xa-module-body" aria-label={c(moduleLabel(m))}><Suspense fallback={<Loader/>}><RouteErrorBoundary key={m.id} label={c(moduleLabel(m))}>{m.id==='hatom'?<MultiversXProvider><Page/></MultiversXProvider>:<Page/>}</RouteErrorBoundary></Suspense></section>{related.length>0&&<nav className="xa-v3-related" aria-label={fr?'Actions associées':'Related actions'}><p>{fr?'Continuer dans cet univers':'Continue in this world'}</p>{related.map(link=><Link key={link.to} to={link.to}>{fr?link.fr:link.en}<Icon name="arrow" size={16}/></Link>)}</nav>}</div>
  </div>
 </div>
}

type Artwork={identifier:string;name?:string;collection?:string;url?:string;thumbnailUrl?:string;media?:{url?:string;thumbnailUrl?:string}[];attributes?:any;metadata?:any;creator?:string;owner?:string}
const imageOf=(n:Artwork)=>n.media?.[0]?.thumbnailUrl||n.thumbnailUrl||n.media?.[0]?.url||n.url
export function ArtworkGrid({limit=4}:{limit?:3|4}={}){const c=useCopy(),[list,setList]=useState<Artwork[]>([]),[state,setState]=useState('loading'),[attempt,setAttempt]=useState(0);useEffect(()=>{const a=new AbortController(),timer=setTimeout(()=>a.abort(),10000);setState('loading');fetch(`${API}/collections/NFTUDURI-2990b6/nfts?size=${limit}`,{signal:a.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{if(!Array.isArray(j))throw Error();setList(j);setState('ready')}).catch(()=>{if(!a.signal.aborted)setState('error')}).finally(()=>clearTimeout(timer));return()=>{a.abort();clearTimeout(timer)}},[attempt,limit]);return <section className="xa-artwork-section"><div className="xa-section-head"><div><div className="xa-eyebrow">NFTUDURI—2990B6</div><h2>{c('galleryLive')}</h2></div><Link to="/explore/museum" className="xa-text-link">{c('museum')}<Icon name="diagonal" size={16}/></Link></div>{state==='loading'?<div className="xa-artwork-grid" aria-busy="true">{[0,1,2,3].map(i=><div key={i} className="xa-artwork-skeleton"/>)}</div>:list.length?<div className="xa-artwork-grid">{list.map(n=><Link key={n.identifier} to={'/explore/artwork/'+encodeURIComponent(n.identifier)} className="xa-artwork-card"><div className="xa-artwork-image">{imageOf(n)?<img src={imageOf(n)} alt={n.name||n.identifier} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/>:<Icon name="cube" size={50}/>}<span>{c('details')}<Icon name="diagonal" size={15}/></span></div><div className="xa-artwork-caption"><h3>{n.name||n.identifier}</h3><Icon name="diagonal" size={16}/><small>{n.identifier}</small></div></Link>)}</div>:<div className="xa-gallery-empty"><Icon name="museum" size={38}/><p>{c('collectionUnavailable')}</p><button className="xa-button secondary" onClick={()=>setAttempt(i=>i+1)}>{c('refresh')}<Icon name="refresh" size={16}/></button></div>}</section>}
export function ArtworkDetail(){const {identifier=''}=useParams(),c=useCopy(),[n,setN]=useState<Artwork|null>(null),[state,setState]=useState('loading'),[attempt,setAttempt]=useState(0);useEffect(()=>{const a=new AbortController(),timer=setTimeout(()=>a.abort(),12000);setState('loading');setN(null);if(!/^[a-zA-Z0-9-]+$/.test(identifier)){setState('error');return()=>clearTimeout(timer)}fetch(`${API}/nfts/${encodeURIComponent(identifier)}`,{signal:a.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{setN(j);setState('ready')}).catch(()=>setState('error')).finally(()=>clearTimeout(timer));return()=>{a.abort();clearTimeout(timer)}},[identifier,attempt]);return <div className="xa-container xa-artwork-detail"><Link to="/explore" className="xa-text-link"><Icon name="arrow" size={16}/>{c('back')}</Link>{state==='loading'?<Loader/>:n?<div className="xa-artwork-detail-grid"><div className="xa-artwork-detail-media">{imageOf(n)?<img src={imageOf(n)} alt={n.name||n.identifier}/>:<Icon name="cube" size={80}/></div><div className="xa-artwork-detail-meta"><h1>{n.name||n.identifier}</h1><p className="xa-artwork-id">{n.identifier}</p><a className="xa-button secondary" href={`https://explorer.multiversx.com/nfts/${encodeURIComponent(n.identifier)}`} target="_blank" rel="noopener noreferrer">{c('editorialViewOnExplorer')}<Icon name="diagonal" size={16}/></a></div></div>:<div className="xa-gallery-empty"><p>{c('collectionUnavailable')}</p><button className="xa-button secondary" onClick={()=>setAttempt(i=>i+1)}>{c('refresh')}</button></div>}</div>}
export function NotFound(){const c=useCopy();return <div className="xa-container xa-not-found"><h1>{c('notFoundTitle')}</h1><p>{c('notFoundLead')}</p><Link to="/directory" className="xa-button primary">{c('directory')}<Icon name="arrow" size={18}/></Link><Link to="/" className="xa-button quiet">{c('home')}</Link></div>}
