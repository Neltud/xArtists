import {useEffect,useState} from 'react'
import DailyArtLab from './DailyArtLab'
import DailyConceptGallery from './DailyConceptGallery'
import {useI18n} from '../i18n/I18nContext'
import {validateArchive,type DailyEdition} from '../lib/dailyArchive.mjs'
export default function DailyPage(){
  const {lang}=useI18n(),fr=lang==='fr',t=(a:string,b:string)=>fr?a:b
  const [editions,setEditions]=useState<DailyEdition[]>([]),[state,setState]=useState<'loading'|'ready'|'error'>('loading'),[query,setQuery]=useState('')
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const abort=new AbortController()
    fetch(import.meta.env.BASE_URL+'data/daily/editions.json',{signal:abort.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Archive');return r.json()}).then(data=>{if(!abort.signal.aborted){setEditions(validateArchive(data));setState('ready')}}).catch(()=>{if(!abort.signal.aborted){setEditions([]);setState('error')}})
    return ()=>abort.abort()
  },[attempt])
  const filtered=editions.filter(e=>[e.date,e.title,e.titleFr,e.analysis].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="xa-v3-journal" style={{maxWidth:1100,margin:'auto',padding:'clamp(16px,4vw,48px)'}}>
    <header className="xa-v3-journal-masthead"><p className="xa-eyebrow">XARTISTS / DAILY</p><h1>{t('Le monde, autrement.','The world, reframed.')}</h1><p>{t('Actualité internationale · Art numérique · Regard critique','World news · Digital art · Critical perspective')}</p></header>
    <DailyConceptGallery fr={fr}/>
    <h2>{t('Archive éditoriale vérifiée','Verified editorial archive')}</h2>
    <label>{t('Rechercher une édition','Search editions')} <input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    {state==='loading'&&<p role="status">{t('Chargement…','Loading…')}</p>}
    {state==='error'&&<div><p role="alert">{t('Archive indisponible ou non conforme. L’atelier reste accessible.','Archive unavailable or invalid. The studio remains available.')}</p><button type="button" onClick={()=>{setState('loading');setAttempt(a=>a+1)}}>{t('Réessayer','Retry')}</button></div>}
    {state==='ready'&&!filtered.length&&<p role="status">{editions.length?t('Aucun résultat.','No matches.'):t('Aucune édition vérifiée publiée.','No verified edition published.')}</p>}
    {state==='ready'&&filtered.map(e=><article key={e.date} className="xa-v3-journal-edition">
      <time dateTime={e.publishedAt}>{e.date}</time><h2>{fr?e.titleFr:e.title}</h2><p>{fr?e.title:e.titleFr} · 1/1</p>
      {e.image?<img src={e.image} alt={fr?e.titleFr:e.title} loading="lazy" referrerPolicy="no-referrer" style={{width:'100%',maxHeight:720,objectFit:'contain'}}/>:<details><summary>{t('Image non générée · Prompt','Image not generated · Prompt')}</summary><p>{e.artPrompt}</p></details>}
      <h3>{t('Analyse','Analysis')}</h3><p style={{whiteSpace:'pre-wrap'}}>{e.analysis}</p>
      <h3>Manifesto · {fr?'FR':'EN'}</h3><p style={{whiteSpace:'pre-wrap'}}>{fr?e.manifestoFr:e.manifestoEn}</p>
      <details><summary>{t('Autre langue','Other language')}</summary><p>{fr?e.manifestoEn:e.manifestoFr}</p></details>
      <details><summary>{t('Sources et provenance','Sources and provenance')}</summary><ul>{e.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.publisher}</a> · {s.publishedAt} · <a href={s.rightsEvidence} target="_blank" rel="noreferrer">{s.license}</a></li>)}</ul><p>{e.provenance}</p></details>
      <button type="button" onClick={()=>{const blob=new Blob([JSON.stringify({name:e.title,title_fr:e.titleFr,description:e.manifestoEn,description_fr:e.manifestoFr,edition:e.edition,image:e.image??null,provenance:e.provenance,date:e.date,attributes:[{trait_type:'Edition',value:'1/1'}]},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='xartists-daily-'+e.date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}>{t('Exporter les métadonnées NFT (sans mint)','Export NFT metadata (no mint)')}</button>
    </article>)}
    <DailyArtLab fr={fr}/>
  </section>
}
