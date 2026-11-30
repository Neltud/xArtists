import { useEffect, useRef, useState } from 'react'
import { useCopy } from '../../experience/state'
import { renderChild as xaRender } from '../../i18n/phraseRuntime'
import type { ArchiveManifest } from '../../lib/collectionArchive.mjs'
import type { PublishedStudioEdition } from '../../lib/studioPublishedEdition.mjs'

const errorLabels: Record<string, string> = {
  studio_manifest_invalid: 'studioManifestInvalid',
  studio_manifest_title_length: 'studioManifestTitleLength',
  studio_ipfs_unavailable: 'studioManifestUnavailable',
  studio_ipfs_mismatch: 'studioManifestMismatch',
}

export default function StudioPublishedEditionImport({ onVerified, onDiscard }: {
  onVerified: (edition: PublishedStudioEdition) => void
  onDiscard: () => void
}) {
  const c = useCopy()
  const [manifest, setManifest] = useState<ArchiveManifest | null>(null)
  const [edition, setEdition] = useState('1')
  const [rights, setRights] = useState(false)
  const [pending, setPending] = useState<'reading' | 'checking' | null>(null)
  const [error, setError] = useState('')
  const revision = useRef(0)
  const request = useRef<AbortController | null>(null)
  const serial = Number(edition)
  const selected = Number.isSafeInteger(serial) ? manifest?.editions[serial - 1] : undefined

  useEffect(() => () => {
    revision.current += 1
    request.current?.abort()
  }, [])

  const invalidate = () => {
    revision.current += 1
    request.current?.abort()
    request.current = null
    setPending(null)
    setError('')
    onDiscard()
  }

  const pick = async (file: File | undefined) => {
    invalidate()
    setRights(false)
    setEdition('1')
    setManifest(null)
    if (!file) return
    const ticket = revision.current
    setPending('reading')
    try {
      const { MAX_COLLECTION_MANIFEST_BYTES, parseStudioCollectionManifest } =
        await import('../../lib/studioPublishedEdition.mjs')
      if (file.size < 1 || file.size > MAX_COLLECTION_MANIFEST_BYTES) throw new Error('invalid manifest size')
      const parsed = await parseStudioCollectionManifest(await file.text())
      if (revision.current === ticket) setManifest(parsed)
    } catch {
      if (revision.current === ticket) setError('studioManifestInvalid')
    } finally {
      if (revision.current === ticket) setPending(null)
    }
  }

  const prepare = async () => {
    if (!manifest || !selected || !rights || request.current) return
    const ticket = revision.current
    const controller = new AbortController()
    request.current = controller
    setError('')
    setPending('checking')
    try {
      const { verifyPublishedStudioEdition } = await import('../../lib/studioPublishedEdition.mjs')
      const verified = await verifyPublishedStudioEdition(manifest, serial, { signal: controller.signal })
      if (revision.current === ticket) onVerified(verified)
    } catch (cause) {
      if (revision.current === ticket)
        setError(errorLabels[cause instanceof Error ? cause.message : ''] || 'studioManifestUnavailable')
    } finally {
      if (revision.current === ticket) {
        request.current = null
        setPending(null)
      }
    }
  }

  return <div className="xa-studio-stage" data-testid="studio-manifest-import">
    <p className="xa-studio-note">{c('studioManifestPrompt')}</p>
    <label className="xa-studio-field">
      {c('studioManifestFile')}
      <input type="file" accept=".json,application/json" className="w-full min-w-0"
        onChange={event => { void pick(event.target.files?.[0]) }} />
    </label>
    {manifest && <>
      <label className="xa-studio-field">
        {c('studioManifestEdition')} · 1–{manifest.quantity}
        <input type="number" min={1} max={manifest.quantity} step={1} value={edition} className="w-full px-3 py-2"
          onChange={event => { invalidate(); setRights(false); setEdition(event.target.value) }} />
      </label>
      {selected && <p className="xa-studio-note break-words">{selected.name}</p>}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={rights}
          onChange={event => {
            if (!event.target.checked) invalidate()
            setRights(event.target.checked)
          }} />
        {xaRender('Je détiens les droits de publier cette œuvre.')}
      </label>
      <button type="button" className="btn-secondary w-full" disabled={!selected || !rights || pending !== null}
        onClick={() => { void prepare() }}>
        {c('studioManifestVerify')}
      </button>
    </>}
    {pending && <p role="status" className="xa-studio-note">
      {c(pending === 'reading' ? 'studioManifestReading' : 'studioManifestChecking')}
    </p>}
    {error && <p role="alert" className="xa-studio-note">{c(error)}</p>}
  </div>
}
