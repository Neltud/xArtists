/** Approved xArtists visual reference #3: local-first art editor.
 * File selection makes an on-device preview only. No upload, mint, ownership
 * proof or server draft is implied. Existing verified mint tools remain below.
 */
import {useEffect,useRef,useState,type ChangeEvent} from 'react'
import {Link} from 'react-router-dom'
import {STUDIO_PILOT_MAX_BYTES} from '../../lib/studioApi'
import {STUDIO_PRIVATE_DRAFT_MAX_BYTES,exportStudioPrivateDraft,importStudioPrivateDraft} from '../../lib/studioPrivateDraft.mjs'
import Icon from '../../experience/Icon'
import {useCopy} from '../../experience/state'

const DRAFT_KEY='xa-studio-v2-draft'
const MAX_FILES=12
const MAX_BYTES=STUDIO_PRIVATE_DRAFT_MAX_BYTES
const SAMPLE='https://media.multiversx.com/nfts/asset/bafybeibimkykepq73n3wqajjjlc4yzhflkzyaxqhxw4qn364htfbxuf6te/item.jpg'
type Kind='image'|'video'|'audio'
type LocalMedia={id:string;url:string;name:string;kind:Kind;file:File;generated?:true}
type Draft={title:string;description:string;rights:string}
const DEFAULT_DRAFT:Draft={title:'',description:'',rights:'all'}

export function readStudioDraft():Draft{
 if(typeof window==='undefined')return {...DEFAULT_DRAFT}
 try{
  const raw=window.localStorage.getItem(DRAFT_KEY)
  if(!raw)return {...DEFAULT_DRAFT}
  const parsed:unknown=JSON.parse(raw)
  if(!parsed||typeof parsed!=='object')return {...DEFAULT_DRAFT}
  const data=parsed as Record<string,unknown>
  return {
   title:typeof data.title==='string'?data.title.slice(0,50):'',
   description:typeof data.description==='string'?data.description.slice(0,2000):'',
   rights:typeof data.rights==='string'&&['all','cc-by','cc-by-nc'].includes(data.rights)?data.rights:'all',
  }
 }catch{return {...DEFAULT_DRAFT}}
}
function mediaKind(file:File):Kind|null{
 if(file.type.startsWith('image/'))return 'image'
 if(file.type.startsWith('video/'))return 'video'
 if(file.type.startsWith('audio/'))return 'audio'
 return null
}
export default function StudioVisualWorkspace({title,onTitle,onAdvanced,onPrepare}:{title:string;onTitle:(value:string)=>void;onAdvanced:()=>void;onPrepare:(file:File,description:string)=>void}){
 const c=useCopy()
 const fileInput=useRef<HTMLInputElement>(null)
 const draftInput=useRef<HTMLInputElement>(null)
 const draftBusy=useRef(false)
 const draftAlive=useRef(true)
 const [draftPending,setDraftPending]=useState(false)
 const [draftExport,setDraftExport]=useState<string|null>(null)
 const draftRevision=useRef(0)
 const sequence=useRef(0)
 const ownedUrls=useRef<Set<string>>(new Set())
 const initial=useRef(readStudioDraft())
 const [description,setDescription]=useState(initial.current.description)
 const [rights,setRights]=useState(initial.current.rights)
 const [items,setItems]=useState<LocalMedia[]>([])
 const [selected,setSelected]=useState<string|null>(null)
 const [zoom,setZoom]=useState(100)
 const [message,setMessage]=useState('')
 const [saved,setSaved]=useState(false)
 useEffect(()=>{
  try{
   window.localStorage.setItem(DRAFT_KEY,JSON.stringify({v:1,title:title.slice(0,50),description:description.slice(0,2000),rights}))
   setSaved(true)
  }catch{setSaved(false)}
 },[title,description,rights])
 useEffect(()=>{draftAlive.current=true;return()=>{draftAlive.current=false;for(const url of ownedUrls.current)URL.revokeObjectURL(url);ownedUrls.current.clear()}},[])
 useEffect(()=>()=>{if(draftExport)URL.revokeObjectURL(draftExport)},[draftExport])
 const loadFiles=(event:ChangeEvent<HTMLInputElement>)=>{
  const uploaded=Array.from(event.target.files??[])
  event.target.value=''
  if(draftBusy.current)return
  const next:LocalMedia[]=[]
  let rejected=0
  for(const file of uploaded){
   const kind=mediaKind(file)
   if(!kind||file.size>MAX_BYTES||file.size===0||items.length+next.length>=MAX_FILES){rejected++;continue}
   const url=URL.createObjectURL(file)
   ownedUrls.current.add(url)
   next.push({id:'media-'+(++sequence.current),url,name:file.name.slice(0,150),kind,file})
  }
  if(next.length){
   setItems(previous=>[...previous,...next].slice(0,MAX_FILES))
   setSelected(next[0].id)
   setZoom(100)
  }
  setMessage(rejected?c('studioMediaRejected'):next.length?c('studioPreviewLocal'):'')
 }
 // A browser-native procedural artwork, not an external AI service.
 const generateArtwork=()=>{
  if(items.length>=MAX_FILES||draftBusy.current)return
  try{
   const seed=crypto.getRandomValues(new Uint32Array(1))[0]
   let state=seed
   const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
   const canvas=document.createElement('canvas')
   canvas.width=1024;canvas.height=1024
   const ctx=canvas.getContext('2d')
   if(!ctx)throw new Error('Canvas unavailable')
   const palettes=[['#130b29','#432087','#c084fc','#67e8f9'],['#151021','#722d45','#fb7185','#fde68a'],['#0b2028','#155e75','#2dd4bf','#e0f2fe']]
   const palette=palettes[Math.floor(random()*palettes.length)]
   const gradient=ctx.createLinearGradient(0,0,1024,1024)
   gradient.addColorStop(0,palette[0]);gradient.addColorStop(1,palette[1])
   ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,1024)
   for(let i=0;i<36;i++){
    const x=random()*1024,y=random()*1024,radius=30+random()*260
    ctx.save();ctx.translate(x,y);ctx.rotate(random()*Math.PI*2)
    ctx.globalAlpha=.22+random()*.65
    ctx.strokeStyle=palette[2+i%2];ctx.lineWidth=1+random()*6
    ctx.beginPath();ctx.ellipse(0,0,radius,radius*(.12+random()*.75),0,0,Math.PI*2);ctx.stroke()
    ctx.restore()
   }
   const bytes=Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),ch=>ch.charCodeAt(0))
   if(bytes.length>STUDIO_PILOT_MAX_BYTES)throw new Error('PNG exceeds pilot limit')
   const file=new File([bytes],'xartists-'+seed.toString(16).padStart(8,'0')+'.png',{type:'image/png'})
   const url=URL.createObjectURL(file)
   ownedUrls.current.add(url)
   const item:LocalMedia={id:'media-'+(++sequence.current),url,name:file.name,kind:'image',file,generated:true}
   setItems(previous=>[...previous,item]);setSelected(item.id);setZoom(100)
   if(!title.trim())onTitle('xArtists '+seed.toString(16).padStart(8,'0'))
   setMessage(c('studioPreviewLocal'))
  }catch{setMessage(c('studioGenerationFailed'))}
 }
 const remove=(id:string)=>{
  const item=items.find(x=>x.id===id)
  if(item){URL.revokeObjectURL(item.url);ownedUrls.current.delete(item.url)}
  const next=items.filter(x=>x.id!==id)
  setItems(next);if(selected===id)setSelected(next[0]?.id??null);setZoom(100)
 }
 const active=items.find(x=>x.id===selected)??items[0]
 useEffect(()=>{draftRevision.current+=1;setDraftExport(null)},[active?.id,title,description,rights])
 const exportDraft=async()=>{
  if(!active||draftBusy.current)return
  draftBusy.current=true;setDraftPending(true);setDraftExport(null)
  const revision=draftRevision.current
  try{
   const blob=await exportStudioPrivateDraft(active.file,{title,description,rights})
   if(draftAlive.current&&revision===draftRevision.current){
    setDraftExport(URL.createObjectURL(blob))
    setMessage(c('studioPrivateDraftReady'))
   }
  }catch{if(draftAlive.current)setMessage(c('studioPrivateDraftInvalid'))}
  finally{draftBusy.current=false;if(draftAlive.current)setDraftPending(false)}
 }
 const restoreDraft=async(event:ChangeEvent<HTMLInputElement>)=>{
  const file=event.target.files?.[0]
  event.target.value=''
  if(!file||items.length>=MAX_FILES||draftBusy.current)return
  draftBusy.current=true;setDraftPending(true)
  try{
   const restored=await importStudioPrivateDraft(file)
   if(!draftAlive.current)return
   const kind=mediaKind(restored.file)
   if(!kind)throw new Error('invalid media')
   const url=URL.createObjectURL(restored.file)
   ownedUrls.current.add(url)
   const item:LocalMedia={id:'media-'+(++sequence.current),url,name:restored.file.name,kind,file:restored.file}
   setItems(previous=>previous.length<MAX_FILES?[...previous,item]:previous)
   setSelected(item.id);setZoom(100)
   onTitle(restored.title);setDescription(restored.description);setRights(restored.rights)
   setMessage(c('studioPrivateDraftRestored'))
  }catch{if(draftAlive.current)setMessage(c('studioPrivateDraftInvalid'))}
  finally{draftBusy.current=false;if(draftAlive.current)setDraftPending(false)}
 }
 return <section className="xa-visual-studio" aria-label={c('navStudio')}>
  <header className="xa-visual-studio-top">
   <h2 className="text-xl font-semibold">{c('navStudio')}</h2>
   <nav className="xa-visual-studio-tabs" aria-label={c('navStudio')}>
    <span aria-current="page">{c('navArtwork')}</span>
    <Link to="/create/gallery">{c('navExhibitions')}</Link>
    <Link to="/create/world-rights">{c('navRights')}</Link>
   </nav>
   <div className="xa-visual-studio-top-actions">
    <span className="xa-visual-studio-draft">{saved?c('studioLocalDraft'):c('studioLocalUnavailable')}</span>
    <button type="button" className="xa-button primary" onClick={()=>fileInput.current?.click()}><Icon name="create" size={18}/>{c('studioImportMedia')}</button>
   </div>
  </header>
  <input className="sr-only" ref={fileInput} type="file" multiple
    accept="image/*,video/*,audio/*" aria-label={c('studioImportMedia')} onChange={loadFiles}/>
  <input className="sr-only" ref={draftInput} type="file" accept=".xartdraft" aria-label={c('studioPrivateDraftRestore')} onChange={restoreDraft}/>
  <div className="xa-visual-studio-columns">
   <aside className="xa-visual-studio-media" aria-label={c('studioMediaLabel')}>
    <h2>{c('studioMediaLabel')}</h2>
    <div className="xa-visual-studio-media-list">
     {items.length===0?<div className="xa-visual-studio-thumb selected">
       <img src={SAMPLE} alt={c('studioExamplePreview')} />
      </div>:items.map(item=><div key={item.id} className={'xa-visual-studio-media-row'+(active?.id===item.id?' selected':'')}>
       <button type="button" className="xa-visual-studio-thumb" aria-pressed={active?.id===item.id}
        onClick={()=>{setSelected(item.id);setZoom(100)}} title={item.name}>
        {item.kind==='image'?<img src={item.url} alt={item.name}/>:<Icon name={item.kind==='video'?'play':'orb'} size={25}/>}
        <span>{item.name}</span>
       </button>
       <button type="button" className="xa-visual-studio-remove" onClick={()=>remove(item.id)}
        aria-label={c('studioRemoveMedia')+' : '+item.name}><Icon name="close" size={15}/></button>
      </div>)}
    </div>
    <button type="button" className="xa-button primary w-full" disabled={items.length>=MAX_FILES} onClick={generateArtwork} data-testid="studio-generate-art">
     {c('studioGenerateArtwork')}
    </button>
    <small className="xa-visual-studio-file-note">{c('studioGeneratedArtworkFormat')}</small>
    <button type="button" className="xa-visual-studio-add" onClick={()=>fileInput.current?.click()}>
     <Icon name="create" size={20}/>{c('studioAddMedia')}
    </button>
    <small className="xa-visual-studio-file-note">{c('studioFileLimit')}</small>
   </aside>
   <div className="xa-visual-studio-preview">
    <span className="xa-visual-studio-preview-label">{active?c('studioPreviewLocal'):c('studioExamplePreview')}</span>
    <div className="xa-visual-studio-stage">
     <div className="xa-visual-studio-frame" style={{transform:`scale(${zoom/100})`}}>
      {!active?<img src={SAMPLE} alt={c('studioExamplePreview')}/>:active.kind==='image'?
       <img src={active.url} alt={active.name}/>:active.kind==='video'?
       <video key={active.id} src={active.url} controls preload="metadata" aria-label={active.name}/>:
       <div className="xa-visual-studio-audio"><Icon name="play" size={40}/>
        <strong>{active.name}</strong><audio key={active.id} src={active.url} controls preload="none" aria-label={active.name}/></div>}
     </div>
    </div>
    <div className="xa-visual-studio-zoom" role="group" aria-label={c('studioZoom')}>
     <button type="button" onClick={()=>setZoom(z=>Math.max(60,z-20))} aria-label={c('studioZoomOut')}>−</button>
     <button type="button" onClick={()=>setZoom(100)} aria-label={c('studioZoom')}>{zoom} %</button>
     <button type="button" onClick={()=>setZoom(z=>Math.min(140,z+20))} aria-label={c('studioZoomIn')}>+</button>
    </div>
    {message&&<p className="xa-visual-studio-message" role="status">{message}</p>}
   </div>
   <aside className="xa-visual-studio-properties" aria-label={c('studioMyWork')}>
    <h2>{c('studioMyWork')}</h2>
    <label htmlFor="xa-visual-work-title">{c('studioTitleLabel')}</label>
    <input id="xa-visual-work-title" type="text" maxLength={50} autoComplete="off"
     value={title} onChange={e=>onTitle(e.target.value)} placeholder={c('studioTitlePlaceholder')}/>
    <label htmlFor="xa-visual-work-description">{c('studioDescriptionLabel')}</label>
    <textarea id="xa-visual-work-description" maxLength={2000} rows={5} value={description}
     onChange={e=>setDescription(e.target.value)} placeholder={c('studioDescriptionPlaceholder')}/>
    <p className="xa-visual-studio-format"><Icon name="cube" size={20}/>{c('studioAcceptedTypes')}</p>
    <details className="xa-visual-studio-rights">
     <summary><Icon name="shield" size={19}/>{c('studioRightsDetails')}<Icon name="chevron" size={17}/></summary>
     <label htmlFor="xa-visual-work-rights">{c('studioRightsLabel')}</label>
     <select id="xa-visual-work-rights" value={rights} onChange={e=>setRights(e.target.value)}>
      <option value="all">{c('studioRightsReserved')}</option>
      <option value="cc-by">CC BY 4.0</option><option value="cc-by-nc">CC BY-NC 4.0</option>
     </select>
     <small>{c('studioRightsNotVerified')}</small>
    </details>
    <div className="xa-visual-studio-publication">
     <button type="button" className="xa-button primary" disabled={!active} onClick={()=>{if(active)onPrepare(active.file,description)}}>{c('studioPrepareSelectedNft')}</button>
     {active&&<a href={active.url} download={active.file.name} className="xa-button secondary">{active.generated?c('studioDownloadArtwork'):c('studioPrivateDraftDownloadMedia')}</a>}
     <button type="button" className="xa-button secondary" disabled={!active||draftPending} onClick={exportDraft}>{c('studioPrivateDraftExport')}</button>
     {draftExport&&<a href={draftExport} download="xartists-private.xartdraft" className="xa-button secondary">{c('studioPrivateDraftDownload')}</a>}
     <button type="button" className="xa-button secondary" disabled={draftPending||items.length>=MAX_FILES} onClick={()=>draftInput.current?.click()}>{c('studioPrivateDraftRestore')}</button>
     <small role="note">{c('studioPrivateDraftNote')}</small>
     <small role="note">{c('studioPreviewLocal')}</small>
     <Link to="/create/gallery" className="xa-button secondary">{c('studioPrepareExhibition')}</Link>
     <a href="#xa-studio-mint" onClick={onAdvanced} className="xa-visual-studio-advanced-link">{c('simpleStudioAdvancedLink')}</a>
    </div>
   </aside>
  </div>
 </section>
}
