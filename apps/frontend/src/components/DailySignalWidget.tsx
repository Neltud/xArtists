import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

type DocumentaryObservation = {
  source_id: string
  published_at: string
  collected_at: string
  reuse_license: string
  reuse_policy_url?: string
  independence_group: string
  observation: string
  dataset?: string
  url: string
  data_url?: string
}

type DailySignal = {
  date?: string
  headline?: string
  summary?: string
  documentary_observations?: DocumentaryObservation[]
}

const LOCAL = `${import.meta.env.BASE_URL || '/'}data/signals/daily_signal.json`

function httpsLink(value?: string) {
  try {
    const url = new URL(value ?? '')
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
  } catch {
    return undefined
  }
}

export default function DailySignalWidget() {
  const { lang } = useI18n()
  const fr = lang === 'fr'
  const [sig, setSig] = useState<DailySignal | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const abort = new AbortController()
    fetch(LOCAL, { cache: 'no-store', signal: abort.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Public edition unavailable')
        const edition = await response.json() as DailySignal
        if (!abort.signal.aborted) setSig(edition)
      })
      .catch(() => { if (!abort.signal.aborted) setUnavailable(true) })
    return () => abort.abort()
  }, [])

  const sources = sig?.documentary_observations ?? []
  return (
    <section className="xa-edition-reader rounded-2xl border border-white/10 bg-black/50 p-4 text-left" aria-labelledby="xorus-edition-title">
      <h2 id="xorus-edition-title" className="text-lg font-semibold">{fr ? 'Édition publique xOrus' : 'Public xOrus edition'}</h2>
      {!sig ? <p role="status">{unavailable ? (fr ? 'Édition indisponible.' : 'Edition unavailable.') : (fr ? 'Chargement…' : 'Loading…')}</p> : <>
        {sig.date && <time className="text-sm text-zinc-400" dateTime={sig.date}>{sig.date}</time>}
        {sources.length ? <ul className="mt-3 space-y-3">
          {sources.map((source, index) => {
            const bulletin = httpsLink(source.url)
            const raw = httpsLink(source.data_url)
            const license = httpsLink(source.reuse_policy_url)
            return <li className="xa-edition-observation rounded-xl border border-white/10 p-3" key={`${source.source_id}-${source.dataset ?? index}`}>
              <p>{source.observation}</p>
              <details className="xa-edition-provenance"><summary>{fr?'Sources et conditions de réutilisation':'Sources and reuse terms'}</summary><p className="mt-2 break-words text-sm text-zinc-300">
                {source.independence_group} · {source.source_id}{source.dataset && ` · ${source.dataset}`}
                {' · '}{fr ? 'Publié le' : 'Published'} <time dateTime={source.published_at}>{source.published_at}</time>
                {' · '}{fr ? 'Collecté le' : 'Collected'} <time dateTime={source.collected_at}>{source.collected_at}</time>
              </p>
              <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
                {bulletin && <a className="inline-flex min-h-[44px] items-center underline" href={bulletin} target="_blank" rel="noopener noreferrer">{fr ? 'Bulletin officiel' : 'Official release'}</a>}
                {raw && <a className="inline-flex min-h-[44px] items-center underline" href={raw} target="_blank" rel="noopener noreferrer">{fr ? 'Données brutes (JSON)' : 'Raw data (JSON)'}</a>}
              </div>
              <p className="text-sm text-zinc-300">{license ? <a className="underline" href={license} target="_blank" rel="noopener noreferrer">{source.reuse_license}</a> : source.reuse_license}</p></details>
            </li>
          })}
        </ul> : <p>{fr ? 'Aucune observation documentaire dans cette édition.' : 'No documentary observations in this edition.'}</p>}
      </>}
    </section>
  )
}
