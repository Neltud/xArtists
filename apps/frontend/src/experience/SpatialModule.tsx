import {SpatialQuoteBoundary} from './SpatialQuoteBoundary'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useNavigate,useLocation} from 'react-router-dom'
import {modules,type Module} from './modules'
import {useCopy} from './state'
import {spatialPlace} from './spatialPlace'
import {useI18n} from '../i18n/I18nContext'
import './spatial-module.css'

/** One shared city, one native service instance: no duplicate wallet/provider tree. */
export default function SpatialModule({module:m,children}:{module:Module,children:ReactNode}){
 const c=useCopy(),{lang}=useI18n(),fr=lang==='fr',navigate=useNavigate(),{search,hash,pathname}=useLocation()
 const params=new URLSearchParams(search),place=spatialPlace(m.id,params.get('place')),world=params.get('world'),classic=world==='page'||params.get('view')==='page'
 // Resolve automatic 3D before child effects, so no market request slips
 // through the first render on desktop or on switching to the native terminal.
 const hasMedia=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'
 const matches=(query:string)=>hasMedia()&&window.matchMedia(query).matches
 const [enabled,setEnabled]=useState(()=>hasMedia()&&!matches('(prefers-reduced-motion: reduce)')&&!matches('(max-width: 700px)')),[compact,setCompact]=useState(()=>matches('(max-width: 700px)')),[serviceOpen,setServiceOpen]=useState(false),[expanded,setExpanded]=useState(false),serviceButton=useRef<HTMLButtonElement>(null),frame=useRef<HTMLIFrameElement>(null),service=useRef<HTMLDivElement>(null)
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),mobile=window.matchMedia('(max-width: 700px)');const sync=()=>{setCompact(mobile.matches);setEnabled(!media.matches&&!mobile.matches)};sync();media.addEventListener('change',sync);mobile.addEventListener('change',sync);return()=>{media.removeEventListener('change',sync);mobile.removeEventListener('change',sync)}},[])
 const gallerySimple=m.id==='gallery-builder'&&world!=='3d'
 const show=!classic&&!gallerySimple&&(enabled||world==='3d')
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
 return <div className={"xa-spatial-module"+(!show?" xa-spatial-classic":"")+(compact&&!show?" xa-spatial-compact":"")}>
  {!gallerySimple&&<section className={"xa-spatial-place"+(show&&expanded?" xa-spatial-expanded":"")} aria-label="xArtists 3D">
   <div className="xa-spatial-top"><div><small style={{display:"inline-flex",alignItems:"center",gap:6}}><img src="/brands/xartists-dimension.svg" alt="" width={28} height={19}/>{show?"xArtists 3D":fr?"Mode classique":"Classic view"}</small>{show&&<h2>{c(m.label)}</h2>}</div><div className="xa-spatial-actions"><button type="button" onClick={()=>setMode(show)}>{show?(fr?'Mode classique':'Classic view'):(fr?'Activer la 3D':'Enable 3D')}</button>{show&&<button type="button" aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?(fr?'Réduire la scène':'Reduce scene'):(fr?'Agrandir la scène':'Expand scene')}</button>}<a href={'/game/?place='+encodeURIComponent(place)+(fr&&!params.has('lang')?'':'&lang='+lang)}>{fr?'Ville plein écran':'Full-screen city'}</a></div></div>
   {show&&<details className="xa-spatial-guide"><summary>{fr?'Commandes':'Controls'}</summary><div className="xa-spatial-brief" aria-label={fr?'Repères dans la salle':'Room guide'}><span>{fr?'01 · Explore la salle':'01 · Explore the room'}</span><span>{fr?'02 · Cherche les repères violets':'02 · Find the violet markers'}</span><span>{fr?'03 · Utilise le terminal vert':'03 · Use the green terminal'}</span><span>{fr?'Vue 3e personne · molette / pincement / + −':'Third-person view · wheel / pinch / + −'}</span></div></details>}
   {show&&<iframe key={place} ref={frame} className="xa-spatial-frame" title={'xArtists — '+c(m.label)} src={'/game/?place='+encodeURIComponent(place)+'&embed=page'+(fr&&!params.has('lang')?'':'&lang='+lang)} loading="lazy" onLoad={()=>{if(serviceOpen)frame.current?.contentWindow?.postMessage({type:'xa:spatial-pause',paused:true},window.location.origin)}} referrerPolicy="same-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/>}
   {show&&<button type="button" ref={serviceButton} className="xa-spatial-service-link" onClick={()=>{if(show)toggleService(true);else{service.current?.focus({preventScroll:true});service.current?.scrollIntoView({block:'start',behavior:'instant'})}}}>{fr?'Utiliser le service':'Use service'}</button>}
  </section>}
  <div ref={service} className={show&&serviceOpen?"xa-spatial-service xa-spatial-service-open":"xa-spatial-service"} tabIndex={-1} onKeyDown={event=>{if(serviceOpen&&event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();returnToPlace()}}}>{show&&serviceOpen&&<div className="xa-spatial-service-bar"><strong>xArtists / {c(m.label)}</strong><button type="button" onClick={returnToPlace}>{fr?'Retour au lieu':'Return to place'}</button></div>}<SpatialQuoteBoundary active={show}>{children}</SpatialQuoteBoundary></div>
 </div>
}
