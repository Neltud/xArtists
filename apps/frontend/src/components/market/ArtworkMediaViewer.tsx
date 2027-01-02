import {useId,useRef,useState,type ReactNode} from 'react'
import type {Lang} from '../../i18n/types'
import './artwork-media-viewer.css'

type Labels={open:string;close:string;unavailable:string;archive:string;unverified:string;quote:string}
export const artworkViewerLabels:Record<Lang,Labels>={
 fr:{open:'Voir en plein écran',close:'Fermer',unavailable:'Image indisponible',archive:'Image du catalogue historique · aucune offre confirmée.',unverified:'Image de référence · offre non vérifiée.',quote:'Prix vérifié séparément · image et droits non attestés.'},
 en:{open:'View full screen',close:'Close',unavailable:'Image unavailable',archive:'Historical catalogue image · no confirmed offer.',unverified:'Reference image · unverified offer.',quote:'Price verified separately · image and rights not certified.'},
 es:{open:'Ver a pantalla completa',close:'Cerrar',unavailable:'Imagen no disponible',archive:'Imagen del catálogo histórico · ninguna oferta confirmada.',unverified:'Imagen de referencia · oferta no verificada.',quote:'Precio verificado por separado · imagen y derechos no certificados.'},
 de:{open:'Im Vollbild ansehen',close:'Schließen',unavailable:'Bild nicht verfügbar',archive:'Bild aus dem historischen Katalog · kein bestätigtes Angebot.',unverified:'Referenzbild · Angebot nicht verifiziert.',quote:'Preis separat geprüft · Bild und Rechte nicht bestätigt.'},
 ru:{open:'Открыть на весь экран',close:'Закрыть',unavailable:'Изображение недоступно',archive:'Изображение из исторического каталога · предложение не подтверждено.',unverified:'Справочное изображение · предложение не проверено.',quote:'Цена проверена отдельно · изображение и права не подтверждены.'},
 uk:{open:'Відкрити на весь екран',close:'Закрити',unavailable:'Зображення недоступне',archive:'Зображення з історичного каталогу · пропозицію не підтверджено.',unverified:'Довідкове зображення · пропозицію не перевірено.',quote:'Ціну перевірено окремо · зображення та права не підтверджено.'},
 zh:{open:'全屏查看',close:'关闭',unavailable:'图片不可用',archive:'历史目录图片 · 无已确认报价。',unverified:'参考图片 · 报价未核实。',quote:'价格单独核实 · 图片及权利未认证。'},
 ar:{open:'عرض بملء الشاشة',close:'إغلاق',unavailable:'الصورة غير متاحة',archive:'صورة من الكتالوج التاريخي · لا يوجد عرض مؤكد.',unverified:'صورة مرجعية · عرض غير متحقق منه.',quote:'تم التحقق من السعر بشكل منفصل · الصورة والحقوق غير موثّقة.'},
}
// Only the existing public chain media host is accepted in this isolated pilot.
// No new source or licence is inferred, no thumbnail is promoted to an original.
export function approvedArtworkMedia(raw:string):string|null{
 if(typeof raw!=='string'||raw.length>2048)return null
 try{
  const u=new URL(raw)
  if(u.protocol!=='https:'||u.hostname!=='media.multiversx.com'||u.port||u.username||u.password||u.search||u.hash)return null
  return /^\/nfts\/asset\/(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{20,})(?:\/[A-Za-z0-9._~-]+)*$/i.test(u.pathname)?u.href:null
 }catch{return null}
}
export default function ArtworkMediaViewer({image,title,lang,sourceStatus='unverified',className,children}:{image:string;title:string;lang:Lang;sourceStatus?:'archive'|'unverified'|'quote';className?:string;children:ReactNode}){
 const c=artworkViewerLabels[lang]
 const safe=approvedArtworkMedia(image)
 const trigger=useRef<HTMLButtonElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const close=useRef<HTMLButtonElement>(null)
 const id=useId()
 const [failedUrl,setFailedUrl]=useState<string|null>(null)
 const [open,setOpen]=useState(false)
 const openMedia=()=>{
  const d=dialog.current
  if(!safe||!d||d.open)return
  if(typeof d.showModal!=='function')return // unavailable browser: never navigate or show an untrapped modal
  setFailedUrl(null)
  d.showModal()
  setOpen(true)
  close.current?.focus()
 }
 const finish=()=>{setOpen(false);trigger.current?.focus({preventScroll:true})}
 return <>
  <button ref={trigger} type="button" className={(className||'')+' xa-artwork-media-trigger'} aria-label={c.open+' : '+title} aria-haspopup="dialog" disabled={!safe} onClick={openMedia}>
   {children}<span className="xa-artwork-media-expand" aria-hidden="true">⤢</span>
  </button>
  <dialog ref={dialog} className="xa-artwork-media-dialog" aria-labelledby={id+'-title'} aria-describedby={id+'-status'} onClose={finish}
   onCancel={e=>{e.preventDefault();dialog.current?.close()}}>
   <header className="xa-artwork-media-header">
    <h2 id={id+'-title'}>{title}</h2>
    <button ref={close} type="button" className="xa-artwork-media-close" onClick={()=>dialog.current?.close()}>{c.close} <span aria-hidden="true">×</span></button>
   </header>
   <div className="xa-artwork-media-stage">
    {open&&safe&&failedUrl!==safe?<img src={safe} alt={title} decoding="async" referrerPolicy="no-referrer" onError={()=>setFailedUrl(safe)}/>:null}
    {open&&(!safe||failedUrl===safe)&&<p role="status">{c.unavailable}</p>}
   </div>
   <footer className="xa-artwork-media-status" id={id+'-status'}>{c[sourceStatus]}</footer>
  </dialog>
 </>
}
