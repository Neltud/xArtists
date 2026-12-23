import {useEffect,useState} from 'react'

type PlaceInfo={titleFr:string;titleEn:string;fr:string;en:string;reviewedOn:string;source:{name:string;url:string}}
type InfoReader={loadPlaceCatalog:()=>Promise<unknown>;placeInformation:(catalog:unknown,id:string)=>PlaceInfo|null}
// Standalone city and React routes read the same validated public resource.
const readerUrl:string='/game/city-place-info.mjs'
export default function ContextInformation({id,fr}:{id:string;fr:boolean}){
 const [entry,setEntry]=useState<{id:string;info:PlaceInfo}|null>(null)
 useEffect(()=>{
  let active=true
  void import(/* @vite-ignore */ readerUrl).then(async(reader:InfoReader)=>{
   const data=await reader.loadPlaceCatalog(),info=reader.placeInformation(data,id)
   if(active)setEntry(info?{id,info}:null)
  }).catch(()=>{if(active)setEntry(null)})
  return()=>{active=false}
 },[id])
 if(!entry||entry.id!==id)return null
 const {info}=entry
 return <aside aria-label={fr?'Information publique sourcée':'Sourced public information'} style={{margin:'0 0 12px',padding:'12px 16px',border:'1px solid #61dfcb',borderLeft:'4px solid #8ffbe6',borderRadius:10,background:'#102630',color:'#f0fffc',lineHeight:1.45}}>
  <strong style={{color:'#a6fff0'}}>{fr?info.titleFr:info.titleEn}</strong>
  <p style={{margin:'4px 0'}}>{fr?info.fr:info.en}</p>
  <a style={{color:'#b4faeb',textDecoration:'underline'}} href={info.source.url} target="_blank" rel="noopener noreferrer">{fr?'Source : ':'Source: '}{info.source.name}</a>
  <small style={{display:'block',marginTop:4,color:'#c2d5d9'}}>{fr?'Repère pédagogique · reformulation originale, droits des sources réservés':'Educational note · original paraphrase, source rights retained'} · {info.reviewedOn}</small>
 </aside>
}
