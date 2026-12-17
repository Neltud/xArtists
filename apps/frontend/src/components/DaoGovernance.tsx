import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/**
 * DAO governance UI — pouvoir de vote uniquement proportionnel au TRO staké.
 */
import { useState, useCallback } from 'react'
import { ARTX_DRAFT, artxEconomicSummary, artxSaleScenario, artxReleaseEnvelope, formatArtxResearchAmount } from '../config/artxTokenomics'
import { ARTX_CONTRIBUTION_POLICY } from '../config/artxContributionPolicy'
import { Link } from 'react-router-dom'
import { TRO_GOVERNANCE_ADDRESS } from '../config/scStatus'
import { useTroStakedBalance } from '../hooks/useTroStakedBalance'
import { useCopy } from '../experience/state'
import { useI18n } from '../i18n/I18nContext'

type Proposal = {
  id: string
  titleKey: string
  bodyKey: string
  status: 'demo' | 'closed'
  yes: number
  no: number
}

const STORAGE_KEY = 'xartists_dao_votes_v1'

const DEFAULT_PROPOSALS: Proposal[] = [
  { id: 'p1', titleKey: 'dao.prop1.title', bodyKey: 'dao.prop1.body', status: 'demo', yes: 0, no: 0 },
  { id: 'p2', titleKey: 'dao.prop2.title', bodyKey: 'dao.prop2.body', status: 'demo', yes: 0, no: 0 },
]

function loadVotes(): Record<string, 'yes' | 'no'> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, 'yes' | 'no'>
  } catch {
    return {}
  }
}

export default function DaoGovernance() {
  const { t } = useI18n()
  const c = useCopy()
  const { userTro, loading } = useTroStakedBalance()
  const [votes, setVotes] = useState(loadVotes)
  const [msg, setMsg] = useState('')
  const [artxSold, setArtxSold] = useState(100)
  const [artxMonth, setArtxMonth] = useState(12)
  const artxSummary = artxEconomicSummary()
  const artxScenario = artxSaleScenario(artxSold * 100)
  const artxEnvelope = artxReleaseEnvelope(artxMonth)
  const artxAmount = (n: bigint) => formatArtxResearchAmount(n, ARTX_DRAFT.decimals)
  const quoteAmount = (n: bigint) => formatArtxResearchAmount(n, ARTX_DRAFT.quoteDecimals)

  const troStaked = userTro ?? 0
  const votingPower = Math.max(0, troStaked)

  const cast = useCallback(
    (proposalId: string, choice: 'yes' | 'no') => {
      const next = { ...votes, [proposalId]: choice }
      setVotes(next)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        localStorage.setItem(
          'xartists_dao_last_vote',
          JSON.stringify({
            proposalId,
            choice,
            votingPower,
            address: null,
            at: new Date().toISOString(),
            onChain: false,
          }),
        )
      } catch {
        /* */
      }
      setMsg(c('daoPracticeSaved'))
    },
    [votingPower, votes, c],
  )

  return (
    <div className="space-y-5">
      <details className="rounded-2xl border border-purple-500/30 bg-black/85 backdrop-blur-md p-4 shadow-2xl space-y-3">
        <summary className="cursor-pointer text-sm font-semibold text-white">{t('dao.votingPower')} · {c('demoLabel')}</summary>
        <div className="mt-4 space-y-3">
        <p className="text-[10px] uppercase tracking-[0.2em] text-purple-300/90">
          {xaRender("DAO · ")}{xaRender(t('dao.votingPower'))}
        </p>
        <p className="text-2xl font-semibold text-white tabular-nums">
          {xaRender(loading ? '…' : votingPower.toFixed(2))}
        </p>
        <p className="text-[12px] text-zinc-400">{c('daoPowerTroOnly')}</p>
        <div className="grid grid-cols-1 gap-2 text-[12px]">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <p className="text-zinc-500">{xaRender(t('dao.troStaked'))}</p>
            <p className="font-semibold text-emerald-200/90 tabular-nums">{xaRender(troStaked.toFixed(2))}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/staking" className="btn-primary text-xs">
            {xaRender(t('dao.stakeTro'))}
          </Link>
        </div>
        <p className="text-[10px] text-zinc-600">
          {xaRender("Contrat indicatif : ")}{xaRender(TRO_GOVERNANCE_ADDRESS.slice(0, 18))}…
        </p>
        </div>
      </details>

      <section aria-labelledby="artx-draft-title" className="rounded-2xl border border-purple-500/30 bg-black/85 p-4 space-y-3">
        <p className="text-xs uppercase tracking-widest text-purple-300">DAO · Étude économique · Brouillon</p>
        <div className="flex items-center gap-3">
          <img src={ARTX_DRAFT.logo} alt="ARTX — X Dimension violet et or" width={80} height={55} className="shrink-0 object-contain" />
          <div className="min-w-0">
            <h3 id="artx-draft-title" className="text-lg font-semibold">ARTX — xArtists Experience Token</h3>
            <p className="text-xs text-zinc-400">Monogramme officiel X Dimension · déclinaison ARTX violet et or</p>
          </div>
        </div>
        <p className="text-xs text-zinc-300">Paramètres de conception validés ; vote DAO en attente. Aucun token émis, aucune prévente ni mint actif. Le pouvoir de vote TRO reste inchangé.</p>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt>Supply maximale retenue</dt><dd>{ARTX_DRAFT.maxSupply.toLocaleString('fr-FR')} ARTX</dd></div>
          <div><dt>Prix indicatif</dt><dd>{formatArtxResearchAmount(BigInt(ARTX_DRAFT.priceQuoteAtomicPerToken), ARTX_DRAFT.quoteDecimals)} USDC</dd></div>
          <div><dt>Réseau cible</dt><dd>{ARTX_DRAFT.network}</dd></div>
          <div><dt>FDV théorique</dt><dd>{quoteAmount(artxSummary.fullyDilutedQuoteAtomic)} USDC</dd></div>
        </dl>
        <div className="space-y-2">
          {artxSummary.allocations.map(a => (
            <div key={a.label}>
              <div className="flex justify-between gap-2 text-xs"><span>{a.label}</span><span>{a.bps / 100} %</span></div>
              <div className="h-1.5 rounded bg-zinc-800" aria-hidden="true"><div className="h-full rounded bg-purple-400" style={{width: (a.bps / 100) + '%'}} /></div>
              <p className="text-xs text-zinc-300 tabular-nums">{artxAmount(a.atomic)} ARTX</p>
              <p className="text-xs text-zinc-400">{a.release}</p>
            </div>
          ))}
        </div>
        <details className="border-t border-white/10 pt-3 space-y-3">
          <summary className="cursor-pointer text-sm font-medium">Simulateur économique · lecture seule</summary>
          <div className="space-y-2 pt-2">
            <label htmlFor="artx-sale-scenario" className="block text-xs">Tranche de prévente vendue (hypothèse) : {artxSold} %</label>
            <input id="artx-sale-scenario" type="range" min={0} max={100} step={5} value={artxSold}
              onChange={e => setArtxSold(Number(e.target.value))} className="w-full accent-purple-400" />
            <dl className="grid grid-cols-2 gap-3 text-xs" aria-live="polite">
              <div><dt>Quantité théorique</dt><dd>{artxAmount(artxScenario.soldAtomic)} ARTX</dd></div>
              <div><dt>Produit brut théorique</dt><dd>{quoteAmount(artxScenario.grossQuoteAtomic)} USDC</dd></div>
            </dl>
            <p className="text-xs text-zinc-400">Aucune levée garantie ; hors frais. Aucun achat possible.</p>
            <label htmlFor="artx-release-month" className="block text-xs">Mois après une hypothétique date initiale : {artxMonth}</label>
            <input id="artx-release-month" type="range" min={0} max={48} step={1} value={artxMonth}
              onChange={e => setArtxMonth(Number(e.target.value))} className="w-full accent-purple-400" />
            <dl className="text-xs space-y-1" aria-live="polite">
              <div><dt>Enveloppe culture cumulée</dt><dd>{artxAmount(artxEnvelope.culture)} ARTX</dd></div>
              <div><dt>Équipe cumulée (cliff 12 mois)</dt><dd>{artxAmount(artxEnvelope.team)} ARTX</dd></div>
              <div><dt>Partenaires cumulés</dt><dd>{artxAmount(artxEnvelope.partners)} ARTX</dd></div>
            </dl>
            <p className="text-xs text-zinc-400">Plafonds calendaires théoriques, non distribués. Les budgets DAO et preuves de contribution restent requis. Trésorerie et liquidité hors calendrier automatique.</p>
          </div>
        </details>
        <details className="border-t border-white/10 pt-3">
          <summary className="cursor-pointer text-sm font-medium">Contributions culturelles · règles proposées</summary>
          <div className="space-y-2 pt-2">
            {ARTX_CONTRIBUTION_POLICY.categories.map(category => (
              <div key={category.id} className="text-xs">
                <p className="font-medium">{category.title}</p>
                <p className="text-zinc-400">{category.evidence}</p>
              </div>
            ))}
            <p className="text-xs text-zinc-300">Chaque dossier nécessite une revue indépendante, un contrôle des doublons et un budget voté. Aucun dossier accepté ni versement automatique. Le casino est exclu.</p>
          </div>
        </details>
        <p className="text-xs text-zinc-300">Utilité culturelle et services hors jeux de hasard. Aucun lien avec les résultats ou les crédits du casino. Conditions et conformité à valider avant toute offre.</p>
      </section>
      <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4 text-sm text-amber-100">{c('daoDemoWarning')}</p>
      <div className="space-y-3">
        {xaRender(DEFAULT_PROPOSALS.map(p => {
          const mine = votes[p.id]
          return (
            <article
              key={p.id}
              className="rounded-2xl border border-purple-500/25 bg-black/80 backdrop-blur-md p-4 shadow-xl space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">{xaRender(t(p.titleKey))}</h3>
                <span className="text-[10px] uppercase text-amber-200/80">{c('demoLabel')}</span>
              </div>
              <p className="text-[13px] text-zinc-400">{xaRender(t(p.bodyKey))}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={p.status !== 'demo'}
                  onClick={() => cast(p.id, 'yes')}
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold min-h-[44px] ${
                    mine === 'yes'
                      ? 'border-emerald-400/50 bg-emerald-950/40 text-emerald-100'
                      : 'border-white/15 bg-white/5 text-zinc-200'
                  }`}
                >
                  {c('daoPracticeYes')}
                </button>
                <button
                  type="button"
                  disabled={p.status !== 'demo'}
                  onClick={() => cast(p.id, 'no')}
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold min-h-[44px] ${
                    mine === 'no'
                      ? 'border-red-400/50 bg-red-950/40 text-red-100'
                      : 'border-white/15 bg-white/5 text-zinc-200'
                  }`}
                >
                  {c('daoPracticeNo')}
                </button>
                {xaRender(mine ? (
                  <span className="self-center text-[11px] text-zinc-500">
                    {xaRender(t('dao.yourVote'))} {xaRender(mine)}
                  </span>
                ) : null)}
              </div>
            </article>
          )
        }))}
      </div>

      {xaRender(msg ? <p className="text-[12px] text-cyan-200/90">{xaRender(msg)}</p> : null)}
    </div>
  )
}
