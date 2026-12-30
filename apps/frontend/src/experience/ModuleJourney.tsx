import {useEffect,useState} from 'react'
import {useLocation} from 'react-router-dom'
import {publicStage} from './publicReadiness'
import {useI18n} from '../i18n/I18nContext'
import './module-journey.css'
import {chromeCopy,journeyTitle} from './chromeCopy'
import type {Lang} from '../i18n/types'

type Place={id:string;serviceId:string;name:string;path:string;gameHref:string}
type Journey={id:string;titleFr:string;titleEn:string;index:number;total:number;previous:Place|null;next:Place|null;first:Place}
type Guide={current:Place;alternatives:Place[];routes:Journey[]}
type Reader={pageJourneyLinks:(id:string,place:string)=>Guide|null}
const readerUrl:string='/game/city-page-journeys.mjs'
type PlaceNames={localizedBuildingName:(place:Place|string,lang:Lang)=>string}
const namesUrl:string='/game/city-place-names-locale.mjs'

export default function ModuleJourney({id}:{id:string;fr:boolean}){
 const {lang}=useI18n(),gameHref=(href:string)=>{if(lang==='fr'&&!new URLSearchParams(search).has('lang'))return href;const url=new URL(href,'https://xartists.art');url.searchParams.set('lang',lang);return url.pathname+url.search+url.hash};
 const {search}=useLocation(),requested=new URLSearchParams(search).get('place')||''
 const [entry,setEntry]=useState<{key:string;guide:Guide|null;names:PlaceNames|null}|null>(null)
 const key=id+':'+requested
 useEffect(()=>{
  let active=true
  void Promise.all([import(/* @vite-ignore */ readerUrl) as Promise<Reader>,(import(/* @vite-ignore */ namesUrl) as Promise<PlaceNames>).catch(()=>null)]).then(([reader,names])=>{
   if(active)setEntry({key,guide:reader.pageJourneyLinks(id,requested),names})
  }).catch(()=>{if(active)setEntry({key,guide:null,names:null})})
  return()=>{active=false}
 },[id,requested,key])
 // The city owns its own navigation while the service is open in its terminal.
 if(typeof window!=='undefined'&&window.self!==window.top)return null
 const guide=entry?.key===key?entry.guide:null
 const stage=chromeCopy(lang,publicStage(id))
 const placeName=(place:Place)=>{const reader=entry?.names,known=reader&&reader.localizedBuildingName(place.id,'fr')===place.name;return {text:known?reader.localizedBuildingName(place,lang):place.name,locale:known?lang:'fr'}}
 return <nav className="xa-module-journey" aria-label={chromeCopy(lang,'journeys')} data-module-journey={id}>
  <div className="xa-module-journey-summary">
   <div><small>{stage} · xArtists</small><strong lang={guide?placeName(guide.current).locale:lang}>{guide?placeName(guide.current).text:chromeCopy(lang,'findPlace')}</strong></div>
   <a className="xa-module-journey-city" href={gameHref(guide?.current.gameHref||('/game/?place='+encodeURIComponent(id)))}>{chromeCopy(lang,'enterPlace')} <span aria-hidden="true">↗</span></a>
  </div>
  {guide&&<details><summary>{chromeCopy(lang,'continueJourney')} · {guide.routes.length}</summary>
   <p>{chromeCopy(lang,'journeyNote')}</p>
   <ul>{guide.routes.map(j=><li key={j.id}><div><strong lang={journeyTitle(lang,j.id,j.titleFr,j.titleEn).locale}>{journeyTitle(lang,j.id,j.titleFr,j.titleEn).text}</strong><small>{chromeCopy(lang,'stop')} {j.index}/{j.total}</small></div>
    <a href={gameHref((j.next||j.first).gameHref)}>{chromeCopy(lang,j.next?'following':'restart')}<span lang={placeName(j.next||j.first).locale}>{placeName(j.next||j.first).text}</span> <span aria-hidden="true">→</span></a>
   </li>)}
   {guide.alternatives.map(b=><li key={b.id}><div><strong>{chromeCopy(lang,'alternate')}</strong></div><a href={gameHref(b.gameHref)}><span lang={placeName(b).locale}>{placeName(b).text}</span> <span aria-hidden="true">↗</span></a></li>)}</ul>
  </details>}
 </nav>
}
