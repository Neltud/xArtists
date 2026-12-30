import {useEffect,useState} from 'react'
import {MODULE_PURPOSE} from './modulePurpose'
import {useI18n} from '../i18n/I18nContext'
import {chromeCopy} from './chromeCopy'
import type {Lang} from '../i18n/types'

type PlaceInfo={titleFr:string;titleEn:string;fr:string;en:string;reviewedOn:string;source:{name:string;url:string}}
type InfoReader={loadPlaceCatalog:()=>Promise<unknown>;placeInformation:(catalog:unknown,id:string)=>PlaceInfo|null}
// Standalone city and React routes read the same validated public resource.
type Coverage={title:string;text:string;note:string;source:{name:string;url:string}}
type CoverageReader={worldCoverageStore:()=>{subscribe:(listener:(feed:unknown)=>void)=>()=>void};coverageForPlace:(id:string,feed:unknown,now:number,fr:boolean)=>Coverage|null}
const coverageUrl:string='/game/city-world-coverage.mjs'
const relevantIds=new Set(['daily','ads','lia','command'])
const readerUrl:string='/game/city-place-info.mjs'
const localeUrl:string='/game/city-module-locales.mjs'
type LocaleReader={
 localizedPlaceInfo:(info:PlaceInfo,id:string,locale:string)=>PlaceInfo&{title:string;text:string;locale:string},
 localizedPurpose:(purpose:readonly string[],id:string,locale:string)=>{purpose:string;warning:string;locale:string}|null,
 moduleLocaleLabels:(locale:string)=>{aria:string;context:string;source:string;note:string}
}
const defaultLabels=(lang:Lang)=>({aria:chromeCopy(lang,'contextAria'),context:chromeCopy(lang,'contextLabel'),source:chromeCopy(lang,'source'),note:chromeCopy(lang,'contextNote')})

export default function ContextInformation(props:{id:string;fr:boolean}){
 return <ContextInformationBody key={props.id} {...props}/>
}
function ContextInformationBody({id,fr}:{id:string;fr:boolean}){
 const {lang}=useI18n()
 const [localizer,setLocalizer]=useState<LocaleReader|null>(null)
 useEffect(()=>{let active=true;void import(/* @vite-ignore */ localeUrl).then((reader:LocaleReader)=>{if(active)setLocalizer(reader)}).catch(()=>{});return()=>{active=false}},[])
 const [entry,setEntry]=useState<{id:string;info:PlaceInfo}|null>(null)
 const [openId,setOpenId]=useState<string|null>(null)
 const [live,setLive]=useState<{id:string;fr:boolean;value:Coverage|null}|null>(null)
 useEffect(()=>{
  if(openId!==id||!relevantIds.has(id))return
  setLive(null)
  let active=true,stop:(()=>void)|undefined
  void import(/* @vite-ignore */ coverageUrl).then((reader:CoverageReader)=>{
   if(!active)return
   stop=reader.worldCoverageStore().subscribe(feed=>{
    if(active)setLive({id,fr,value:reader.coverageForPlace(id,feed,Date.now(),fr)})
   })
  }).catch(()=>{if(active)setLive({id,fr,value:null})})
  return()=>{active=false;stop?.()}
 },[id,fr,openId])
 const contextual=openId===id&&live?.id===id&&live.fr===fr?live.value:null
 useEffect(()=>{
  let active=true
  void import(/* @vite-ignore */ readerUrl).then(async(reader:InfoReader)=>{
   const data=await reader.loadPlaceCatalog(),info=reader.placeInformation(data,id)
   if(active)setEntry(info?{id,info}:null)
  }).catch(()=>{if(active)setEntry(null)})
  return()=>{active=false}
 },[id])
 const purpose=MODULE_PURPOSE[id],info=entry?.id===id?entry.info:null
 if(!purpose&&!info)return null
 const labels=localizer?.moduleLocaleLabels(lang)??defaultLabels(lang)
 const localizedPurpose=purpose?(localizer?.localizedPurpose(purpose,id,lang)??{purpose:purpose[fr?0:2],warning:purpose[fr?1:3],locale:fr?'fr':'en'}):null
 const localizedInfo=info?(localizer?.localizedPlaceInfo(info,id,lang)??{...info,title:fr?info.titleFr:info.titleEn,text:fr?info.fr:info.en,locale:fr?'fr':'en'}):null

 return <aside aria-label={labels.aria} style={{margin:'0 0 12px',padding:'12px 16px',border:'1px solid #61dfcb',borderLeft:'4px solid #8ffbe6',borderRadius:10,background:'#102630',color:'#f0fffc',lineHeight:1.45}}>
  {localizedPurpose&&localizedPurpose.locale!==lang&&<small>{chromeCopy(lang,'originalFallback')}</small>}
  {localizedPurpose&&<div lang={localizedPurpose.locale} dir={localizedPurpose.locale==='ar'?'rtl':'ltr'}><strong style={{color:'#a6fff0'}}>{localizedPurpose.purpose}</strong><p style={{margin:'4px 0'}}>{localizedPurpose.warning}</p></div>}
  {localizedInfo&&<details key={id} onToggle={event=>{setOpenId(event.currentTarget.open?id:null);if(!event.currentTarget.open)setLive(null)}} style={{marginTop:purpose?8:0}}><summary style={{cursor:'pointer',color:'#b4faeb',minHeight:32}}>{labels.context} · <span lang={localizedInfo.locale} dir={localizedInfo.locale==='ar'?'rtl':'ltr'}>{localizedInfo.title}</span></summary>
  {localizedInfo.locale!==lang&&<small>{chromeCopy(lang,'originalFallback')}</small>}
  <p lang={localizedInfo.locale} dir={localizedInfo.locale==='ar'?'rtl':'ltr'} style={{margin:'4px 0'}}>{localizedInfo.text}</p>
  <a style={{color:'#b4faeb',textDecoration:'underline'}} href={localizedInfo.source.url} target="_blank" rel="noopener noreferrer">{labels.source}{localizedInfo.source.name}</a>
  <small style={{display:'block',marginTop:4,color:'#c2d5d9'}}>{labels.note} · {localizedInfo.reviewedOn}</small>
  {contextual&&lang!=='fr'&&lang!=='en'&&<small>{chromeCopy(lang,'originalFallback')}</small>}
  {contextual&&<div lang={fr?'fr':'en'} dir="ltr" style={{marginTop:8,paddingTop:8,borderTop:'1px solid #61dfcb'}}><strong>{contextual.title}</strong><p style={{margin:'4px 0'}}>{contextual.text}</p><small style={{display:'block',color:'#c2d5d9'}}>{contextual.note}</small><a style={{color:'#b4faeb',textDecoration:'underline'}} href={contextual.source.url} target="_blank" rel="noopener noreferrer">{chromeCopy(fr?'fr':'en','source')}{contextual.source.name}</a></div>}</details>}
 </aside>
}
