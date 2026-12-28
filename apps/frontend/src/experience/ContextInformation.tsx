import {useEffect,useState} from 'react'
import {MODULE_PURPOSE} from './modulePurpose'

type PlaceInfo={titleFr:string;titleEn:string;fr:string;en:string;reviewedOn:string;source:{name:string;url:string}}
type InfoReader={loadPlaceCatalog:()=>Promise<unknown>;placeInformation:(catalog:unknown,id:string)=>PlaceInfo|null}
// Standalone city and React routes read the same validated public resource.
type Coverage={title:string;text:string;note:string;source:{name:string;url:string}}
type CoverageReader={worldCoverageStore:()=>{subscribe:(listener:(feed:unknown)=>void)=>()=>void};coverageForPlace:(id:string,feed:unknown,now:number,fr:boolean)=>Coverage|null}
const coverageUrl:string='/game/city-world-coverage.mjs'
const relevantIds=new Set(['daily','ads','lia','command'])
const readerUrl:string='/game/city-place-info.mjs'
export default function ContextInformation(props:{id:string;fr:boolean}){
 return <ContextInformationBody key={props.id} {...props}/>
}
function ContextInformationBody({id,fr}:{id:string;fr:boolean}){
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
 return <aside aria-label={fr?'Utilité et repère du service':'Service purpose and context'} style={{margin:'0 0 12px',padding:'12px 16px',border:'1px solid #61dfcb',borderLeft:'4px solid #8ffbe6',borderRadius:10,background:'#102630',color:'#f0fffc',lineHeight:1.45}}>
  {purpose&&<div><strong style={{color:'#a6fff0'}}>{purpose[fr?0:2]}</strong><p style={{margin:'4px 0'}}>{purpose[fr?1:3]}</p></div>}
  {info&&<details key={id} onToggle={event=>{setOpenId(event.currentTarget.open?id:null);if(!event.currentTarget.open)setLive(null)}} style={{marginTop:purpose?8:0}}><summary style={{cursor:'pointer',color:'#b4faeb',minHeight:32}}>{fr?'Repère pédagogique':'Educational context'} · {fr?info.titleFr:info.titleEn}</summary>
  <p style={{margin:'4px 0'}}>{fr?info.fr:info.en}</p>
  <a style={{color:'#b4faeb',textDecoration:'underline'}} href={info.source.url} target="_blank" rel="noopener noreferrer">{fr?'Source : ':'Source: '}{info.source.name}</a>
  <small style={{display:'block',marginTop:4,color:'#c2d5d9'}}>{fr?'Repère pédagogique · reformulation originale, droits des sources réservés':'Educational note · original paraphrase, source rights retained'} · {info.reviewedOn}</small>
  {contextual&&<div style={{marginTop:8,paddingTop:8,borderTop:'1px solid #61dfcb'}}><strong>{contextual.title}</strong><p style={{margin:'4px 0'}}>{contextual.text}</p><small style={{display:'block',color:'#c2d5d9'}}>{contextual.note}</small><a style={{color:'#b4faeb',textDecoration:'underline'}} href={contextual.source.url} target="_blank" rel="noopener noreferrer">{fr?'Source : ':'Source: '}{contextual.source.name}</a></div>}</details>}
 </aside>
}
