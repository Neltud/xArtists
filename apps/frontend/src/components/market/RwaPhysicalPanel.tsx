/**
 * RWA Physical Art panel — certificats de provenance (pas d'agrégateur Frameit).
 */
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import {marketTechnicalCopy,type MarketTechnicalKey} from '../../experience/marketTechnicalCopy'

export default function RwaPhysicalPanel() {
  const {lang}=useI18n()
  const c=(key:MarketTechnicalKey)=>marketTechnicalCopy(lang,key)
  return (
    <section className="rounded-xl border border-amber-500/20 bg-black/40 p-4 backdrop-blur-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-white">
          {c('rwaTitle')}
        </h2>
        <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-100">
          {c('rwaBadge')}
        </span>
      </div>
      <div className="space-y-2 text-sm text-white/75">
        <p>
          {c('rwaBody')}
        </p>
        <ul className="list-inside list-disc space-y-1 text-white/60">
          <li>{c('rwaEvidence')}</li>
          <li>{c('rwaNfc')}</li>
          <li>{c('rwaUnavailable')}</li>
        </ul>
        <div className="flex flex-wrap gap-2 pt-2">
          <Link
            to="/studio"
            className="rounded-md bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/30"
          >
            {c('rwaStudio')}</Link>
          <Link
            to="/agents"
            className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5"
          >
            {c('rwaPacks')}
          </Link>
        </div>
      </div>
    </section>
  )
}
