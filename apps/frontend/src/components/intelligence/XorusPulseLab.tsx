import { useState } from 'react'
import { evaluatePulse, type PulseResult } from '../../lib/xorusPulseForecast.mjs'
import { useI18n } from '../../i18n/I18nContext'
export default function XorusPulseLab(){
  const {lang}=useI18n(),fr=lang==='fr'
  const [result,setResult]=useState<PulseResult|null>(null)
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  const [horizon,setHorizon]=useState(7)
  const fmt=(n:number)=>new Intl.NumberFormat(fr?'fr-FR':'en-US',{maximumSignificantDigits:6}).format(n)
  const pct=(n:number)=>fmt(n*100)+' %'
  async function load(file:File|undefined){
    setError('');setResult(null)
    if(!file)return
    if(file.size>500000){setError(fr?'Fichier trop volumineux.':'File too large.');return}
    setLoading(true)
    try{setResult(evaluatePulse(JSON.parse(await file.text())))}catch{setError(fr?'JSON invalide.':'Invalid JSON.')}finally{setLoading(false)}
  }
  const selected=result?.ok?result.horizons.find(h=>h.days===horizon):undefined
  return <section className="xa-task-details" aria-label="xOrus PULSE PRO" data-testid="xorus-pulse-lab">
    <h2>xOrus PULSE PRO · {fr?'Laboratoire prédictif':'Forecast lab'}</h2>
    <p><strong>ABSTAIN</strong> · {fr?'Recherche locale, abonnement fermé, aucun signal certifié.':'Local research, subscription closed, no certified signal.'}</p>
    <p>{fr?'Importez deux historiques quotidiens de même actif et devise (90 à 730 jours clôturés UTC). Aucun fichier transmis, aucune cotation inventée. Les identités et droits des sources ne sont pas attestés par ce laboratoire.':'Import two daily histories for the same asset and quote (90–730 closed UTC days). No upload, no invented quote. Source identity and rights are not attested by this lab.'}</p>
    <details><summary>{fr?'Format JSON attendu':'Expected JSON format'}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{'{"asset":"EGLD","quote":"USDT","sources":[{"id":"market-a","candles":[{"date":"YYYY-MM-DD","close":1,"quoteVolume":100}]},{"id":"market-b","candles":[...]}]}'}</pre><p>{fr?'Exemple de structure, pas des données réelles. Deux listes alignées, volumes exprimés dans la devise de cotation.':'Structure example, not real data. Aligned lists, volumes in quote currency.'}</p></details>
    <label>{fr?'Historique JSON local':'Local JSON history'} <input type="file" accept=".json,application/json" disabled={loading} onChange={e=>{void load(e.target.files?.[0]);e.target.value=''}}/></label>
    {error&&<p role="alert">{error}</p>}
    {result&&!result.ok&&<p role="alert">ABSTAIN · {result.reason}</p>}
    {result?.ok&&<>
      <p>{result.asset}/{result.quote} · {result.asOf} UTC · {result.observations} {fr?'jours':'days'} · {fr?'dernière clôture composite':'last composite close'} {fmt(result.last)}</p>
      {result.stale&&<p role="status">{fr?'Historique ancien : les scénarios ne sont pas des prévisions actuelles.':'Historical data: scenarios are not current forecasts.'}</p>}
      <p>{fr?'Écart maximum déclaré entre marchés':'Maximum declared market gap'} : {pct(result.maxGap)} · {fr?'Momentum 7 j':'7d momentum'} : {pct(result.momentum7)} · {fr?'Volatilité quotidienne':'Daily volatility'} : {pct(result.sigma)} · {fr?'Ratio volume récent':'Recent volume ratio'} : {fmt(result.volumeRatio)}</p>
      <label>{fr?'Horizon (jours)':'Horizon (days)'} <select value={horizon} onChange={e=>setHorizon(Number(e.target.value))}>{[1,3,7,30].map(h=><option key={h} value={h}>{h}</option>)}</select></label>
      {selected&&<div aria-live="polite"><p><strong>{fmt(selected.low)} – {fmt(selected.high)} {result.quote}</strong> · {fr?'centre du scénario':'scenario center'} {fmt(selected.center)}</p><p>{fr?'Backtest chronologique':'Walk-forward backtest'} : {selected.backtest.n} · MAPE {pct(selected.backtest.mape)} · {fr?'référence prix inchangé':'unchanged-price baseline'} {pct(selected.backtest.naiveMape)} · {fr?'couverture observée':'observed coverage'} {pct(selected.backtest.coverage)}</p></div>}
      <p>{fr?'Fourchette exploratoire, sans probabilité garantie. Les fenêtres de test se chevauchent. Funding, macro et on-chain non intégrés ; aucun score Chair ni ordre.':'Exploratory band, no guaranteed probability. Backtest windows overlap. Funding, macro and on-chain not integrated; no Chair score or order.'}</p>
    </>}
    <p>{fr?'Sentinel : veto · Chair ≤15 % · accès premium et paiement non activés.':'Sentinel: veto · Chair ≤15% · premium access and payment disabled.'}</p>
  </section>
}
