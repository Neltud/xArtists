import {genesisCopy,genesisTemplate} from '../experience/genesisCopy'
import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/** Packs Agents — Genesis limited · œuvres série Tuduri. */
import { useEffect, useRef, useState } from 'react'
import LiveAssetTape from '../components/LiveAssetTape'
import XorusAgentEvidence from '../components/intelligence/XorusAgentEvidence'
import XorusNetworkStatus from '../components/intelligence/XorusNetworkStatus'
import { useI18n } from '../i18n/I18nContext'
import {SourceText} from '../experience/GenesisSourceText'
import { Link, useSearchParams } from 'react-router-dom'
import Pack3DCockpit from '../components/packs/Pack3DCockpit'
import { AGENT_PACKS, AGENT_PACK_SC_SNAPSHOT, AGENT_PACK_MEDIA_SNAPSHOT, PACK_EDITION, PACK_VISUAL, type PackId } from '../config/agentPacks'
import { PACK_COLLECTIONS } from '../config/packNftMetadata'
import { GENESIS_TARGETS_BY_ID } from '../config/commercialTargets'

const PACKS = AGENT_PACKS

function limitsFor(id: PackId): string[] {
  if (id === 'pulse') return ['Pas un fonds · pas d’APY promis', 'Signature xPortal obligatoire']
  if (id === 'yield')
    return ['Pas TCA / LIA full', 'Hub limité · focus DeFi', 'Pas un fonds · pas d’APY promis']
  return ['Salle Sentinel uniquement', 'Alertes sparses', 'Pas TCA / trading HF']
}

export default function Agents() {
  const [params] = useSearchParams()
  const { lang } = useI18n()
  const genesisRef = useRef<HTMLDetailsElement>(null)
  const [showNetworkEvidence,setShowNetworkEvidence]=useState(false)
  const [showPacks, setShowPacks] = useState(false)
  const [selected, setSelected] = useState<PackId | null>(null)
  const active = PACKS.find(p => p && p.id === selected) || null

  useEffect(() => {
    const q = params.get('pack')
    if (q === 'pulse' || q === 'yield' || q === 'sentinel') {
      setSelected(q)
      setShowPacks(true)
      if(genesisRef.current)genesisRef.current.open=true
    }
  }, [params])

  return (
    <div className="xa-page xa-agents-discovery animate-fade-in mx-auto max-w-4xl space-y-8 px-4 pb-28 pt-6 sm:px-7">
      <header className="xa-intelligence-hero">
        <p className="xa-intelligence-eyebrow">xOrus</p>
        <h1>{genesisCopy(lang,'agentsTitle')}</h1>
        <p>{genesisCopy(lang,'rolesIntro')}</p>
        <p>{genesisCopy(lang,'dataInternal')}</p>
        <p role="status" className="xa-intelligence-status">{genesisCopy(lang,'readonly')}</p>
      </header>
      <details className="xa-simple-evidence"><summary>{genesisCopy(lang,'marketPrices')}</summary><LiveAssetTape/></details>
      <section className="space-y-4" aria-label={genesisCopy(lang,'threeRoles')}>
        <h2 className="text-xl font-semibold">{genesisCopy(lang,'explore')}</h2>
        <div className="xa-intelligence-cards">
          <article className="xa-intelligence-card">
            <p className="xa-intelligence-eyebrow">Pulse · 01</p>
            <h3>{genesisCopy(lang,'analyse')}</h3>
            <p>{genesisCopy(lang,'analysisNote')}</p>
            <Link to="/xorus">{genesisCopy(lang,'readAnalysis')}</Link>
          </article>
          <article className="xa-intelligence-card">
            <p className="xa-intelligence-eyebrow">Yield · 02</p>
            <h3>{genesisCopy(lang,'studyDefi')}</h3>
            <p>{genesisCopy(lang,'compareLiquidity')}</p>
            <Link to="/lab?view=simulation">{genesisCopy(lang,'trySimulation')}</Link>
          </article>
          <article className="xa-intelligence-card">
            <p className="xa-intelligence-eyebrow">Sentinel · 03</p>
            <h3>{genesisCopy(lang,'risks')}</h3>
            <p>{genesisCopy(lang,'riskNote')}</p>
            <Link to="/xorus">{genesisCopy(lang,'checkXorus')}</Link>
          </article>
        </div>
      </section>
      <details className="xa-simple-evidence">
        <summary><strong>{genesisCopy(lang,'results')}</strong>
          <span>{genesisCopy(lang,'serverStatus')}</span>
        </summary>
        <XorusAgentEvidence />
      </details>
      <details className="xa-simple-evidence" onToggle={event=>setShowNetworkEvidence(event.currentTarget.open)}>
        <summary>{genesisCopy(lang,'networkObservations')}</summary>
        {showNetworkEvidence&&<XorusNetworkStatus/>}
      </details>
      <details ref={genesisRef} className="xa-intelligence-advanced" onToggle={event=>setShowPacks(event.currentTarget.open)}>
        <summary>{genesisCopy(lang,'genesisCatalog')}</summary>
        <p className="xa-intelligence-note mt-3 mb-4">{genesisCopy(lang,'genesisConcept')}</p>
        {showPacks && <div className="space-y-8">
      <header className="space-y-4 border-b border-[color:var(--xa-border)] pb-7">
        <p className="section-label">{xaRender('Genesis · Limited')}</p>
        <h2 className="section-title display">{xaRender('Pulse · Yield · Sentinel')}</h2>
        <p className="section-lead text-[color:var(--xa-text-secondary)]">
          {genesisCopy(lang,'catalogLead')}
        </p>
        <div role="status" className="xa-agent-notice rounded-xl border border-amber-400/60 bg-amber-50 p-4 text-sm leading-7 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
          <p className="font-semibold text-[color:var(--xa-text)]">
            {genesisCopy(lang,'mediaNotReady')}
          </p>
          <p className="mt-1">
            {genesisTemplate(lang,'snapshot',{date:AGENT_PACK_MEDIA_SNAPSHOT.observedDate,indexed:AGENT_PACK_MEDIA_SNAPSHOT.indexedTotal,ready:AGENT_PACK_MEDIA_SNAPSHOT.mediaReadyTotal})}
          </p>
          <a href="https://api.multiversx.com/collections/XAIPLS-2cf72b/nfts?size=20"
            target="_blank" rel="noopener noreferrer"
            className="mt-1 inline-block underline underline-offset-2 text-[color:var(--xa-accent)]">
            {genesisCopy(lang,'verifyPulse')}
          </a>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-[color:var(--xa-text-muted)]">
          <span className="rounded-full border border-[color:var(--xa-border)] px-2 py-0.5">{xaRender('Pulse 111')}</span>
          <span className="rounded-full border border-[color:var(--xa-border)] px-2 py-0.5">{xaRender('Yield 333')}</span>
          <span className="rounded-full border border-[color:var(--xa-border)] px-2 py-0.5">{xaRender('Sentinel 777')}</span>
          <span className="rounded-full border border-[color:var(--xa-accent)]/30 bg-[color:var(--xa-accent-soft)] px-2 py-0.5 text-[color:var(--xa-accent)]">
            {genesisCopy(lang,'noPaymentDelivery')}
          </span>
        </div>
      </header>

      {lang!=='fr'&&<small>{genesisCopy(lang,'sourceText')} · FR</small>}
      <div className="grid gap-4 sm:grid-cols-3">
        {xaRender(
          PACKS.map(p => {
            const col = PACK_COLLECTIONS[p.id]
            const vis = PACK_VISUAL[p.id]
            const ed = PACK_EDITION[p.id]
            const isSel = selected === p.id
            return (
              <div key={p.id} className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSelected(p.id)}
                  className="card xa-agent-choice w-full min-h-[220px] text-left card-play transition-colors"
                  aria-pressed={isSel}
                  style={{ borderColor: isSel ? vis.border : undefined }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[15px] font-semibold text-[color:var(--xa-text)]">
                      {xaRender(p.icon)} {xaRender(p.name)}
                    </p>
                    <span
                      className="xa-agent-tier rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-wide"
                      style={{ borderColor: vis.border, color: vis.accent, background: vis.accentSoft }}
                    >
                      {xaRender(p.tierLabel)}
                    </span>
                  </div>
                  <p className="mt-2 break-all font-mono text-xs leading-5 text-[color:var(--xa-text-secondary)]">{xaRender(col?.ticker)}</p>
                  <p className="mt-2 text-sm leading-6 text-[color:var(--xa-text-secondary)]">{<SourceText value={p.tagline} lang={lang}/>}</p>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-xl tabular-nums text-[color:var(--xa-text)]">
                        {xaRender(GENESIS_TARGETS_BY_ID[p.id].targetEur)}{' '}
                        <span className="text-sm text-[color:var(--xa-text-muted)]">{genesisCopy(lang,'targetNotPayable')}</span>
                      </p>
                      <p className="text-sm mt-1 text-[color:var(--xa-text-secondary)]">
                        {genesisCopy(lang,'contractSnapshot')+' '+AGENT_PACK_SC_SNAPSHOT.pricesEgld[p.id]+' EGLD · '+genesisCopy(lang,'saleClosedShort')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums" style={{ color: vis.accent }}>
                        {xaRender(String(ed.maxSupply))}
                      </p>
                      <p className="text-xs uppercase tracking-wider text-[color:var(--xa-text-muted)]">{xaRender('max')}</p>
                    </div>
                  </div>
                  <p className="text-xs mt-2 text-[color:var(--xa-text-muted)]">
                    {genesisCopy(lang,'signals')}
                    {xaRender(String(p.signalIntensity))} · {<SourceText value={p.features.actionsPerWeek} lang={lang}/>}
                  </p>
                </button>
                <p className="text-xs text-[color:var(--xa-text-muted)]">
                  {genesisTemplate(lang,'indexed',{indexed:AGENT_PACK_MEDIA_SNAPSHOT.packs[p.id].indexed,ready:AGENT_PACK_MEDIA_SNAPSHOT.packs[p.id].nonEmptyMediaUris})}
                </p>
                <Link
                  to={`/packs/${p.id}`}
                  className="block text-center text-xs text-[color:var(--xa-accent)] underline"
                >
                  {genesisCopy(lang,'productPage')}
                </Link>
              </div>
            )
          }),
        )}
      </div>

      {xaRender(
        active && (
          <section
            className="card xa-agent-selected space-y-5"
            style={{ borderColor: PACK_VISUAL[active.id].border }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[color:var(--xa-text)]">
                  {xaRender(active.icon)} {xaRender(active.name)}{' '}
                  <span className="text-xs font-normal text-[color:var(--xa-text-muted)]">{xaRender(active.tierLabel)}</span>
                </h2>
                <p className="text-xs mono mt-0.5 text-[color:var(--xa-text-muted)]">
                  {xaRender(PACK_COLLECTIONS[active.id]?.ticker)} · {<SourceText value={active.seriesName} lang={lang}/>}
                </p>
                <p className="text-[13px] mt-1 text-[color:var(--xa-text-secondary)]">{<SourceText value={active.activity} lang={lang}/>}</p>
                <p className="text-xs mt-1 text-[color:var(--xa-text-muted)]">
                  {genesisCopy(lang,'artwork')} {<SourceText value={PACK_VISUAL[active.id].mediaMotif} lang={lang}/>}
                </p>
              </div>
              <div
                className="rounded-xl border px-3 py-2 text-center"
                style={{
                  borderColor: PACK_VISUAL[active.id].border,
                  background: PACK_VISUAL[active.id].accentSoft,
                }}
              >
                <p className="text-lg font-bold tabular-nums" style={{ color: PACK_VISUAL[active.id].accent }}>
                  {xaRender(String(active.maxSupply))}
                </p>
                <p className="text-xs uppercase tracking-widest text-[color:var(--xa-text-muted)]">
                  {genesisCopy(lang,'maxEdition')}
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs uppercase text-[color:var(--xa-text-muted)] mb-1">{genesisCopy(lang,'included')}</p>
                <ul className="space-y-1 text-[color:var(--xa-text-secondary)]">
                  {xaRender(active.entitlements.map(e => (
                    <li key={e}>✓ {<SourceText value={e} lang={lang}/>}</li>
                  )))}
                </ul>
              </div>
              <div>
                <p className="text-xs uppercase text-[color:var(--xa-text-muted)] mb-1">{genesisCopy(lang,'limits')}</p>
                <ul className="space-y-1 text-[color:var(--xa-text-muted)]">
                  {xaRender(limitsFor(active.id).map(e => (
                    <li key={e}>— {<SourceText value={e} lang={lang}/>}</li>
                  )))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {xaRender(
                active.strategies.map(s => (
                  <span
                    key={s}
                    className="rounded-full border border-[color:var(--xa-border)] px-2 py-0.5 text-xs mono text-[color:var(--xa-text-muted)]"
                  >
                    {<SourceText value={s} lang={lang}/>}
                  </span>
                )),
              )}
            </div>

            <Pack3DCockpit packId={active.id} showIntents={false} />
            <p role="status" className="xa-agent-notice rounded-xl border border-amber-400/60 bg-amber-50 p-4 text-sm leading-7 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">{genesisCopy(lang,'saleClosed')}</p>
            <div className="flex flex-wrap gap-3 text-sm">
              <Link to={`/packs/${active.id}`} className="text-[color:var(--xa-accent)] underline">
                {genesisCopy(lang,'productPage')}
              </Link>
              <Link to="/workspace/agents" className="text-[color:var(--xa-accent)] underline">
                {genesisCopy(lang,'myPacks') + ' →'}
              </Link>
            </div>
          </section>
        ),
      )}


      <div className="rounded-xl border border-[color:var(--xa-border)] bg-[color:var(--xa-surface)] px-4 py-4 text-sm leading-7 text-[color:var(--xa-text-secondary)] space-y-2">
        <p className="font-medium text-[color:var(--xa-text-secondary)]">{genesisCopy(lang,'flow')}</p>
        <p>{genesisCopy(lang,'flowNote')}</p>
        <p>{genesisCopy(lang,'flowRights')}</p>
      </div>
        </div>}
      </details>
    </div>
  )
}
