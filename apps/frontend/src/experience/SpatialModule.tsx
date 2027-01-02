import {SpatialQuoteBoundary} from './SpatialQuoteBoundary'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useNavigate,useLocation} from 'react-router-dom'
import {modules,type Module} from './modules'
import {useCopy} from './state'
import {spatialPlace} from './spatialPlace'
import {isClassicSpatialRoute,isExplicitMarketplace3d} from './spatialMode.mjs'
import {useI18n} from '../i18n/I18nContext'
import './spatial-module.css'
import {chromeCopy} from './chromeCopy'

/** One shared city, one native service instance: no duplicate wallet/provider tree. */
export default function SpatialModule({module:m,children}:{module:Module,children:ReactNode}){
 const c=useCopy(),{lang}=useI18n(),fr=lang==='fr',navigate=useNavigate(),{search,hash,pathname}=useLocation()
 const params=new URLSearchParams(search),place=spatialPlace(m.id,params.get('place')),world=params.get('world'),classic=isClassicSpatialRoute(m.id,params)
 // Resolve automatic 3D before child effects, so no market request slips
 // through the first render on desktop or on switching to the native terminal.
 const hasMedia=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'
 const matches=(query:string)=>hasMedia()&&window.matchMedia(query).matches
 const [enabled,setEnabled]=useState(()=>hasMedia()&&!matches('(prefers-reduced-motion: reduce)')&&!matches('(max-width: 700px)')),[compact,setCompact]=useState(()=>matches('(max-width: 700px)')),[serviceOpen,setServiceOpen]=useState(false),[expanded,setExpanded]=useState(false),serviceButton=useRef<HTMLButtonElement>(null),frame=useRef<HTMLIFrameElement>(null),service=useRef<HTMLDivElement>(null)
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),mobile=window.matchMedia('(max-width: 700px)');const sync=()=>{setCompact(mobile.matches);setEnabled(!media.matches&&!mobile.matches)};sync();media.addEventListener('change',sync);mobile.addEventListener('change',sync);return()=>{media.removeEventListener('change',sync);mobile.removeEventListener('change',sync)}},[])
 const gallerySimple=m.id==='gallery-builder'&&world!=='3d'
 const show=!classic&&!gallerySimple&&(enabled||world==='3d'||isExplicitMarketplace3d(m.id,params))
 const toggleService=(open:boolean)=>{setServiceOpen(open);frame.current?.contentWindow?.postMessage({type:'xa:spatial-pause',paused:open},window.location.origin)}
 useEffect(()=>{setServiceOpen(false);frame.current?.contentWindow?.postMessage({type:'xa:spatial-pause',paused:false},window.location.origin)},[pathname])
 useEffect(()=>{if(!show){setServiceOpen(false);setExpanded(false)}},[show])
 useEffect(()=>{setExpanded(false)},[m.id])
 const returnToPlace=()=>{toggleService(false);serviceButton.current?.focus({preventScroll:true})}
 useEffect(()=>{if(serviceOpen)service.current?.focus({preventScroll:true})},[serviceOpen])
 useEffect(()=>{
  if(!show)return
  const receive=(event:MessageEvent)=>{
   if(event.origin!==window.location.origin||event.source!==frame.current?.contentWindow||event.data?.type!=='xa:open-spatial-service')return
   const dest=modules.find(item=>item.id===event.data.id)
   if(!dest)return
   if(dest.id!==m.id){navigate(dest.path+'?world=3d');return}
   toggleService(true)
  }
  window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive)
 },[m.id,navigate,show])
 const setMode=(page:boolean)=>{const p=new URLSearchParams(search);if(page)p.set('world','page');else{if(p.get('view')==='page')p.delete('view');p.set('world','3d');setEnabled(true)}navigate({pathname,search:p.toString()?'?'+p.toString():'',hash},{replace:true,preventScrollReset:true})}
 const actions=<div className="xa-spatial-actions"><button type="button" onClick={()=>setMode(show)}>{show?(chromeCopy(lang,'classic')):(chromeCopy(lang,'enable3d'))}</button>{show&&<button type="button" aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?(chromeCopy(lang,'reduceScene')):(chromeCopy(lang,'expandScene'))}</button>}<a href={'/game/?place='+encodeURIComponent(place)+(fr&&!params.has('lang')?'':'&lang='+lang)}>{chromeCopy(lang,'fullCity')}</a>{show&&<a href={'/game/heritage/world-atlas/?lang='+encodeURIComponent(lang)}>{chromeCopy(lang,'worldMap')}</a>}</div>
 return <div className={"xa-spatial-module"+(!show?" xa-spatial-classic":" xa-spatial-cinematic")+(compact&&!show?" xa-spatial-compact":"")} dir={show?(lang==='ar'?'rtl':'ltr'):undefined}>
  {!gallerySimple&&<section className={"xa-spatial-place"+(show&&expanded?" xa-spatial-expanded":"")} aria-label="xArtists 3D">
   <div className="xa-spatial-top"><div className="xa-spatial-identity"><small style={{display:"inline-flex",alignItems:"center",gap:6}}><img src="/brands/xartists-dimension.svg" alt="" width={28} height={19}/>{show?"xArtists 3D":chromeCopy(lang,"classic")}</small>{show&&<h2>{c(m.label)}</h2>}</div>{show&&compact?<details className="xa-spatial-options"><summary>{chromeCopy(lang,'navigationMenu')}</summary>{actions}</details>:actions}</div>
   {show&&<div className="xa-spatial-console"><details className="xa-spatial-guide"><summary>{chromeCopy(lang,'controls')}</summary><div className="xa-spatial-brief" aria-label={chromeCopy(lang,'roomGuide')}><span>{chromeCopy(lang,'room1')}</span><span>{chromeCopy(lang,'room2')}</span><span>{chromeCopy(lang,'room3')}</span><span>{chromeCopy(lang,'viewControls')}</span></div></details><button type="button" ref={serviceButton} className="xa-spatial-service-link" onClick={()=>{if(show)toggleService(true);else{service.current?.focus({preventScroll:true});service.current?.scrollIntoView({block:'start',behavior:'instant'})}}}>{chromeCopy(lang,'useService')}</button></div>}
   {show&&<iframe key={place} ref={frame} className="xa-spatial-frame" title={'xArtists — '+c(m.label)} src={'/game/?place='+encodeURIComponent(place)+'&embed=page'+(fr&&!params.has('lang')?'':'&lang='+lang)} loading="lazy" onLoad={()=>{if(serviceOpen)frame.current?.contentWindow?.postMessage({type:'xa:spatial-pause',paused:true},window.location.origin)}} referrerPolicy="same-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/>}
  </section>}
  <div ref={service} className={show&&serviceOpen?"xa-spatial-service xa-spatial-service-open":"xa-spatial-service"} tabIndex={-1} onKeyDown={event=>{if(serviceOpen&&event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();returnToPlace()}}}>{show&&serviceOpen&&<div className="xa-spatial-service-bar"><strong>xArtists / {c(m.label)}</strong><button type="button" onClick={returnToPlace}>{chromeCopy(lang,'returnPlace')}</button></div>}<SpatialQuoteBoundary active={show}>{children}</SpatialQuoteBoundary></div>
 </div>
}
