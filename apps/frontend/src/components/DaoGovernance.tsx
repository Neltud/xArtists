import {localizeChild as xaLocalize, renderChild as xaRender} from '../i18n/phraseRuntime'
/**
 * DAO governance UI — pouvoir de vote uniquement proportionnel au TRO staké.
 */
import { useState, useCallback } from 'react'
import { ARTX_DRAFT } from '../config/artxTokenomics'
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
          <img src={ARTX_DRAFT.logo} alt="X Dimension — xArtists" width={80} height={55} className="shrink-0 object-contain" />
          <div className="min-w-0">
            <h3 id="artx-draft-title" className="text-lg font-semibold">ARTX — xArtists Experience Token</h3>
            <p className="text-xs text-zinc-400">Identité officielle xArtists · X Dimension</p>
          </div>
        </div>
        <p className="text-xs text-zinc-300">Paramètres de conception validés ; vote DAO en attente. Aucun token émis, aucune prévente ni mint actif. Le pouvoir de vote TRO reste inchangé.</p>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt>Supply maximale retenue</dt><dd>{ARTX_DRAFT.maxSupply.toLocaleString('fr-FR')} ARTX</dd></div>
          <div><dt>Prix indicatif</dt><dd>0,000025 USDC (prix indicatif)</dd></div>
          <div><dt>Réseau cible</dt><dd>{ARTX_DRAFT.network}</dd></div>
          <div><dt>FDV théorique</dt><dd>25 000 USDC</dd></div>
        </dl>
        <div className="space-y-2">
          {ARTX_DRAFT.allocations.map(a => (
            <div key={a.label}>
              <div className="flex justify-between gap-2 text-xs"><span>{a.label}</span><span>{a.bps / 100} %</span></div>
              <div className="h-1.5 rounded bg-zinc-800" aria-hidden="true"><div className="h-full rounded bg-purple-400" style={{width: (a.bps / 100) + '%'}} /></div>
              <p className="text-xs text-zinc-400">{a.release}</p>
            </div>
          ))}
        </div>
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
