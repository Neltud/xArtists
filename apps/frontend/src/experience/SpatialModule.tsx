import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useNavigate,useLocation} from 'react-router-dom'
import {modules,type Module} from './modules'
import {useCopy} from './state'
import {useI18n} from '../i18n/I18nContext'
import './spatial-module.css'

/** One shared city, one native service instance: no duplicate wallet/provider tree. */
export default function SpatialModule({module:m,children}:{module:Module,children:ReactNode}){
 const c=useCopy(),{lang}=useI18n(),fr=lang==='fr',navigate=useNavigate(),{search,hash,pathname}=useLocation()
 const classic=new URLSearchParams(search).get('view')==='page'
 const [enabled,setEnabled]=useState(false),frame=useRef<HTMLIFrameElement>(null),service=useRef<HTMLDivElement>(null)
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setEnabled(!media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync)},[])
 const show=enabled&&!classic
 useEffect(()=>{
  if(!show)return
  const receive=(event:MessageEvent)=>{
   if(event.origin!==window.location.origin||event.source!==frame.current?.contentWindow||event.data?.type!=='xa:open-spatial-service')return
   const dest=modules.find(item=>item.id===event.data.id)
   if(!dest)return
   if(dest.id!==m.id){navigate(dest.path);return}
   service.current?.focus({preventScroll:true});service.current?.scrollIntoView({block:'start',behavior:'instant'})
  }
  window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive)
 },[m.id,navigate,show])
 const setMode=(page:boolean)=>{const p=new URLSearchParams(search);if(page)p.set('view','page');else{p.delete('view');setEnabled(true)}navigate({pathname,search:p.toString()?'?'+p.toString():'',hash},{replace:true,preventScrollReset:true})}
 return <div className="xa-spatial-module">
  <section className="xa-spatial-place" aria-label="ART HUNTER">
   <div className="xa-spatial-top"><div><small>ART HUNTER / CULTURE CITY</small><h2>{c(m.label)}</h2><p>{fr?'Ton lieu dans la ville. Explore, puis utilise le service réel ci-dessous.':'Your place in the city. Explore, then use the real service below.'}</p></div><div className="xa-spatial-actions"><button type="button" onClick={()=>setMode(show)}>{show?(fr?'Mode classique':'Classic view'):(fr?'Activer la 3D':'Enable 3D')}</button><a href={'/game/?place='+encodeURIComponent(m.id)}>{fr?'Ville plein écran':'Full-screen city'}</a></div></div>
   {show&&<iframe key={m.id} ref={frame} className="xa-spatial-frame" title={'ART HUNTER — '+c(m.label)} src={'/game/?place='+encodeURIComponent(m.id)+'&embed=page'} loading="lazy" referrerPolicy="same-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"/>}
   <button type="button" className="xa-spatial-service-link" onClick={()=>{service.current?.focus({preventScroll:true});service.current?.scrollIntoView({block:'start',behavior:'instant'})}}>{fr?'Accéder au service réel ↓':'Open real service ↓'}</button>
  </section>
  <div ref={service} className="xa-spatial-service" tabIndex={-1}>{children}</div>
 </div>
}
