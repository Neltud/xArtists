import {useEffect,useState} from 'react'
import {useI18n} from '../../i18n/I18nContext'
import {VIRTUAL_MUSEUMS,type VirtualMuseum} from '../../lib/museumWorldCatalog'
import {atlasRegions,readAtlas,readPassport,togglePassport,filterAtlas,atlasMuseums,exportPassport,type Atlas,type AtlasRegion} from '../../lib/culturalAtlas.mjs'

const KEY='xartists.cultural-passport.v1'
const labels={
 fr:{title:'Atlas culturel mondial',intro:'Explore les villes du catalogue et compose ton carnet personnel.',search:'Ville, pays, lieu ou discipline',region:'Région',all:'Toutes les régions',saved:'Mon carnet uniquement',save:'Ajouter au carnet',remove:'Retirer du carnet',export:'Exporter mon carnet (JSON)',empty:'Aucun résultat.',loading:'Chargement du catalogue…',error:'Catalogue indisponible.',retry:'Réessayer',date:'Catalogue daté du',places:'Lieux référencés',virtual:'Interprétation 3D xArtists',noVirtual:'Annuaire uniquement · salle 3D non disponible',notice:'Références culturelles, pas de partenariat, d’horaires ni de réservation vérifiés. Les salles 3D sont des interprétations xArtists.',local:'Carnet personnel sur cet appareil, sans compte ni wallet.',storage:'Stockage indisponible : carnet temporaire.',count:'destinations',show:'Afficher plus',regions:['Europe','Amériques','Asie','Afrique','Océanie']},
 en:{title:'World cultural atlas',intro:'Explore catalogue cities and build your personal cultural wishlist.',search:'City, country, venue or discipline',region:'Region',all:'All regions',saved:'My passport only',save:'Add to passport',remove:'Remove from passport',export:'Export my passport (JSON)',empty:'No results.',loading:'Loading catalogue…',error:'Catalogue unavailable.',retry:'Retry',date:'Catalogue dated',places:'Referenced venues',virtual:'xArtists 3D interpretation',noVirtual:'Directory only · 3D room unavailable',notice:'Cultural references, not verified partnerships, opening hours or bookings. 3D rooms are xArtists interpretations.',local:'Personal passport on this device, no account or wallet.',storage:'Storage unavailable: temporary passport.',count:'destinations',show:'Show more',regions:['Europe','Americas','Asia','Africa','Oceania']},
 es:{title:'Atlas cultural mundial',intro:'Explora las ciudades del catálogo y crea tu cuaderno personal.',search:'Ciudad, país, lugar o disciplina',region:'Región',all:'Todas las regiones',saved:'Solo mi cuaderno',save:'Añadir al cuaderno',remove:'Quitar del cuaderno',export:'Exportar mi cuaderno (JSON)',empty:'Sin resultados.',loading:'Cargando catálogo…',error:'Catálogo no disponible.',retry:'Reintentar',date:'Catálogo del',places:'Lugares de referencia',virtual:'Interpretación 3D de xArtists',noVirtual:'Solo directorio · sala 3D no disponible',notice:'Referencias culturales, sin colaboraciones, horarios ni reservas verificados. Las salas 3D son interpretaciones de xArtists.',local:'Cuaderno personal en este dispositivo, sin cuenta ni cartera.',storage:'Almacenamiento no disponible: cuaderno temporal.',count:'destinos',show:'Mostrar más',regions:['Europa','Américas','Asia','África','Oceanía']}
}
export default function CulturalAtlas({onMuseum}:{onMuseum:(m:VirtualMuseum)=>void}){
 const {lang}=useI18n(),t=labels[lang==='fr'||lang==='es'?lang:'en']
 const [atlas,setAtlas]=useState<Atlas|null>(null),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[attempt,setAttempt]=useState(0)
 const [query,setQuery]=useState(''),[region,setRegion]=useState<AtlasRegion|'all'>('all'),[savedOnly,setSavedOnly]=useState(false),[limit,setLimit]=useState(12)
 const [saved,setSaved]=useState<string[]>(()=>{try{return readPassport(localStorage.getItem(KEY))}catch{return []}})
 const [storageError,setStorageError]=useState(false)
 useEffect(()=>{
  try{localStorage.setItem(KEY,JSON.stringify(saved));setStorageError(false)}catch{setStorageError(true)}
 },[saved])
 useEffect(()=>{
  const controller=new AbortController();let disposed=false
  const timer=setTimeout(()=>controller.abort(),10000)
  fetch(import.meta.env.BASE_URL+'data/art_tour_locations.json',{signal:controller.signal,cache:'no-cache'})
   .then(r=>{if(!r.ok)throw Error('Catalogue');return r.json()})
   .then(data=>{if(!disposed){setAtlas(readAtlas(data));setStatus('ready')}})
   .catch(()=>{if(!disposed){setAtlas(null);setStatus('error')}})
   .finally(()=>clearTimeout(timer))
  return()=>{disposed=true;clearTimeout(timer);controller.abort()}
 },[attempt])
 const results=atlas?filterAtlas(atlas.locations,{region,query,savedOnly,saved}):[]
 const passport=atlas?exportPassport(atlas,saved):null
 const download=()=>{
  if(!passport||!passport.destinations.length)return
  const url=URL.createObjectURL(new Blob([JSON.stringify(passport,null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='xartists-cultural-passport.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section aria-labelledby="cultural-atlas-title" className="space-y-4 rounded-2xl border border-white/15 p-4" data-testid="cultural-atlas">
  <header className="space-y-1">
   <p className="section-label">xArtists / WORLD CULTURE</p>
   <h2 id="cultural-atlas-title" className="section-title">{t.title}</h2><p>{t.intro}</p>
   <p className="text-sm">{t.notice}</p>
  </header>
  {status==='loading'&&<p role="status">{t.loading}</p>}
  {status==='error'&&<div><p role="alert">{t.error}</p><button className="btn-secondary" type="button" onClick={()=>{setStatus('loading');setAttempt(a=>a+1)}}>{t.retry}</button></div>}
  {status==='ready'&&atlas&&<>
   <p className="text-sm">{t.date} <time dateTime={atlas.updated}>{atlas.updated.slice(0,10)}</time> · {atlas.locations.length} {t.count}</p>
   <div className="flex flex-wrap gap-3 items-end">
    <label className="flex flex-col gap-1 flex-1 min-w-0">{t.search}<input type="search" className="rounded-lg border border-white/20 bg-transparent p-2" value={query} onChange={e=>{setQuery(e.target.value);setLimit(12)}}/></label>
    <label className="flex flex-col gap-1">{t.region}<select aria-label={t.region} className="rounded-lg border border-white/20 bg-zinc-900 text-white p-2" value={region} onChange={e=>{setRegion(e.target.value as AtlasRegion|'all');setLimit(12)}}><option value="all">{t.all}</option>{atlasRegions.map((r,i)=><option key={r} value={r}>{t.regions[i]} ({atlas.locations.filter(x=>x.region===r).length})</option>)}</select></label>
   </div>
   <div className="flex flex-wrap gap-3 items-center">
    <label><input type="checkbox" checked={savedOnly} onChange={e=>{setSavedOnly(e.target.checked);setLimit(12)}}/> {t.saved} ({passport?.destinations.length??0})</label>
    <button className="btn-secondary" type="button" disabled={!passport?.destinations.length} onClick={download}>{t.export}</button>
   </div>
   <p className="text-sm" role="status">{storageError?t.storage:t.local} · {results.length} {t.count}</p>
   {!results.length&&<p>{t.empty}</p>}
   <div className="grid gap-3 sm:grid-cols-2">
    {results.slice(0,limit).map(row=>{
     const museums=atlasMuseums(row,VIRTUAL_MUSEUMS),marked=saved.includes(row.id)
     return <article key={row.id} className="space-y-2 rounded-xl border border-white/15 p-3" data-city={row.id}>
      <p className="text-xs">{t.regions[atlasRegions.indexOf(row.region)]} · {row.country}</p>
      <h3 className="text-lg font-semibold">{row.city}</h3><p className="text-sm">{row.focus}</p>
      <details><summary>{t.places} ({row.venues.length})</summary><ul className="list-disc ps-5 text-sm">{row.venues.map((v,i)=><li key={i}>{v}</li>)}</ul></details>
      <button className="btn-secondary text-sm" type="button" aria-pressed={marked} onClick={()=>setSaved(ids=>togglePassport(ids,row.id))}>{marked?t.remove:t.save}</button>
      {museums.length?<div className="space-y-1"><p className="text-xs">{t.virtual}</p>{museums.map(m=><button key={m.id} className="btn-secondary text-sm block" type="button" onClick={()=>onMuseum(m)}>{m.name} ↗</button>)}</div>:<p className="text-xs">{t.noVirtual}</p>}
     </article>
    })}
   </div>
   {results.length>limit&&<button type="button" className="btn-secondary" onClick={()=>setLimit(n=>n+12)}>{t.show} ({Math.min(limit,results.length)}/{results.length})</button>}
  </>}
 </section>
}
