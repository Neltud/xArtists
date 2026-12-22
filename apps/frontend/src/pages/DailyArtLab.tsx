import {useState} from 'react'
import {createDailyStudy} from '../lib/dailyArtLab.mjs'

export default function DailyArtLab({fr}:{fr:boolean}){
  const t=(a:string,b:string)=>fr?a:b
  const [seed,setSeed]=useState(1),[palette,setPalette]=useState(0)
  const study=createDailyStudy(seed,palette)
  const exportStudy=()=>{
    const url=URL.createObjectURL(new Blob([study.svg],{type:'image/svg+xml'}))
    const a=document.createElement('a')
    a.href=url;a.download=study.filename;document.body.appendChild(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <section aria-labelledby="daily-art-lab-title" style={{margin:'24px 0',padding:16,border:'1px solid currentColor',borderRadius:16}}>
    <p className="xa-eyebrow">{t('ATELIER LIBRE · HORS ARCHIVE','OPEN STUDIO · OUTSIDE ARCHIVE')}</p>
    <h2 id="daily-art-lab-title">{t('Humain / Machine','Human / Machine')}</h2>
    <p>{t('Compose une étude originale. Aucune actualité ni donnée de marché simulée.','Compose an original study. No simulated news or market data.')}</p>
    <img src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(study.svg)} alt={t('Composition abstraite : silhouette partagée entre humain et machine','Abstract composition: a silhouette divided between human and machine')} style={{display:'block',width:'100%',maxWidth:360,margin:'12px auto',height:'auto'}}/>
    <div style={{display:'flex',flexWrap:'wrap',gap:12,alignItems:'center'}}>
      <label>{t('Palette','Palette')} <select value={palette} onChange={e=>setPalette(Number(e.target.value))}>
        <option value={0}>{t('Violet / ivoire','Violet / ivory')}</option>
        <option value={1}>{t('Jade / cuivre','Jade / copper')}</option>
        <option value={2}>{t('Rose / azur','Rose / azure')}</option>
      </select></label>
      <button type="button" onClick={()=>setSeed(s=>s===9999?1:s+1)}>{t('Nouvelle composition','New composition')}</button>
      <button type="button" onClick={exportStudy}>{t('Exporter SVG','Export SVG')}</button>
    </div>
    <p role="status">{t('Étude','Study')} {seed} · {t('Création procédurale locale, sans mint ni publication.','Local procedural creation, no mint or publication.')}</p>
  </section>
}
