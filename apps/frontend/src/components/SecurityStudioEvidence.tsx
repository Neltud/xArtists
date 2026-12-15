import {useEffect,useState} from 'react'
import {useI18n} from '../i18n/I18nContext'
import {fetchSecurityEvidence,type SecurityEvidence} from '../lib/securityEvidence.mjs'

const PR_URL='https://github.com/Neltud/xArtists/pull/743'
export default function SecurityStudioEvidence(){
  const {lang}=useI18n(),fr=lang==='fr'
  const [revision,setRevision]=useState(0)
  const [evidence,setEvidence]=useState<SecurityEvidence|null>(null)
  const [loading,setLoading]=useState(true)
  useEffect(()=>{
    const controller=new AbortController()
    let active=true
    const timeout=window.setTimeout(()=>controller.abort(),12000)
    setEvidence(null)
    setLoading(true)
    void fetchSecurityEvidence({signal:controller.signal})
      .then(result=>{if(active)setEvidence(result)})
      .catch(()=>{if(active)setEvidence(null)})
      .finally(()=>{window.clearTimeout(timeout);if(active)setLoading(false)})
    return()=>{active=false;controller.abort();window.clearTimeout(timeout)}
  },[revision])
  const run=evidence?.run
  const runLabels={passed:fr?'Réussi':'Passed',failed:fr?'Échec':'Failed',pending:fr?'En cours':'Pending',inconclusive:fr?'Non concluant':'Inconclusive'}
  const prLabels={merged:fr?'Fusionnée':'Merged',closed:fr?'Fermée':'Closed',draft:fr?'Brouillon':'Draft',open:fr?'Ouverte':'Open'}
  const unknown=loading?(fr?'Vérification…':'Checking…'):(fr?'Non vérifié':'Unverified')
  const format=(value:string)=>new Date(value).toLocaleString(fr?'fr-FR':'en-GB')
  return <section aria-labelledby="security-studio-title" data-testid="security-studio-evidence"
    className="space-y-4 rounded-2xl border border-violet-500/30 bg-[var(--xa-panel)] p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--xa-muted)]">xArtists · Security Studio</p>
        <h2 id="security-studio-title" className="mt-1 text-xl font-semibold text-[var(--xa-text)]">{fr?'Centre de vérification':'Verification centre'}</h2>
      </div>
      <button type="button" className="btn-secondary min-h-[44px] px-4 text-sm" disabled={loading}
        onClick={()=>{setEvidence(null);setLoading(true);setRevision(n=>n+1)}}>{fr?'Actualiser':'Refresh'}</button>
    </header>
    <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
      <article className="min-w-0 rounded-xl border border-[var(--xa-border)] p-4">
        <h3 className="text-sm text-[var(--xa-muted)]">{fr?'Séparation documentaire · CI':'Documentation boundary · CI'}</h3>
        <p className="mt-2 text-xl font-semibold text-[var(--xa-text)]">{run?runLabels[run.state]:unknown}</p>
        {run&&<><time className="block text-xs text-[var(--xa-muted)]" dateTime={run.updatedAt}>{format(run.updatedAt)}</time>
          <a className="mt-2 inline-flex min-h-[44px] items-center text-sm underline" href={run.url} target="_blank" rel="noopener noreferrer">{fr?'Preuve GitHub':'GitHub evidence'}</a></>}
      </article>
      <article className="min-w-0 rounded-xl border border-[var(--xa-border)] p-4">
        <h3 className="text-sm text-[var(--xa-muted)]">{fr?'Intégration · PR #743':'Integration · PR #743'}</h3>
        <p className="mt-2 text-xl font-semibold text-[var(--xa-text)]">{evidence?prLabels[evidence.pr.state]:unknown}</p>
        {evidence&&<><code title={evidence.pr.sha} className="block text-xs text-[var(--xa-muted)]">{evidence.pr.sha.slice(0,12)}</code>
          <time className="block text-xs text-[var(--xa-muted)]" dateTime={evidence.pr.updatedAt}>{format(evidence.pr.updatedAt)}</time></>}
        <a className="mt-2 inline-flex min-h-[44px] items-center text-sm underline" href={PR_URL} target="_blank" rel="noopener noreferrer">{fr?'Voir la PR':'View PR'}</a>
      </article>
    </div>
    {!loading&&!run&&<p role="status" className="text-sm text-[var(--xa-muted)]">{fr?'Aucun résultat CI correspondant à cette révision n’a pu être confirmé.':'No CI result matching this revision could be confirmed.'}</p>}
    <p className="text-xs leading-6 text-[var(--xa-muted)]">
      {fr?'Lecture seule · contrôle de chemin documentaire, pas un audit de contrats ni une autorisation de production. Aucun wallet requis.':'Read only · documentation path check, not a contract audit or production authorization. No wallet required.'}
      {evidence&&<><span> · {fr?'Consultation : ':'Observed: '}</span><time dateTime={evidence.observedAt}>{format(evidence.observedAt)}</time></>}
    </p>
  </section>
}
