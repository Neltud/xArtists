import {useI18n} from '../i18n/I18nContext'
import {artMarketCopy} from '../experience/artMarketCopy'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import MuseumHall from '../components/museum/MuseumHall'
import RentalEligibilityCard from '../components/RentalEligibilityCard'
import {builtinBlueprintForMuseum} from '../lib/builtinBlueprints'
import {useWallet} from '../context/WalletContext'
import {useUserAccount} from '../hooks/useUserAccount'
import {buildShareableGallery,shareableGalleryFileName} from '../lib/shareableGallery.mjs'
import {addArtworkToDraft,galleryFrames,inspectLocalGalleryImage,readGalleryDraftFile,loadGalleryDraft,saveGalleryDraft,
  validateGalleryDraft,MAX_ART,newGalleryDraft,
  type GalleryDraft,type GalleryRole,type GalleryKind} from '../lib/creatorGalleryDraft.mjs'

const roles:{id:GalleryRole;label:string}[]=[
  {id:'artist',label:'Artiste'},{id:'gallery',label:'Galerie'},{id:'seller',label:'Vendeur'}]
const kinds:{id:GalleryKind;label:string}[]=[
  {id:'painting',label:'Peinture / image'},{id:'sculpture',label:'Sculpture'},
  {id:'nft',label:'NFT'},{id:'mixed',label:'Mixte / physique + NFT'}]
type Entry={title:string;artist:string;image:string;description:string;
  kind:GalleryKind;priceEgld:string}
const initial:Entry={title:'',artist:'',image:'',description:'',kind:'painting',priceEgld:''}
const inputClass='w-full rounded-lg border border-[color:var(--xa-border)] bg-[color:var(--xa-panel)] px-3 py-2 text-sm'

export default function CreatorGalleryPage(){
  const {lang}=useI18n()
  const [draft,setDraft]=useState<GalleryDraft>(()=>typeof window==='undefined'
    ?newGalleryDraft():loadGalleryDraft(window.localStorage))
  const [form,setForm]=useState<Entry>(initial)
  const [notice,setNotice]=useState('')
  const [view,setView]=useState<'edit'|'visit'>('edit')
  const inGame=typeof window!=='undefined'&&window.self!==window.top
  const [selectedImage,setSelectedImage]=useState<{file:File;sourceSha256:string;localFileName:string}|null>(null)
  const [checkingImage,setCheckingImage]=useState(false)
  const [importingDraft,setImportingDraft]=useState(false)
  const [exportingPage,setExportingPage]=useState(false)
  const [includeImages,setIncludeImages]=useState(false)
  const [previews,setPreviews]=useState<Record<string,string>>({})
  const previewsRef=useRef<Record<string,string>>({})
  const localFilesRef=useRef<Record<string,File>>({})
  const draftRef=useRef(draft)
  const fileInputRef=useRef<HTMLInputElement|null>(null)
  const selectionRevision=useRef(0)
  useEffect(()=>()=>{for(const url of Object.values(previewsRef.current))URL.revokeObjectURL(url)},[])
  const {connected,address}=useWallet()
  const account=useUserAccount(connected?address:null)
  const frames=useMemo(()=>galleryFrames(draft).map(frame=>({
    ...frame,image:previews[frame.id]||frame.image,
  })),[draft,previews])
  const blueprint=useMemo(()=>builtinBlueprintForMuseum('xartists'),[])
  const update=(next:unknown)=>{
    const valid=validateGalleryDraft(next)
    if(!valid){setNotice('Brouillon invalide : modification refusée.');return}
    draftRef.current=valid
    setDraft(valid)
    setNotice(saveGalleryDraft(valid,window.localStorage)
      ?'Sauvegardé sur cet appareil uniquement.':'Aperçu local : stockage indisponible.')
  }
  const putPreview=(id:string,file:File)=>{
    const url=URL.createObjectURL(file)
    const old=previewsRef.current[id]
    previewsRef.current={...previewsRef.current,[id]:url}
    localFilesRef.current={...localFilesRef.current,[id]:file}
    setPreviews(previewsRef.current)
    if(old)URL.revokeObjectURL(old)
  }
  const forgetPreview=(id:string)=>{
    const old=previewsRef.current[id]
    const next={...previewsRef.current}
    delete next[id]
    const nextFiles={...localFilesRef.current}
    delete nextFiles[id]
    localFilesRef.current=nextFiles
    previewsRef.current=next
    setPreviews(next)
    if(old)URL.revokeObjectURL(old)
  }
  const clearPreviews=()=>{
    const prior=Object.values(previewsRef.current)
    previewsRef.current={}
    localFilesRef.current={}
    setIncludeImages(false)
    setPreviews({})
    for(const url of prior)URL.revokeObjectURL(url)
  }
  const chooseLocalImage=async(file:File|null)=>{
    const revision=++selectionRevision.current
    setSelectedImage(null)
    setCheckingImage(Boolean(file))
    // Choosing a device image invalidates a previously entered HTTPS source
    // even if validation fails. Never silently attach a stale remote asset.
    if(file)setForm(value=>({...value,image:''}))
    if(!file)return
    try{
      const info=await inspectLocalGalleryImage(file)
      if(revision!==selectionRevision.current)return
      setSelectedImage({file,...info})
      setForm(value=>({...value,image:''}))
      setNotice('Image prête à accrocher.')
    }catch{
      if(revision===selectionRevision.current)
        setNotice('Photo refusée : JPG/PNG/WebP réels, 16 Mio maximum. Aucun fichier transmis.')
    }finally{
      if(revision===selectionRevision.current)setCheckingImage(false)
    }
  }
  const restorePreview=async(id:string,file:File|null)=>{
    if(!file)return
    try{
      const info=await inspectLocalGalleryImage(file)
      const work=draftRef.current.works.find(w=>w.id===id)
      if(!work||work.sourceSha256!==info.sourceSha256){
        setNotice('Image différente du brouillon : réassociation refusée, aucune preuve remplacée.')
        return
      }
      putPreview(id,file)
      setNotice('Aperçu local réassocié à la même empreinte. Droits toujours non vérifiés.')
    }catch{
      setNotice('Image locale invalide ou trop volumineuse : réassociation refusée.')
    }
  }
  const add=()=>{
    if(checkingImage)return
    if(!form.title.trim()){setNotice('Indique un titre.');return}
    if(!selectedImage&&!form.image.trim()){setNotice('Choisis une image.');return}
    const next=addArtworkToDraft(draft,{...form,
      ...(selectedImage?{image:'',sourceSha256:selectedImage.sourceSha256,
        localFileName:selectedImage.localFileName}:{}),
      priceEgld:form.priceEgld===''?null:Number(form.priceEgld)})
    if(!next||(!selectedImage&&!next.works[next.works.length-1]?.image)){setNotice('Image HTTPS invalide ou 16 emplacements atteints.');return}
    const created=next.works[next.works.length-1]
    update(next)
    if(selectedImage){
      try{
        putPreview(created.id,selectedImage.file)
        setNotice('Œuvre accrochée. Tu peux visiter la salle ou ajouter une autre image.')
      }catch{
        setNotice('Œuvre ajoutée ; aperçu indisponible sur cet appareil.')
      }
    }
    ++selectionRevision.current
    setSelectedImage(null)
    if(fileInputRef.current)fileInputRef.current.value=''
    setForm(initial)
  }
  const importWallet=()=>{
    if(!connected||account.loading||!account.nfts.length){setNotice('Aucun NFT chargé.');return}
    let next:GalleryDraft|null=draft
    let count=0
    for(const nft of account.nfts){
      if(!next||next.works.length>=MAX_ART)break
      if(next.works.some(w=>w.title===nft.identifier))continue
      next=addArtworkToDraft(next,{title:nft.name||nft.identifier,
        artist:address||'',image:nft.url||nft.media?.[0]?.url||'',
        kind:'nft',description:'NFT observé pour ce wallet ; vente non certifiée.'})
      if(next)count++
    }
    if(next&&count)update(next)
    setNotice(count+' NFT(s) ajoutés au brouillon, sans listing ni signature.')
  }
  const importDraft=async(file:File|null)=>{
    if(!file)return
    setImportingDraft(true)
    try{
      const safe=await readGalleryDraftFile(file)
      ++selectionRevision.current
      setSelectedImage(null)
      setCheckingImage(false)
      if(fileInputRef.current)fileInputRef.current.value=''
      clearPreviews()
      setForm(initial)
      update(safe)
      setNotice('Brouillon JSON réimporté sur cet appareil. Réassociez les images locales ; aucune publication ni vente.')
    }catch{
      setNotice('Import refusé : fichier JSON de brouillon xArtists invalide ou supérieur à 64 Kio. Aucune œuvre modifiée.')
    }finally{setImportingDraft(false)}
  }
  const exportDraft=()=>{
    const safe=validateGalleryDraft(draft)
    if(!safe)return
    const url=URL.createObjectURL(new Blob([JSON.stringify(safe,null,2)],
      {type:'application/json'}))
    const a=document.createElement('a')
    a.href=url;a.download='xartists-exposition-brouillon.json';a.click()
    URL.revokeObjectURL(url)
    setNotice('Brouillon exporté, non publié.')
  }
  const exportPage=async()=>{
    setExportingPage(true)
    const current=validateGalleryDraft(draftRef.current)
    const files={...localFilesRef.current}
    try{
      const html=await buildShareableGallery(current,files,{includeImages})
      const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
      const a=document.createElement('a')
      a.href=url;a.download=shareableGalleryFileName(current?.name||'')
      document.body.appendChild(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(url),1000)
      setNotice('Exposition téléchargée. Le fichier s’ouvre même sans Internet.')
    }catch(error){
      const code=error instanceof Error?error.message:''
      setNotice(code==='gallery_export_too_large'
        ?'Images trop lourdes : réduisez leur poids pour rester sous 20 Mio au total.'
        :code==='gallery_image_changed'
          ?'Une image ne correspond plus au brouillon. Réassociez le fichier d’origine.'
          :'Pour exporter, ajoutez au moins une œuvre depuis votre appareil et réassociez chaque image locale après rechargement. Confirmez leur inclusion dans le fichier.')
    }finally{setExportingPage(false)}
  }
  const field=(key:keyof Entry,value:string)=>setForm(v=>({...v,[key]:value}))
  return <section className="mx-auto max-w-4xl px-4 pb-20 pt-5 space-y-4"
    data-testid="creator-gallery" aria-labelledby="gallery-title">
    <header className="space-y-2">
      <h1 id="gallery-title" className="text-2xl font-semibold">{artMarketCopy(lang,'myExhibition')}</h1>
      <p className="text-sm" data-testid="gallery-readiness">
        {artMarketCopy(lang,'draftLocal')}
      </p>
      {!inGame&&<a href="/game/?place=gallery-builder" className="xa-button secondary">{artMarketCopy(lang,'openXa')}</a>}
    </header>

    {view==='edit'&&<RentalEligibilityCard placement="gallery_wall"/>}

    <div role="group" aria-label={artMarketCopy(lang,'exhibitionView')} className="flex flex-wrap gap-2">
      <button type="button" className={'xa-button '+(view==='edit'?'primary':'secondary')}
        aria-pressed={view==='edit'} onClick={()=>setView('edit')}>{artMarketCopy(lang,'studio')}</button>
      <button type="button" className={'xa-button '+(view==='visit'?'primary':'secondary')}
        disabled={!frames.length} aria-pressed={view==='visit'}
        onClick={()=>setView('visit')}>{artMarketCopy(lang,'visitIn3d')}</button>
    </div>

    <p role="status" aria-live="polite" className="text-sm">{notice}</p>

    {view==='visit'&&frames.length>0?<section aria-label="Salle immersive 3D">
      <MuseumHall blueprint={blueprint} frames={frames} room="white" allowBuy={false}
        emptyLabel="Ajoutez une première œuvre pour aménager la salle."
        roomTitle={draft.name||'Mon exposition'}/>
    </section>:<>
      <form className="rounded-xl border border-[color:var(--xa-border)] p-4 space-y-3"
        onSubmit={event=>{event.preventDefault();add()}}>
        <h2 className="text-lg font-semibold">{artMarketCopy(lang,'addWork')}</h2>
        <label className="block text-sm space-y-1">{artMarketCopy(lang,'image')}
          <input ref={fileInputRef} className={inputClass+' min-h-[44px]'} type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={e=>{void chooseLocalImage(e.target.files?.[0]||null)}}/>
        </label>
        <label className="block text-sm space-y-1">{artMarketCopy(lang,'artworkTitle')}
          <input required className={inputClass} maxLength={100} value={form.title}
            onChange={e=>field('title',e.target.value)}/>
        </label>
        <button type="submit" className="xa-button primary"
          disabled={checkingImage||draft.works.length>=MAX_ART||!form.title.trim()||(!selectedImage&&!form.image.trim())}>
          {checkingImage?artMarketCopy(lang,'checking'):artMarketCopy(lang,'hangWork')}
        </button>
        <details className="space-y-2">
          <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold">{artMarketCopy(lang,'workDetails')}</summary>
          <label className="block text-sm space-y-1">{artMarketCopy(lang,'artist')}
            <input className={inputClass} maxLength={100} value={form.artist}
              onChange={e=>field('artist',e.target.value)}/>
          </label>
          <label className="block text-sm space-y-1">{artMarketCopy(lang,'placard')}
            <textarea className={inputClass} maxLength={500} rows={2}
              value={form.description} onChange={e=>field('description',e.target.value)}/>
          </label>
          <label className="block text-sm space-y-1">{artMarketCopy(lang,'medium')}
            <select className={inputClass} value={form.kind} onChange={e=>field('kind',e.target.value)}>
              {kinds.map(k=><option key={k.id} value={k.id}>{artMarketCopy(lang,k.id)}</option>)}
            </select>
          </label>
          <label className="block text-sm space-y-1">{artMarketCopy(lang,'httpsImage')}
            <input className={inputClass} type="url" value={form.image}
              onChange={e=>{
                ++selectionRevision.current
                setSelectedImage(null)
                setCheckingImage(false)
                if(fileInputRef.current)fileInputRef.current.value=''
                field('image',e.target.value)
              }} placeholder="https://…"/>
          </label>
          <label className="block text-sm space-y-1">{artMarketCopy(lang,'indicative')}
            <input className={inputClass} type="number" min="0" step="0.0001"
              value={form.priceEgld} onChange={e=>field('priceEgld',e.target.value)}/>
          </label>
        </details>
      </form>

      {draft.works.length>0&&<section aria-label="Œuvres accrochées" className="space-y-2">
        <h2 className="text-lg font-semibold">Œuvres accrochées <small>({draft.works.length}/{MAX_ART})</small></h2>
        {Object.keys(previews).length>0&&<p className="text-sm">Les photos restent ici jusqu’à la fermeture de l’atelier.</p>}
        <div className="grid gap-2 sm:grid-cols-2" data-testid="gallery-work-grid">
          {draft.works.map(w=><article key={w.id} className="rounded-xl border border-[color:var(--xa-border)] p-3 space-y-2">
            {previews[w.id]&&<img src={previews[w.id]} alt={w.title}
              className="h-24 max-w-full rounded-lg object-contain" width={128} height={96}/>}
            <h3 className="font-semibold">{w.title}</h3>
            {w.artist&&<p className="text-sm">{w.artist}</p>}
            {w.sourceSha256&&!previews[w.id]&&<label className="block text-sm">
              Réassocier la photo d’origine
              <input className="block min-h-[44px] w-full text-xs" type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={e=>{void restorePreview(w.id,e.target.files?.[0]||null)}}/>
            </label>}
            <button type="button" className="xa-button secondary"
              aria-label={'Retirer '+w.title}
              onClick={()=>{forgetPreview(w.id);update({...draft,works:draft.works.filter(x=>x.id!==w.id)})}}>
              Retirer
            </button>
          </article>)}
        </div>
      </section>}

      {draft.works.length>0&&<details className="rounded-xl border border-[color:var(--xa-border)] p-4 space-y-2">
        <summary className="min-h-[44px] cursor-pointer font-semibold">Partager hors ligne</summary>
        <p className="text-sm">Télécharge une page avec tes photos locales. Rien n’est envoyé.</p>
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" checked={includeImages} onChange={e=>setIncludeImages(e.target.checked)}/>
          J’ai les droits et j’inclus mes images.
        </label>
        <button type="button" className="xa-button primary"
          disabled={exportingPage||!includeImages||!draft.works.every(w=>previews[w.id])} onClick={()=>void exportPage()}>
          {exportingPage?'Préparation…':'Télécharger mon exposition HTML'}
        </button>
        {!draft.works.every(w=>previews[w.id])&&<p className="text-sm">Ajoute ou réassocie chaque photo sur cet appareil pour exporter.</p>}
      </details>}

      <details className="rounded-xl border border-[color:var(--xa-border)] p-4 space-y-3">
        <summary className="min-h-[44px] cursor-pointer font-semibold">{artMarketCopy(lang,'options')}</summary>
        <label className="block text-sm space-y-1">{artMarketCopy(lang,'exhibitionName')}
          <input className={inputClass} maxLength={110} value={draft.name}
            onChange={e=>update({...draft,name:e.target.value})}/>
        </label>
        <label className="block text-sm space-y-1">{artMarketCopy(lang,'introduction')}
          <textarea className={inputClass} maxLength={800} rows={2} value={draft.description}
            onChange={e=>update({...draft,description:e.target.value})}/>
        </label>
        <label className="block text-sm space-y-1">{artMarketCopy(lang,'profile')}
          <select className={inputClass} value={draft.role} onChange={e=>update({...draft,role:e.target.value})}>
            {roles.map(r=><option key={r.id} value={r.id}>{artMarketCopy(lang,r.id)}</option>)}
          </select>
        </label>
        <p className="text-xs">{artMarketCopy(lang,'temporaryImages')}</p>
        <button type="button" className="xa-button secondary"
          disabled={!connected||account.loading||!account.nfts.length||draft.works.length>=MAX_ART} onClick={importWallet}>
          {connected?'Importer mes NFT ('+account.nfts.length+')':artMarketCopy(lang,'nftImportRequired')}
        </button>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="xa-button secondary" onClick={exportDraft}>{artMarketCopy(lang,'exportDraft')}</button>
          <label className="text-sm font-semibold">{artMarketCopy(lang,'importDraft')}
            <input className="block min-h-[44px] w-full text-xs" type="file" accept=".json,application/json"
              disabled={importingDraft}
              onChange={e=>{const file=e.target.files?.[0]||null;e.currentTarget.value='';void importDraft(file)}}/>
          </label>
          <button type="button" className="xa-button secondary" onClick={()=>{
            ++selectionRevision.current
            setCheckingImage(false)
            setSelectedImage(null)
            if(fileInputRef.current)fileInputRef.current.value=''
            setForm(initial)
            clearPreviews()
            update(newGalleryDraft())
            setNotice('Brouillon local effacé.')
          }}>{artMarketCopy(lang,'clearDraft')}</button>
        </div>
        {!inGame&&<div className="flex flex-wrap gap-2">
          <Link to="/explore/museum" className="xa-button secondary">{artMarketCopy(lang,'publicMuseum')}</Link>
          <Link to="/create/world-rights" className="xa-button secondary">{artMarketCopy(lang,'artworkRights')}</Link>
        </div>}
      </details>
    </>}
  </section>
}
