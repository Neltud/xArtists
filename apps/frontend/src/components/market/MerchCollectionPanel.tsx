import {useEffect,useRef,useState} from 'react'
type Family='textile'|'art'|'accessoires'
type Concept={family:Family;sku:string;name:string;technique:string;targetCents:number|null;designPath:string}
const allowedDesigns=new Set(['/brands/merch/xartists-cross-print.svg','/brands/merch/xartists-cross-embroidery.svg','/brands/merch/xartists-atelier-edition.svg'])
const base=import.meta.env.BASE_URL
const asset=(path:string)=>base.replace(/\/$/,'')+path
const euros=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'})
function isConcept(value:unknown):value is Concept{
 if(!value||typeof value!=='object')return false
 const p=value as Record<string,unknown>
 return typeof p.sku==='string'&&/^XART-[A-Z]+$/.test(p.sku)&&typeof p.name==='string'&&p.name.length<=100
  &&typeof p.technique==='string'&&p.technique.length<=80&&typeof p.designPath==='string'&&allowedDesigns.has(p.designPath)
  &&(p.targetCents===null||(typeof p.targetCents==='number'&&Number.isSafeInteger(p.targetCents)&&p.targetCents>0))
  &&['textile','art','accessoires'].includes(String(p.family))&&p.status==='concept'&&p.checkoutEnabled===false&&p.stock===null&&p.artworkApproved===false
}
export default function MerchCollectionPanel(){
 const atelier=useRef<HTMLDivElement>(null)
 const [items,setItems]=useState<Concept[]>([])
 const [family,setFamily]=useState<Family|'all'>('all')
 const [status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading')
 useEffect(()=>{
  let active=true
  // Same-origin canonical module also used by the 3D showroom. No API credentials, private
  // contacts or availability inferred. Vite leaves the public asset import at runtime.
  const path=asset('/game/city-merch-catalog.mjs')
  import(/* @vite-ignore */ path).then((module)=>{
   const rows:unknown=module.merchCollection
   if(!Array.isArray(rows)||rows.length!==12||module.MERCH_SKU_COUNT!==12||!rows.every(isConcept)||new Set(rows.map(x=>x.sku)).size!==rows.length)throw Error('catalog_unavailable')
   if(active){setItems(rows);setStatus('ready')}
  }).catch(()=>{if(active)setStatus('unavailable')})
  return ()=>{active=false}
 },[])
 useEffect(()=>{
  if(status!=='ready')return
  let active=true,dispose:(()=>void)|undefined
  const path=asset('/game/city-photo-atelier.mjs')
  import(/* @vite-ignore */ path).then(module=>{
   if(active&&atelier.current)dispose=module.mountPhotoAtelier(atelier.current)
  }).catch(()=>{if(active&&atelier.current)atelier.current.textContent='Aperçu photo indisponible.'})
  return ()=>{active=false;dispose?.()}
 },[status])
 return <section id="xa-merch-collection" className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-6 space-y-4" aria-labelledby="xa-merch-title">
  <header className="flex flex-wrap gap-3 justify-between items-start">
   <div><h2 id="xa-merch-title" className="text-xl font-semibold text-white">Collection xArtists · Atelier</h2>
   <p className="text-sm text-zinc-400 mt-1">Designs en préparation. Aucun article disponible à la commande.</p></div>
   <a className="inline-flex min-h-[44px] items-center rounded-xl border border-violet-400/40 px-4 text-sm text-violet-200" href={asset('/game/')+'?atelier=GH-03#cityShops'}>Visiter le showroom 3D</a>
  </header>
  <p className="text-xs text-zinc-400">Galerie des Horizons, RDC · Salon des étoffes GH-03. Les visuels sont des masters de marquage, pas des photos de produits certifiés.</p>
  <div ref={atelier}/>
  {status!=='ready'&&<p role="status" className="text-sm text-zinc-300">{status==='loading'?'Chargement de la collection…':'Catalogue momentanément indisponible.'}</p>}
  {status==='ready'&&<div className="flex flex-wrap gap-2" role="group" aria-label="Collections">
   {(['all','textile','art','accessoires'] as const).map(f=><button type="button" key={f} onClick={()=>setFamily(f)} aria-pressed={family===f}
    className={'min-h-[44px] rounded-lg border px-3 text-sm '+(family===f?'border-violet-300 text-white':'border-white/10 text-zinc-300')}>
    {f==='all'?'Tout':f==='textile'?'Textile':f==='art'?'Art':'Accessoires'}</button>)}
  </div>}
  {status==='ready'&&<ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
   {items.filter(p=>family==='all'||p.family===family).map(p=><li key={p.sku} className="xa-merch-item min-w-0 overflow-hidden rounded-xl border border-white/10">
    <img src={asset(p.designPath)} alt={'Master de marquage · '+p.name} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-contain p-3 bg-[#14101d]"/>
    <div className="p-3 space-y-1"><h3 className="text-white font-medium text-sm break-words">{p.name}</h3>
     <p className="text-zinc-400 text-xs">{p.technique}</p>
     <p className="text-violet-200 text-sm">{p.targetCents===null?'Prix à confirmer':euros.format(p.targetCents/100)+' TTC indicatifs'}</p>
    </div>
   </li>)}
  </ul>}
 </section>
}

