import { useEffect, useState } from 'react'
import {useI18n} from '../../i18n/I18nContext'
import {marketTechnicalCopy,type MarketTechnicalKey} from '../../experience/marketTechnicalCopy'

/**
 * Artprice by Artmarket.com: official source links, NOT a data feed or
 * endorsement. Paid records require a written B2B data license.
 * No scraping, valuations, backend keys, analytics or cross-site embeds.
 */
const ART_PRICE_OFFICIAL_REPORT =
  'https://fr.artprice.com/artprice-news/13751/le-rapport-mondial-du-marche-de-l-art-2025-par-artprice-la-reprise-tant-attendue-semble-avoir-commence'
const ART_PRICE_CONTEMPORARY_2026 =
  'https://fr.artprice.com/artprice-reports/le-marche-de-lart-contemporain-2026'
const ART_PRICE_OFFICIAL_SITE = 'https://fr.artprice.com/'

export default function ArtpriceOfficialPanel() {
  const {lang}=useI18n()
  const c=(key:MarketTechnicalKey)=>marketTechnicalCopy(lang,key)
  const base = ((import.meta.env.VITE_ACCESS_API_BASE as string | undefined) || '').replace(/\/$/, '')
  const [status, setStatus] = useState<'checking' | 'pending_license' | 'unavailable'>('checking')

  useEffect(() => {
    if (!/^https:\/\//.test(base)) { setStatus('pending_license'); return }
    const controller = new AbortController()
    fetch(base + '/v1/artprice/status', { cache: 'no-store', signal: controller.signal })
      .then(async r => {
        if (!r.ok) throw new Error('artprice_status_unavailable')
        const body = await r.json() as { licensed?: boolean; records_available?: boolean }
        // No unverified provider data is displayed, even if a remote response
        // claims enabled; an integration audit and legal grant are required.
        setStatus(body.licensed === false && body.records_available === false
          ? 'pending_license' : 'unavailable')
      })
      .catch(() => { if (!controller.signal.aborted) setStatus('unavailable') })
    return () => controller.abort()
  }, [base])

  return (
    <section aria-labelledby="artprice-reference-title"
      className="rounded-2xl border border-zinc-200 bg-white p-5 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-600 dark:text-zinc-300">
        {c('artpriceReference')}
      </p>
      <h2 id="artprice-reference-title" className="mt-2 font-serif text-2xl">
        {c('artpriceTitle')}
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-zinc-700 dark:text-zinc-300">
        {c('artpriceIntro')}
      </p>
      <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-4 dark:border-zinc-700 dark:bg-zinc-800">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-300">{c('artpriceIndicator')}</p>
        <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-white">{c('artpriceCount')}</p>
        <p className="mt-1 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          {c('artpriceHistorical')}
          <a href={ART_PRICE_CONTEMPORARY_2026} target="_blank" rel="noopener noreferrer"
            className="ml-1 underline underline-offset-4">{c('artpriceOfficialSource')}</a>.
        </p>
      </div>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
        {status === 'checking' ? c('artpriceChecking') :
          status === 'pending_license' ? c('artpricePending') :
            c('artpriceUnavailable')}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a href={ART_PRICE_CONTEMPORARY_2026} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm font-semibold text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100">
          {c('artpriceReport2026')}
        </a>
        <a href={ART_PRICE_OFFICIAL_REPORT} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm font-semibold text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100">
          {c('artpriceReport2025')}
        </a>
        <a href={ART_PRICE_OFFICIAL_SITE} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-300 px-4 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:text-zinc-100">
          {c('artpriceVisit')}
        </a>
      </div>
      <p className="mt-4 text-xs leading-6 text-zinc-600 dark:text-zinc-400">
        {c('artpriceDisclaimer')}
      </p>
    </section>
  )
}
