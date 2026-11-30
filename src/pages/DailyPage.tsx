import React, { useEffect, useState } from 'react'
type Source = { url: string; publisher: string; publishedAt: string; collectedAt: string; license: string; primaryId: string; independenceGroup: string }
type Edition = { date: string; title: string; titleFr: string; analysis: string; manifestoFr: string; manifestoEn: string; sources: Source[]; image?: string; provenance: string }
const validSource = (s: Source) => { try { return new URL(s.url).protocol === 'https:' && !!s.publisher && !!s.primaryId && !!s.independenceGroup && !!s.license && !/unknown|inconnu/i.test(s.license) && Number.isFinite(Date.parse(s.publishedAt)) && Number.isFinite(Date.parse(s.collectedAt)) } catch { return false } }
export default function DailyPage() {
  const [editions, setEditions] = useState<Edition[]>([])
  const [status, setStatus] = useState('Loading editions…')
  const [query, setQuery] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    fetch(import.meta.env.BASE_URL + 'daily/editions.json', { signal: controller.signal }).then(r => { if (!r.ok) throw new Error('Unavailable'); return r.json() }).then((data: Edition[]) => {
      if (!Array.isArray(data)) throw new Error('Invalid archive')
      const accepted = data.filter(e => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.title && e.titleFr && e.analysis && e.manifestoFr && e.manifestoEn && e.provenance && Array.isArray(e.sources) && e.sources.every(validSource) && new Set(e.sources.map(s => s.independenceGroup)).size >= 2)
      setEditions(accepted.sort((a,b) => b.date.localeCompare(a.date)))
      setStatus(accepted.length ? '' : 'No verified edition published yet.')
    }).catch(() => { if (!controller.signal.aborted) setStatus('Editorial archive unavailable. Please try again later.') })
    return () => controller.abort()
  }, [])
  const filtered = editions.filter(e => [e.title,e.titleFr,e.date,e.analysis].join(' ').toLowerCase().includes(query.toLowerCase()))
  return <section style={{maxWidth:1000,margin:'auto',padding:'32px 16px'}}>
    <p style={{letterSpacing:4,color:'#a78bfa'}}>XARTISTS / DAILY</p>
    <h1 style={{fontSize:'clamp(2rem,6vw,4rem)',lineHeight:1}}>The world, reframed.</h1>
    <p>Independent editorial analysis · Original digital art · FR / EN</p>
    <label>Search editions <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Title, date, theme" /></label>
    {status && <p role="status">{status}</p>}
    {!status && !filtered.length && <p>No matching editions.</p>}
    {filtered.map(e => <article key={e.date} style={{borderTop:'1px solid #73648a',padding:'28px 0'}}>
      <time dateTime={e.date}>{e.date}</time><h2>{e.titleFr}</h2><p>{e.title}</p>
      {e.image && /^https:\/\//.test(e.image) ? <img src={e.image} alt={e.title} loading="lazy" style={{width:'100%',maxHeight:700,objectFit:'contain'}} /> : <p>Artwork not published.</p>}
      <h3>Analysis</h3><p style={{whiteSpace:'pre-wrap'}}>{e.analysis}</p>
      <h3>Manifesto · FR</h3><p style={{whiteSpace:'pre-wrap'}}>{e.manifestoFr}</p>
      <h3>Manifesto · EN</h3><p style={{whiteSpace:'pre-wrap'}}>{e.manifestoEn}</p>
      <details><summary>Sources & provenance</summary><ul>{e.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.publisher}</a> · {s.publishedAt} · {s.license}</li>)}</ul><p>{e.provenance}</p></details>
    </article>)}
  </section>
}
