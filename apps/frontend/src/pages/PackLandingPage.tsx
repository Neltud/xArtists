import {useI18n} from '../i18n/I18nContext'
import {genesisCopy} from '../experience/genesisCopy'
import {SourceText} from '../experience/GenesisSourceText'
/**
 * Genesis NFT pack detail — /packs/:packId. Public discovery only.
 * Owner price targets are not a quote, executable checkout, or contract price.
 * Mainstream EUR service memberships are separate and do NOT include NFTs.
 */
import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Pack3DCockpit from '../components/packs/Pack3DCockpit'
import GenesisPaymentPreview from '../components/packs/GenesisPaymentPreview'
import GenesisCard3D from '../components/packs/GenesisCard3D'
import {
  AGENT_PACK_SC_SNAPSHOT,
  PACK_COMMERCIAL,
  PACK_EDITION,
  PACK_VISUAL,
  getPack,
  type PackId,
} from '../config/agentPacks'
import { PACK_COLLECTIONS } from '../config/packNftMetadata'
import { GENESIS_TARGETS_BY_ID } from '../config/commercialTargets'
import { localizeChild as xaLocalize, renderChild as xaRender } from '../i18n/phraseRuntime'

function limitsFor(id: PackId): string[] {
  if (id === 'pulse') return ['Pas un fonds · pas d’APY promis', 'Signature xPortal obligatoire']
  if (id === 'yield')
    return ['Pas TCA / LIA full', 'Hub limité · focus DeFi', 'Pas un fonds · pas d’APY promis']
  return ['Salle Sentinel uniquement', 'Alertes sparses', 'Pas TCA / trading HF']
}

export default function PackLandingPage() {
  const {lang}=useI18n()
  const { packId } = useParams<{ packId: string }>()
  const pack = useMemo(() => getPack(packId || ''), [packId])

  if (!pack || !packId || !['pulse', 'yield', 'sentinel'].includes(packId)) {
    return <Navigate to="/intelligence/agents" replace />
  }

  const id = pack.id
  const vis = PACK_VISUAL[id]
  const ed = PACK_EDITION[id]
  const col = PACK_COLLECTIONS[id]
  const sample =
    id === 'pulse' ? 47 : id === 'yield' ? 112 : 3
  const target = GENESIS_TARGETS_BY_ID[id]
  const billing=String(PACK_COMMERCIAL.billing)

  return (
    <div className="xa-page xa-pack-detail xa-v3-genesis animate-fade-in mx-auto max-w-3xl space-y-9 px-4 pb-28 pt-5 sm:px-7 sm:pt-8" data-genesis={id}>
      <nav aria-label={genesisCopy(lang,'breadcrumb')} className="flex flex-wrap items-center gap-2 text-sm leading-6 text-[color:var(--xa-text-secondary)]">
        <Link to="/" className="hover:underline">
          xArtists
        </Link>
        <span aria-hidden>/</span>
        <Link to="/intelligence/agents" className="hover:underline">
          {xaLocalize('Packs')}
        </Link>
        <span aria-hidden>/</span>
        <span style={{ color: vis.accent }}>{pack.name}</span>
      </nav>

      <header className="xa-pack-header space-y-4">
        {lang!=='fr'&&<small>{genesisCopy(lang,'sourceText')} · FR</small>}
        <p className="section-label">{genesisCopy(lang,'packHeading')}</p>
        <h1 className="section-title display flex flex-wrap items-center gap-2">
          <span>{xaRender(pack.icon)}</span>
          <span>{xaRender(pack.name)}</span>
          <span
            className="xa-pack-tier rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide"
            style={{ borderColor: vis.border, color: vis.accent, background: vis.accentSoft }}
          >
            {pack.tierLabel}
          </span>
        </h1>
        <p className="section-lead text-[color:var(--xa-text-secondary)]">{<SourceText value={pack.tagline} lang={lang}/>}</p>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <strong className="text-3xl tabular-nums text-[color:var(--xa-text)]">{target.targetEur} €</strong>
          <span className="max-w-xl text-sm leading-6 text-[color:var(--xa-text-secondary)]">
             {genesisCopy(lang,'targetPrice')} {AGENT_PACK_SC_SNAPSHOT.pricesEgld[id]} EGLD · {genesisCopy(lang,'saleClosedShort')}
          </span>
        </div>
        <p className="text-sm leading-6 text-[color:var(--xa-text-secondary)]">
          {<SourceText value={ed.seriesName} lang={lang}/>} · {genesisCopy(lang,'maxTarget')}{' '}
          <span className="tabular-nums font-semibold" style={{ color: vis.accent }}>
            {target.cap}
          </span>{' '}
          · {billing==='one_time'?genesisCopy(lang,'oneTime'):<SourceText value={billing.replace('_','-')} lang={lang}/>} · {genesisCopy(lang,'rights')}
        </p>
      </header>

      <div className="mx-auto w-full max-w-sm px-2">
        <GenesisCard3D id={id} sampleEdition={sample} />
        <p className="mt-3 text-center text-sm leading-6 text-[color:var(--xa-text-secondary)]">
          {<SourceText value={vis.mediaMotif} lang={lang}/>} · {xaRender(col?.ticker || '')} · {genesisCopy(lang,'artworkSides')}
        </p>
      </div>

      <section className="grid gap-4 text-sm leading-6 sm:grid-cols-2">
        <div className="card xa-pack-info-card space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--xa-text-secondary)]">
            {genesisCopy(lang,'included')}
          </p>
          <ul className="space-y-1.5 text-[color:var(--xa-text-secondary)]">
            {pack.entitlements.map(e => (
              <li key={e}>✓ {<SourceText value={e} lang={lang}/>}</li>
            ))}
          </ul>
        </div>
        <div className="card xa-pack-info-card space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--xa-text-secondary)]">
            {genesisCopy(lang,'limits')}
          </p>
          <ul className="space-y-1.5 text-[color:var(--xa-text-muted)]">
            {limitsFor(id).map(e => (
              <li key={e}>— {<SourceText value={e} lang={lang}/>}</li>
            ))}
          </ul>
        </div>
      </section>

      <p role="status" className="xa-pack-status rounded-xl border border-amber-400/60 bg-amber-50 px-4 py-4 text-sm leading-7 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
        {genesisCopy(lang,'packStatus')}
      </p>

      <GenesisPaymentPreview pack={id} />
      <Pack3DCockpit packId={id} showIntents={false} />

      <section className="card xa-pack-info-card space-y-3">
        <h2 className="text-base font-semibold text-[color:var(--xa-text)]">{genesisCopy(lang,'acquisitionUnavailable')}</h2>
        <p className="text-sm leading-7 text-[color:var(--xa-text-secondary)]">
          {genesisCopy(lang,'acquisitionNote')}
        </p>
        <Link to="/offres" className="xa-pack-discover inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[color:var(--xa-border-strong)] px-4 py-2 text-sm font-semibold text-[color:var(--xa-text)]">
          {genesisCopy(lang,'viewOffers')}
        </Link>
      </section>

      <section className="card xa-pack-info-card space-y-3">
        <h2 className="text-sm font-semibold">{genesisCopy(lang,'servicesOnly')}</h2>
        <p className="text-sm leading-7 text-[color:var(--xa-text-secondary)]">
          {genesisCopy(lang,'mainstreamNote')}
        </p>
        <a
          href="https://xartists.gitbook.io/xartists/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-[color:var(--xa-border)] px-4 text-[13px] text-[color:var(--xa-text-secondary)]"
        >
          {genesisCopy(lang,'officialGuide')}
        </a>
      </section>

      <p className="text-sm leading-7 text-[color:var(--xa-text-secondary)]">
        {genesisCopy(lang,'stripeSeparate')}{' '}
        <Link to="/intelligence/agents" className="text-[color:var(--xa-accent)] underline">
          {genesisCopy(lang,'allPacks')}
        </Link>
        {' · '}
        <Link to="/workspace/agents" className="text-[color:var(--xa-accent)] underline">
          {genesisCopy(lang,'myPacks')}
        </Link>
      </p>

    </div>
  )
}
