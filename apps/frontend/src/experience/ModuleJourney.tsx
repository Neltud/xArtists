import {useEffect,useState} from 'react'
import {useLocation} from 'react-router-dom'
import {publicStage} from './publicReadiness'
import {useI18n} from '../i18n/I18nContext'
import './module-journey.css'

type Place={id:string;serviceId:string;name:string;path:string;gameHref:string}
type Journey={id:string;titleFr:string;titleEn:string;index:number;total:number;previous:Place|null;next:Place|null;first:Place}
type Guide={current:Place;alternatives:Place[];routes:Journey[]}
type Reader={pageJourneyLinks:(id:string,place:string)=>Guide|null}
const readerUrl:string='/game/city-page-journeys.mjs'
const stages={browse:['Consultation','Browse'],preview:['Aperçu','Preview'],roadmap:['Feuille de route','Roadmap']}

export default function ModuleJourney({id,fr}:{id:string;fr:boolean}){
 const {lang}=useI18n(),gameHref=(href:string)=>{if(lang==='fr'&&!new URLSearchParams(search).has('lang'))return href;const url=new URL(href,'https://xartists.art');url.searchParams.set('lang',lang);return url.pathname+url.search+url.hash};
 const {search}=useLocation(),requested=new URLSearchParams(search).get('place')||''
 const [entry,setEntry]=useState<{key:string;guide:Guide|null}|null>(null)
 const key=id+':'+requested
 useEffect(()=>{
  let active=true
  void import(/* @vite-ignore */ readerUrl).then((reader:Reader)=>{
   if(active)setEntry({key,guide:reader.pageJourneyLinks(id,requested)})
  }).catch(()=>{if(active)setEntry({key,guide:null})})
  return()=>{active=false}
 },[id,requested,key])
 // The city owns its own navigation while the service is open in its terminal.
 if(typeof window!=='undefined'&&window.self!==window.top)return null
 const guide=entry?.key===key?entry.guide:null
 const stage=stages[publicStage(id)][fr?0:1]
 return <nav className="xa-module-journey" aria-label={fr?'Parcours dans xArtists':'xArtists journeys'} data-module-journey={id}>
  <div className="xa-module-journey-summary">
   <div><small>{stage} · xArtists</small><strong>{guide?.current.name||(fr?'Retrouver ce lieu':'Find this place')}</strong></div>
   <a className="xa-module-journey-city" href={gameHref(guide?.current.gameHref||('/game/?place='+encodeURIComponent(id)))}>{fr?'Entrer dans le lieu':'Enter the place'} <span aria-hidden="true">↗</span></a>
  </div>
  {guide&&<details><summary>{fr?'Poursuivre un parcours':'Continue a journey'} · {guide.routes.length}</summary>
   <p>{fr?'Parcours de découverte libre. Aucun wallet ni paiement requis pour visiter ces lieux ; les missions se valident uniquement dans le jeu.':'Free exploration. No wallet or payment required to visit these places; quests are completed only in the game.'}</p>
   <ul>{guide.routes.map(j=><li key={j.id}><div><strong>{fr?j.titleFr:j.titleEn}</strong><small>{fr?'Étape':'Stop'} {j.index}/{j.total}</small></div>
    <a href={gameHref((j.next||j.first).gameHref)}>{j.next?(fr?'Suivant : ':'Next: '):(fr?'Reprendre : ':'Restart: ')}{(j.next||j.first).name} <span aria-hidden="true">→</span></a>
   </li>)}
   {guide.alternatives.map(b=><li key={b.id}><div><strong>{fr?'Autre lieu, même service':'Another place, same service'}</strong></div><a href={gameHref(b.gameHref)}>{b.name} <span aria-hidden="true">↗</span></a></li>)}</ul>
  </details>}
 </nav>
}
