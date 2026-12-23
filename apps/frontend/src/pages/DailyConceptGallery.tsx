import {useState,useMemo} from 'react'
import rawConcepts from '../data/daily-concepts.json'
import {searchConcepts,validateConceptArchive} from '../lib/dailyConceptArchive.mjs'
import './daily-concepts.css'

const concepts=validateConceptArchive(rawConcepts)
const fmt=(date:string,fr:boolean)=>new Intl.DateTimeFormat(fr?'fr-FR':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'))
export default function DailyConceptGallery({fr}:{fr:boolean}){
 const t=(a:string,b:string)=>fr?a:b
 const [query,setQuery]=useState(''),[ascending,setAscending]=useState(false)
 const filtered=useMemo(()=>{const found=searchConcepts(concepts,query);return ascending?[...found].reverse():found},[query,ascending])
 return <section className="daily-concepts" id="concepts" aria-labelledby="daily-concepts-title">
  <div className="daily-concepts-heading"><div><p className="daily-concepts-kicker">{t('Carnet artistique · décembre 2026','Artistic notebook · December 2026')}</p><h2 id="daily-concepts-title">{t('Catalogue des concepts','Concept catalogue')}</h2><p>{t('Une intention artistique par jour, issue du journal DAILY. Ces cartels sont des concepts originaux assistés par IA, non des œuvres finales ou des articles d’actualité vérifiés.','One artistic intention per day, from the DAILY notebook. These labels describe original AI-assisted concepts, not final artworks or verified news articles.')}</p></div><div className="daily-concepts-count"><strong>{concepts.length}</strong><span>{t('concepts datés','dated concepts')}</span></div></div>
  <div className="daily-concepts-controls"><label htmlFor="daily-concepts-query">{t('Rechercher un titre, une date ou un thème','Search by title, date or theme')}<input id="daily-concepts-query" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Ex. pouvoir, 2026-12-23','E.g. power, 2026-12-23')}/></label>
   <button type="button" className="daily-concepts-sort" onClick={()=>setAscending(v=>!v)}>{ascending?t('Plus ancien d’abord','Oldest first'):t('Plus récent d’abord','Newest first')}</button></div>
  <p className="daily-concepts-result" role="status">{filtered.length} / {concepts.length} {t('concepts','concepts')}</p>
  <div className="daily-concepts-grid">{filtered.map((c)=> <article key={c.date} id={'concept-'+c.date} className="daily-concept-card">
    <div className="daily-concept-top"><time dateTime={c.date}>{fmt(c.date,fr)}</time><span>{t('Concept','Concept')}</span></div>
    <div className="daily-concept-index" aria-hidden="true">{c.date.slice(-2)}<span>.</span></div>
    <p className="daily-concept-theme">{fr?c.themeFr:c.themeEn}</p>
    <h3>{fr?c.titleFr:c.titleEn}</h3>
    <p className="daily-concept-alt" lang={fr?'en':'fr'}>{fr?c.titleEn:c.titleFr}</p>
    <p className="daily-concept-description">{fr?c.conceptFr:c.conceptEn}</p>
    <div className="daily-concept-foot">{t('Image finale non vérifiée · Édition non publiée','Final image not verified · Edition unpublished')}</div>
  </article>)}</div>
  {!filtered.length&&<p>{t('Aucun concept trouvé.','No concept found.')}</p>}
 </section>
}
