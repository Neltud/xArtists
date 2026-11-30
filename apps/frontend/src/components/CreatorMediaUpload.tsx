/** Artist-controlled image/video/audio and separately gated GLB → IPFS pin → metadata → NFT mint URI.
 * No browser token for Pinata; uploads only through signed backend with daily quota.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useWallet } from '../context/WalletContext'
import { renderChild as xaRender } from '../i18n/phraseRuntime'
import { requestOpenConnect } from '../lib/walletEvents'
import { signAccessMessage } from '../lib/signAccessMessage'
import { getAccessApiBase } from '../lib/stripe'
import {selectStudioApiBase,STUDIO_CANDIDATE_ORIGIN,pilotConfigReady,pilotAcceptsFile} from '../lib/studioApi'
import StudioGlbPreview from './StudioGlbPreview'
import {optimizeStudioJpeg,studioJpegOptimizationEligible} from '../lib/studioJpeg'

type Pinned={mediaUri:string;metadataUri:string;attributes:string;title:string}
type Props={title:string;onReady:(pin:Pinned|null)=>void;selection?:{file:File;description:string}|null;titleField?:ReactNode}
const allowed:Record<string,number>={
  'image/jpeg':16*1024*1024,'image/png':16*1024*1024,
  'image/webp':16*1024*1024,'video/mp4':48*1024*1024,
  'audio/mpeg':24*1024*1024,'audio/wav':48*1024*1024,'audio/flac':48*1024*1024,
  'model/gltf-binary':32*1024*1024,
}
async function postJson(base:string,path:string,body:unknown,token?:string){
  const r=await fetch(base+path,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',
    ...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
  const j=await r.json().catch(()=>({error:'server_response_invalid'}))
  if(!r.ok)throw new Error(String(j.error||'HTTP '+r.status))
  return j
}
const studioMediaErrors:Record<string,string>={
  metadata_immutable_request_mismatch:'Les métadonnées déjà publiées sont immuables. Sélectionnez à nouveau votre fichier pour créer une nouvelle publication.',
  metadata_pinning_in_progress:'Une publication des métadonnées est déjà en cours. Réessayez après vérification de son état.',
  metadata_pinning_in_progress_or_complete:'La publication est en cours ou déjà terminée. Vérifiez son état avant de recommencer.',
  media_pin_result_unknown_reconcile:'La publication de cette œuvre doit être vérifiée par xArtists. Ne la renvoyez pas pour le moment.',
  metadata_pin_result_unknown_reconcile:'La publication est en cours de vérification. Ne renvoyez pas le fichier avant confirmation de xArtists.',
  studio_free_capacity_reached:'La capacité du service est atteinte. Réessayez après réouverture des envois.',
  studio_challenge_quota_reached:'Limite de connexions atteinte. Réessayez ultérieurement.',
  daily_upload_quota_exhausted:'Quota de huit publications sur 24 heures atteint pour ce wallet.',
  pinata_service_unavailable:'Pinata ne répond pas actuellement. Aucun mint n’a été créé.',
  kubo_service_unavailable:'Le service d’hébergement ne répond pas. Aucun NFT n’a été créé.',
  kubo_add_failed:'Le service d’hébergement a refusé le fichier.',
  kubo_result_invalid:'La réponse du service de publication est invalide.',
  kubo_readback_unverified:'La vérification du fichier a échoué. Publication interrompue.',
  studio_upload_not_configured:'Le service de publication est momentanément indisponible.',
  studio_glb_upload_disabled:'L’upload GLB nécessite une validation opérateur supplémentaire. Il reste désactivé.',
  glb_external_resource_forbidden:'Le GLB doit contenir ses données et textures sans URI externes.',
  glb_header_invalid:'GLB invalide : en-tête ou longueur incorrects.',
  glb_chunk_invalid:'GLB invalide : données internes incohérentes.',
  glb_json_chunk_invalid:'GLB invalide : description glTF non lisible.',
  glb_structure_invalid:'GLB invalide : maillage glTF 2.0 incomplet.',
  glb_preview_required_or_not_owned:'Modèle 3D : une image de couverture préalablement épinglée et liée au même wallet est obligatoire.' ,
}
const explainStudioMediaError=(error:unknown)=>{
  const code=error instanceof Error?error.message:'media_upload_unavailable'
  return studioMediaErrors[code]||code
}
export default function CreatorMediaUpload({title,onReady,selection,titleField}:Props){
  const {connected,address,method}=useWallet()
  const base=selectStudioApiBase(import.meta.env?.VITE_STUDIO_API_BASE,getAccessApiBase())
  const pilot=base===STUDIO_CANDIDATE_ORIGIN
  const [enabled,setEnabled]=useState<boolean|null>(null)
  const [statusRetry,setStatusRetry]=useState(0)
  const [modelEnabled,setModelEnabled]=useState(false)
  const [provider,setProvider]=useState<'pinata_ipfs'|'kubo_ipfs'|'filebase_ipfs'|null>(null)
  const [file,setFile]=useState<File|null>(null)
  const [optimizing,setOptimizing]=useState(false)
  const [optimizationNote,setOptimizationNote]=useState('')
  const optimizationRunning=useRef(false)
  const [preview,setPreview]=useState('')
  const [posterFile,setPosterFile]=useState<File|null>(null)
  const [posterPreview,setPosterPreview]=useState('')
  const [description,setDescription]=useState('')
  const [rights,setRights]=useState(false)
  const [pending,setPending]=useState(false)
  const [stage,setStage]=useState<'signature'|'upload'|'metadata'|null>(null)
  const running=useRef(false)
  const pickerId=useId()
  const [needsReconciliation,setNeedsReconciliation]=useState(false)
  const [error,setError]=useState('')
  const [pinned,setPinned]=useState<Pinned|null>(null)
  // Ignore completion of a previous upload after a wallet/file/rights/title change.
  const revision=useRef(0)
  useEffect(()=>{
    revision.current+=1
    setPinned(null)
    onReady(null)
    // A request already sent may still finish server-side. On leaving the
    // page or changing signer, never open the next prompt or publish metadata.
    return ()=>{revision.current+=1}
  },[title,address,connected,method])
  useEffect(()=>{
    if(!file){setPreview('');return}
    const url=URL.createObjectURL(file);setPreview(url)
    return ()=>{URL.revokeObjectURL(url)}
  },[file])
  useEffect(()=>{
    if(!posterFile){setPosterPreview('');return}
    const url=URL.createObjectURL(posterFile)
    setPosterPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[posterFile])
  useEffect(()=>{
    if(!base){setEnabled(false);setModelEnabled(false);setProvider(null);return}
    const c=new AbortController()
    let active=true
    // Retry service readiness without forcing an app reload.
    // A retry only re-reads public config: it never authorizes an upload.
    const timeout=window.setTimeout(()=>c.abort(),12000)
    setEnabled(null)
    setModelEnabled(false)
    setProvider(null)
    fetch(base+'/v1/studio/media/config',{signal:c.signal,cache:'no-store',redirect:'error'})
      .then(async r=>r.ok?r.json():null)
      .then(j=>{if(!c.signal.aborted){const ready=pilot?pilotConfigReady(j):j?.enabled===true;setEnabled(ready);setModelEnabled(!pilot&&j?.modelEnabled===true);setProvider(ready&&['pinata_ipfs','kubo_ipfs','filebase_ipfs'].includes(j?.provider)?j.provider:null)}})
      .catch(()=>{if(!c.signal.aborted){setEnabled(false);setModelEnabled(false)}})
      .finally(()=>{window.clearTimeout(timeout);if(active && c.signal.aborted)setEnabled(false)})
    return ()=>{active=false;window.clearTimeout(timeout);c.abort()}
  },[base,statusRetry,pilot])
  const pick=(next:File|null)=>{
    // File providers may return an empty/generic MIME. The server still verifies file bytes.
    const inferred = next && (next.type==='' || next.type==='application/octet-stream')
      ? (/\.jpe?g$/i.test(next.name) ? 'image/jpeg'
        : /\.png$/i.test(next.name) ? 'image/png'
        : /\.webp$/i.test(next.name) ? 'image/webp'
        : /\.glb$/i.test(next.name) ? 'model/gltf-binary'
        : /\.mp3$/i.test(next.name) ? 'audio/mpeg'
        : /\.wav$/i.test(next.name) ? 'audio/wav'
        : /\.flac$/i.test(next.name) ? 'audio/flac' : '')
      : next?.type==='audio/x-wav' || next?.type==='audio/wave' ? 'audio/wav' : ''
    const chosen = next && inferred
      ? new File([next],next.name,{type:inferred,lastModified:next.lastModified})
      : next
    revision.current+=1
    setError('');setOptimizationNote('');setRights(false);setFile(chosen);setPosterFile(null);setPinned(null);onReady(null)
    setNeedsReconciliation(false)
    if(chosen && (!allowed[chosen.type]||chosen.size<=0||chosen.size>allowed[chosen.type])){
      setFile(null)
      setError('Formats : images JPG/PNG/WebP, vidéo MP4, musique MP3/WAV/FLAC ou modèle 3D GLB.')
    }
  }
  // Explicit handoff from the local editor. Never starts an upload or grants rights.
  const lastSelection=useRef<typeof selection>(null)
  useEffect(()=>{
    if(!selection||lastSelection.current===selection)return
    lastSelection.current=selection
    if(needsReconciliation&&file===selection.file)return
    pick(selection.file)
    setDescription(selection.description.slice(0,800))
    setRights(false)
  },[selection])
  const preparePhoto=async()=>{
    if(!pilot||!file||pending||pinned||needsReconciliation||optimizationRunning.current||!studioJpegOptimizationEligible(file))return
    const attempt=++revision.current,original=file
    optimizationRunning.current=true;setOptimizing(true);setError('')
    try{
      const optimized=await optimizeStudioJpeg(original)
      if(revision.current!==attempt)return
      pick(optimized)
      setOptimizationNote('Copie JPEG préparée : '+(original.size/1048576).toFixed(2)+' → '+(optimized.size/1048576).toFixed(2)+' Mo. Vérifiez son aperçu. Votre original reste inchangé sur votre appareil.')
    }catch(error){if(revision.current===attempt)setError(error instanceof Error?error.message:'Optimisation indisponible.')}
    finally{optimizationRunning.current=false;setOptimizing(false)}
  }
  const pin=async()=>{
    if(running.current||pending||needsReconciliation||pinned||optimizationRunning.current)return
    setError('')
    if(pilot&&file&&!pilotAcceptsFile(file)){setError('Choisissez une image JPG, PNG ou WebP de 2 Mo maximum.');return}
    if(!file||!allowed[file.type]){setError('Choisissez une image, une vidéo ou une musique (ou un modèle 3D GLB).');return}
    if(file.type==='model/gltf-binary' && (!posterFile || !['image/jpeg','image/png','image/webp'].includes(posterFile.type) || posterFile.size<1 || posterFile.size>16*1024*1024)) {
      setError('Choisissez une image de couverture JPG, PNG ou WebP de 16 Mio maximum pour ce GLB.');return
    }
    if(!base||!enabled){setError('L’envoi de votre œuvre est momentanément indisponible. Aucun paiement ni NFT créé.');return}
    if(file.type==='model/gltf-binary'&&!modelEnabled){setError('Upload GLB désactivé côté serveur : contrôle opérateur requis.');return}
    if(!connected||!address||method!=='xportal'){setError('Connexion xPortal et signature requises.');return}
    if(title.trim().length<2||title.trim().length>50){setError('Titre de 2 à 50 caractères requis.');return}
    if(!rights){setError("Confirmez que vous détenez les droits de publier ce média.");return}
    const attempt=++revision.current
    const chosenFile=file,chosenPoster=posterFile,chosenTitle=title.trim(),chosenDescription=description.trim()
    const stillCurrent=()=>revision.current===attempt
    running.current=true
    setPending(true);setStage('signature')
    let publicationStarted=false
    try{
      const ch=await postJson(base,'/v1/studio/media/challenge',{address})
      if(!stillCurrent())return
      if(!ch.message||!ch.nonce)throw new Error('Challenge de connexion indisponible.')
      const signed=await signAccessMessage(ch.message)
      if(!stillCurrent())return
      if(!signed.ok)throw new Error('Signature xPortal requise : '+signed.error)
      const session=await postJson(base,'/v1/studio/media/session',
        {address,message:ch.message,nonce:ch.nonce,signature:signed.signature})
      if(!stillCurrent())return
      if(!session.token)throw new Error('Session artiste non créée.')
      setStage('upload');publicationStarted=true
      const uploadResponse=await fetch(base+'/v1/studio/media/upload',{
        method:'POST',redirect:'error',headers:{Authorization:'Bearer '+session.token,'Content-Type':chosenFile.type,...(pilot?{'X-Studio-Rights':'accepted'}:{})},
        body:chosenFile,
      })
      const data=await uploadResponse.json().catch(()=>({error:'upload_response_invalid'}))
      if(!stillCurrent())return
      if(!uploadResponse.ok)throw new Error(data.error||'Impossible d’envoyer votre œuvre.')
      if(!data.uploadId||!data.uri)throw new Error('Upload non confirmé par le serveur.')
      let previewUploadId: string | undefined
      if(chosenFile.type==='model/gltf-binary') {
        if(!chosenPoster)throw new Error('Image de couverture manquante.')
        const posterResponse=await fetch(base+'/v1/studio/media/upload',{
          method:'POST',redirect:'error',headers:{Authorization:'Bearer '+session.token,'Content-Type':chosenPoster.type},
          body:chosenPoster,
        })
        const poster=await posterResponse.json().catch(()=>({error:'upload_response_invalid'}))
        if(!stillCurrent())return
        if(!posterResponse.ok)throw new Error(poster.error||'Impossible de publier l’image de couverture.')
        if(!poster.uploadId||!poster.uri)throw new Error('Épinglage de la couverture non confirmé.')
        previewUploadId=poster.uploadId
      }
      setStage('metadata')
      const meta=await postJson(base,'/v1/studio/media/metadata',{
        uploadId:data.uploadId,previewUploadId,title:chosenTitle,description:chosenDescription,rightsAccepted:true,
      },session.token)
      if(!stillCurrent())return
      if(!meta.mediaUri||!meta.metadataUri||!meta.attributes)
        throw new Error('Publication non confirmée.')
      const result={mediaUri:meta.mediaUri as string,metadataUri:meta.metadataUri as string,
        attributes:meta.attributes as string,title:chosenTitle}
      setPinned(result);onReady(result)
    }catch(e){
      if(stillCurrent()){
        const code=e instanceof Error?e.message:''
        if(publicationStarted||code==='metadata_pin_result_unknown_reconcile'||code==='media_pin_result_unknown_reconcile')
          setNeedsReconciliation(true)
        setError(explainStudioMediaError(e))
      }
    }
    finally{running.current=false;setPending(false);setStage(null)}
  }
  const stale=!!pinned&&pinned.title!==title.trim()
  const titleReady = title.trim().length >= 2 && title.trim().length <= 50
  return (
    <div className="xa-studio-photo-panel">
      <div className="xa-studio-upload-status" aria-live="polite">
        {enabled === null && <p className="xa-studio-note">{xaRender('Vérification de l’envoi…')}</p>}
        {enabled === false && (
          <div className="xa-studio-offline">
            <p>
              <strong>{xaRender('L’envoi de fichiers est indisponible.')}</strong>
              <span>{xaRender('Vous pouvez préparer votre œuvre sur cet appareil.')}</span>
            </p>
            <button type="button" className="xa-studio-link" onClick={() => setStatusRetry(value => value + 1)} disabled={pending}>
              {xaRender('Réessayer')}
            </button>
          </div>
        )}
      </div>
      <label htmlFor={pickerId} className={file ? 'xa-studio-photo-picker xa-studio-photo-selected' : 'xa-studio-photo-picker'}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m3 16 6-6 7 7M15 7v6m-3-3h6"/></svg>
        <span className="font-semibold">{xaRender(file ? 'Remplacer le fichier' : 'Ajouter mon œuvre')}</span>
        {pilot && !file && <span className="xa-studio-note">{xaRender('JPG, PNG ou WebP · 2 Mo maximum')}</span>}
        <input id={pickerId} type="file" disabled={pending||optimizing} accept={pilot?'.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp':'.jpg,.jpeg,.png,.webp,.mp4,.mp3,.wav,.flac,.glb,image/jpeg,image/png,image/webp,video/mp4,audio/mpeg,audio/wav,audio/flac,model/gltf-binary'}
          className="xa-studio-photo-input"
          onChange={e=>pick(e.target.files?.[0]||null)}/>
      </label>
      {!pilot && (
        <details className="xa-studio-disclosure">
          <summary>{xaRender('Formats et tailles acceptés')}</summary>
          <p className="xa-studio-note">{xaRender('JPG/PNG/WebP (16 Mo), MP4 (48 Mo), MP3 (24 Mo), WAV/FLAC (48 Mo), GLB (32 Mo).')}</p>
        </details>
      )}
      {pilot&&file&&!pilotAcceptsFile(file)&&<div className="space-y-2"><p role="alert" className="text-xs text-amber-200">Choisissez une image compatible de 2 Mo maximum pour continuer.</p>
        {studioJpegOptimizationEligible(file)&&!needsReconciliation&&<><p className="text-xs text-zinc-400">Préparer une copie JPEG plus légère sur votre appareil (dimensions et qualité réduites, métadonnées EXIF non conservées). Aucun envoi automatique.</p><button type="button" className="btn-secondary w-full min-h-[44px]" disabled={optimizing||pending} onClick={()=>void preparePhoto()}>{optimizing?'Préparation de la copie…':'Préparer une copie de ma photo'}</button></>}</div>}
      {optimizationNote&&<p role="status" className="text-xs text-zinc-300">{optimizationNote}</p>}
      {file&&<div className="space-y-2">
        {file.type.startsWith('audio/')
          ? <audio src={preview} controls preload="metadata" className="w-full" aria-label="Écouter le fichier audio sélectionné"/>
          : file.type==='video/mp4'
          ? <video src={preview} controls playsInline preload="metadata" className="w-full max-h-64 rounded-lg bg-black"/>
          : file.type==='model/gltf-binary'
          ? <>
              <StudioGlbPreview file={file}/>
              <label className="block text-xs text-zinc-300">Image de couverture obligatoire pour le NFT 3D (JPG, PNG, WebP ; 16 Mio max)
                <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="mt-1 block w-full rounded-lg border border-white/10 p-2 text-xs text-white"
                  onChange={e=>{
                    const next=e.target.files?.[0]||null
                    revision.current+=1;setPinned(null);onReady(null)
                    if(next && (!['image/jpeg','image/png','image/webp'].includes(next.type)||next.size<1||next.size>16*1024*1024)){
                      setPosterFile(null);setError('Couverture JPG/PNG/WebP jusqu’à 16 Mio uniquement.')
                    }else{setPosterFile(next);setError('')}
                  }} />
              </label>
              {posterPreview&&<img src={posterPreview} alt="Aperçu local de la couverture du modèle 3D" className="max-h-48 w-full rounded-lg object-contain bg-black" />}
              <p className="text-xs text-zinc-400">Le modèle GLB et son image de couverture seront deux fichiers épinglés séparément sur IPFS, puis liés dans un seul JSON de métadonnées. Deux uploads décomptés du quota journalier.</p>
            </>
          : <img src={preview} alt="Aperçu de votre œuvre" className="max-h-64 w-full rounded-lg object-contain bg-black"/>}
        <p className="xa-studio-note break-words">{file.name} · {(file.size/1048576).toFixed(2)} Mo</p>
        {!pinned && <p className="xa-studio-note">{xaRender("Aperçu local uniquement")}</p>}
      </div>}
      {titleField && <fieldset disabled={pending}>{titleField}</fieldset>}
      {file && (
        <details className="xa-studio-disclosure">
          <summary>{xaRender('Description (facultative)')}</summary>
          <label className="block">
            <span className="sr-only">{xaRender('Description publique du NFT')}</span>
            <textarea value={description} rows={3} maxLength={800} disabled={pending || Boolean(pinned)}
              onChange={event => {
                revision.current += 1
                setDescription(event.target.value)
                setPinned(null)
                onReady(null)
              }}
              className="block w-full px-3 py-2 text-sm" />
          </label>
        </details>
      )}
      {enabled && file && !pinned && (
        <>
          <label className="xa-studio-rights">
            <input type="checkbox" checked={rights} disabled={pending} onChange={event => {
              revision.current += 1
              setRights(event.target.checked)
              onReady(null)
            }} />
            <span>
              {xaRender('Je détiens les droits de publier cette œuvre.')}
              <small className="xa-studio-note">{xaRender('La publication et le NFT peuvent être définitifs.')}</small>
            </span>
          </label>
          {connected && method === 'xportal' ? (
            <button type="button" className="btn-primary w-full"
              disabled={!enabled||pending||optimizing||needsReconciliation||!rights||!titleReady||(pilot&&!pilotAcceptsFile(file))||(file.type==='model/gltf-binary'&&(!modelEnabled||!posterFile))}
              onClick={() => void pin()}>
              {xaRender(pending ? 'Envoi en cours…' : 'Envoyer mon œuvre')}
            </button>
          ) : (
            <button type="button" className="btn-primary w-full" disabled={!titleReady || !rights}
              onClick={requestOpenConnect}>{xaRender('Connecter xPortal')}</button>
          )}
          {title.trim().length === 1 && <p className="xa-studio-note">{xaRender('Saisissez un nom d’au moins deux caractères.')}</p>}
        </>
      )}
      {pending&&<div role="status" aria-live="polite" className="xa-studio-progress"><span aria-hidden="true" className="xa-studio-progress-dot"/>{stage==='signature'?'Confirmez votre connexion dans xPortal…':stage==='upload'?'Envoi et vérification de votre œuvre…':'Préparation et vérification des métadonnées…'}</div>}
      {file?.type==='model/gltf-binary'&&!modelEnabled&&<p role="status" className="text-xs text-amber-200">L’envoi des modèles 3D n’est pas encore disponible.</p>}
      {pinned&&!stale&&<div role="status" className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-100">
        <p className="font-semibold">{xaRender("Œuvre envoyée")}</p>
        <details><summary>Détails de publication et vérifications</summary><p>{provider==='kubo_ipfs'?'Le nœud IPFS xArtists a annoncé l’épinglage du média et des métadonnées.':provider==='filebase_ipfs'?'Filebase a annoncé l’épinglage du média et des métadonnées.':'Pinata a annoncé l’épinglage du média et des métadonnées.'} Le NFT n'est PAS encore minté.</p>
        <p className="break-all">Média : {pinned.mediaUri}</p>
        <p className="break-all">Métadonnées : {pinned.metadataUri}</p>
        <p>{pilot?'Le serveur a vérifié la relecture du fichier et des métadonnées. Une seconde copie et une durée de conservation garantie ne sont pas encore certifiées.':'Preuve de conservation non certifiée : la réponse IPFS ne prouve ni récupération indépendante des octets, ni seconde copie chez un autre nœud IPFS, ni archivage.'}</p>
        <p>Avant une signature mainnet, vérifier les fichiers et leurs empreintes SHA-256 sur des passerelles indépendantes ainsi que la collection, le destinataire et les frais. Un mint reste une action distincte signée dans votre wallet.</p></details>
      </div>}
      {needsReconciliation&&<p role="status" className="text-xs text-amber-200">
        Publication suspendue pour ce fichier : la confirmation de l’envoi est incertaine.
        Une vérification de l’opérateur est requise avant tout nouvel essai.
      </p>}
      {stale&&<p className="text-xs text-amber-200">Le titre a changé. Confirmez à nouveau la préparation avant de créer le NFT.</p>}
      {error&&<p role="alert" className="text-xs text-rose-200">{error}</p>}
    </div>
  )
}
