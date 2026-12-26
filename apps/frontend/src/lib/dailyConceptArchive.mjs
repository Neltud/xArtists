// Artistic concept cards are never editorial editions or NFT assets.
const FIELDS=['date','titleFr','titleEn','themeFr','themeEn','conceptFr','conceptEn','status','imageStatus','editorialStatus']
const text=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[<>]/.test(v)
export function validateConceptArchive(rows){
 if(!Array.isArray(rows)||rows.length>10000)throw Error('Invalid concept archive')
 const dates=new Set()
 for(const r of rows){
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==FIELDS.length||!FIELDS.every(f=>Object.hasOwn(r,f)))throw Error('Invalid concept card')
  if(typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date||dates.has(r.date))throw Error('Invalid or duplicate concept date')
  if(r.status!=='concept'||r.imageStatus!=='not_verified'||r.editorialStatus!=='not_approved')throw Error('Concept cannot attest artwork or editorial publication')
  if(!['titleFr','titleEn','themeFr','themeEn'].every(k=>text(r[k],180))||!['conceptFr','conceptEn'].every(k=>text(r[k],700)))throw Error('Invalid concept text')
  dates.add(r.date)
 }
 return [...rows].sort((a,b)=>b.date.localeCompare(a.date))
}
const norm=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim()
export function searchConcepts(rows,query){const q=norm(query);return rows.filter(r=>!q||norm([r.date,r.titleFr,r.titleEn,r.themeFr,r.themeEn,r.conceptFr,r.conceptEn].join(' ')).includes(q))}
