import {useState,type ChangeEvent} from 'react'
import {artDistributionChannels,exportArtDistribution,type ArtDistributionInput} from '../../lib/artDistributionDraft.mjs'
const initial:ArtDistributionInput={role:'artist',kind:'original',stock:'unknown',title:'',artist:'',medium:'',year:'',dimensions:'',condition:'',provenance:'',description:'',price:'',rightsConfirmed:false,channels:['artmajeur','catawiki']}
export default function ArtDistributionWorkspace({fr}:{fr:boolean}){
 const t=(f:string,e:string)=>fr?f:e
 const [draft,setDraft]=useState<ArtDistributionInput>(initial)
 const [files,setFiles]=useState<File[]>([])
 const [busy,setBusy]=useState(false)
 const [notice,setNotice]=useState('')
 const set=(key:keyof ArtDistributionInput,value:string|boolean|string[])=>{setDraft(previous=>({...previous,[key]:value}));setNotice('')}
 const field=(key:keyof ArtDistributionInput,label:string,max:number,area=false)=>{const props={id:'xa-dist-'+key,value:String(draft[key]),maxLength:max,onChange:(e:ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>set(key,e.target.value),className:'w-full px-3 py-2'};return <label className="xa-studio-field" htmlFor={props.id}>{label}{area?<textarea {...props} rows={3}/>:<input {...props}/>}</label>}
 const select=(key:keyof ArtDistributionInput,label:string,options:Array<[string,string]>)=><label className="xa-studio-field" htmlFor={'xa-dist-'+key}>{label}<select id={'xa-dist-'+key} value={String(draft[key])} onChange={e=>set(key,e.target.value)} className="w-full px-3 py-2">{options.map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>
 const exportPacket=async()=>{
  if(busy)return;setBusy(true);setNotice('')
  try{
   const {manifest,blob}=await exportArtDistribution(draft,files)
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='xartists-dossier-distribution.zip';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
   setNotice(manifest.stock.hold?t('Dossier exporté. Stock à confirmer : ne publie pas une deuxième annonce.','Draft exported. Confirm inventory first: do not create a second listing.'):t('Dossier privé exporté. Aucune annonce n’a été publiée.','Private draft exported. No listing has been published.'))
  }catch(error){
   const code=error instanceof Error?error.message:''
   setNotice(code==='rights_not_confirmed'?t('Confirme ton droit de proposer cette œuvre.','Confirm your authority to offer this artwork.'):code==='invalid_price'?t('Saisis un prix EUR positif, avec au plus deux décimales.','Enter a positive EUR price, with at most two decimals.'):code==='invalid_images'||code==='invalid_image_format'?t('Choisis 1 à 5 photos JPG, PNG ou WebP valides (16 Mo/photo, 32 Mo au total).','Choose 1–5 valid JPG, PNG or WebP photos (16 MB each, 32 MB total).'):t('Complète les champs essentiels et choisis au moins un canal.','Complete the essential fields and select at least one channel.'))
  }finally{setBusy(false)}
 }
 return <details id="xa-studio-distribution" className="xa-studio-disclosure card">
  <summary>{t('Vendre une œuvre sur plusieurs plateformes','Sell artwork across platforms')}</summary>
  <div className="space-y-4 pt-3">
   <p className="xa-studio-note">{t('Prépare un dossier unique pour tes annonces. Sans wallet, sans NFT obligatoire, sans transmission externe.','Prepare one reusable listing dossier. No wallet, no mandatory NFT, no external submission.')}</p>
   <form onSubmit={e=>{e.preventDefault();void exportPacket()}} className="space-y-3">
    {select('role',t('Je suis','I am'),[['artist',t('Artiste','Artist')],['gallery',t('Galeriste ou représentant autorisé','Gallery or authorized representative')],['collector',t('Collectionneur ou particulier','Collector or individual')]])}
    {select('kind',t('Type d’œuvre','Artwork type'),[['original',t('Original physique unique','Unique physical original')],['edition',t('Édition ou tirage physique','Physical edition or print')],['digital',t('Fichier numérique, hors NFT','Digital file, not an NFT')]])}
    <div className="grid gap-3 sm:grid-cols-2">{field('title',t('Titre *','Title *'),120)}{field('artist',t('Artiste *','Artist *'),100)}{field('medium',t('Technique / matériau *','Medium / materials *'),100)}{field('year',t('Année','Year'),32)}</div>
    {draft.kind!=='digital'&&<div className="grid gap-3 sm:grid-cols-2">{field('dimensions',t('Dimensions en cm *','Dimensions in cm *'),120)}{field('condition',t('État et conservation *','Condition *'),500,true)}</div>}
    {field('description',t('Description *','Description *'),2000,true)}
    {field('provenance',t('Provenance déclarée (pas de données privées) *','Declared provenance (no private details) *'),1000,true)}
    {field('price',t('Prix demandé EUR (facultatif)','Asking price EUR (optional)'),12)}
    {select('stock',t('Disponibilité déclarée','Declared availability'),[['unknown',t('À confirmer','Unconfirmed')],['unlisted',t('Disponible, sans autre annonce','Available, no other listing')],['listed',t('Déjà en annonce ailleurs','Listed elsewhere')],['reserved',t('Réservée','Reserved')],['sold',t('Vendue','Sold')]])}
    {draft.stock!=='unlisted'&&<p role="status" className="xa-studio-note">{t('Attention : ne publie pas une autre annonce tant que le stock et les exclusivités ne sont pas vérifiés.','Do not create another listing until stock and exclusivity are verified.')}</p>}
    <fieldset className="space-y-2"><legend>{t('Canaux à étudier','Channels to review')}</legend>
     {Object.entries(artDistributionChannels).map(([id,channel])=><div key={id} className="flex flex-wrap items-start gap-2 min-h-[44px]"><label className="flex items-start gap-2"><input type="checkbox" checked={draft.channels.includes(id)} onChange={e=>set('channels',e.target.checked?[...draft.channels,id]:draft.channels.filter(value=>value!==id))}/><span><strong>{channel.name}</strong> · {channel.workflow==='partner_review'?t('Intégration à qualifier','Integration to qualify'):t('Dépôt manuel à vérifier','Manual submission to review')}</span></label><a href={channel.url} target="_blank" rel="noopener noreferrer" aria-label={t('Conditions ', 'Requirements ')+channel.name}>{t('Conditions','Requirements')}</a></div>)}
    </fieldset>
    <label className="xa-studio-field" htmlFor="xa-dist-images">{t('Photos (1 à 5, privées jusqu’à ton export)','Photos (1–5, private until export)')}<input id="xa-dist-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{setFiles(Array.from(e.target.files||[]));setNotice('')}}/></label>
    <label className="flex items-start gap-2"><input type="checkbox" checked={draft.rightsConfirmed} onChange={e=>set('rightsConfirmed',e.target.checked)}/>{t('Je déclare être autorisé à proposer cette œuvre et à utiliser ces photos.','I declare that I have authority to offer this artwork and use these photos.')}</label>
    <p className="xa-studio-note">{t('Le fichier ZIP contient photos et métadonnées. Vérifie les conditions, les droits, la disponibilité et les métadonnées personnelles des photos avant tout envoi. Réserve l’original avant une soumission aux enchères. Aucun canal n’est connecté.','The ZIP contains photos and metadata. Check terms, rights, inventory and personal photo metadata before submission. Reserve the original before auction submission. No channel is connected.')}</p>
    <button className="btn-secondary w-full min-h-[44px]" disabled={busy||!draft.rightsConfirmed} type="submit">{busy?t('Préparation…','Preparing…'):t('Exporter le dossier privé ZIP','Export private ZIP dossier')}</button>
    <p role="status" aria-live="polite">{notice}</p>
   </form>
  </div>
 </details>
}
