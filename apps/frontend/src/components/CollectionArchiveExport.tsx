import { useEffect, useMemo, useRef, useState } from 'react'
import { useCopy } from '../experience/state'
import type { ArtCollectionDraft } from '../lib/artCollectionPaper.mjs'
import {
  exportLocalCollectionArchive,
  MAX_LOCAL_COLLECTION_BYTES,
  MAX_LOCAL_COLLECTION_EDITIONS,
  orderCollectionFiles,
  type ArchiveManifest,
} from '../lib/collectionArchive.mjs'
import { downloadBlob } from '../lib/downloadBlob'

type Result = { art: ArtCollectionDraft; files: File[]; archive: Blob; manifest: ArchiveManifest }

const errorCopy: Record<string, string> = {
  collection_duplicate_file_name: 'factoryArchiveDuplicate',
  collection_image_header: 'factoryArchiveFormatError',
  collection_image_format: 'factoryArchiveFormatError',
  collection_local_capacity: 'factoryArchiveCapacity',
}
const copyForError = (error: unknown) =>
  errorCopy[error instanceof Error ? error.message : ''] || 'factoryArchiveError'

export default function CollectionArchiveExport({ art, rightsDeclared }: {
  art: ArtCollectionDraft | null
  rightsDeclared: boolean
}) {
  const c = useCopy()
  const [files, setFiles] = useState<File[]>([])
  const [completed, setCompleted] = useState<number | null>(null)
  const [failure, setFailure] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const operation = useRef<AbortController | null>(null)
  const selection = useMemo(() => {
    if (files.length === 0) return { images: [], error: '' }
    if (files.length > MAX_LOCAL_COLLECTION_EDITIONS ||
        files.reduce((sum, file) => sum + file.size, 0) > MAX_LOCAL_COLLECTION_BYTES)
      return { images: [], error: 'factoryArchiveCapacity' }
    try {
      return { images: orderCollectionFiles(files), error: '' }
    } catch (error) {
      return { images: [], error: copyForError(error) }
    }
  }, [files])
  const canPrepare = art && rightsDeclared && art.editions.length === selection.images.length &&
    art.editions.every(edition => edition.xartists.rights_confirmed_by_creator)
  const ready = result && result.art === art && result.files === files && rightsDeclared ? result : null

  useEffect(() => {
    setResult(null)
    setFailure('')
    return () => operation.current?.abort()
  }, [art, rightsDeclared, files])

  const prepare = async () => {
    if (!art || !canPrepare || operation.current) return
    const controller = new AbortController()
    operation.current = controller
    setCompleted(0)
    setResult(null)
    setFailure('')
    try {
      const output = await exportLocalCollectionArchive({
        title: art.title,
        editions: art.editions,
        planDigest: art.planDigest,
        files,
        rightsDeclared,
        signal: controller.signal,
        onProgress: done => { if (!controller.signal.aborted) setCompleted(done) },
      })
      if (!controller.signal.aborted) setResult({ art, files, ...output })
    } catch (error) {
      if (!controller.signal.aborted) setFailure(copyForError(error))
    } finally {
      operation.current = null
      setCompleted(null)
    }
  }

  return <section className="card space-y-4" aria-labelledby="collection-archive-heading" data-testid="collection-archive">
    <h2 id="collection-archive-heading" className="text-xl font-semibold">{c('factoryArchiveHeading')}</h2>
    <label className="block space-y-2 text-sm">
      <span>{c('factoryArchiveFiles')}</span>
      <input type="file" multiple accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="block w-full min-w-0 min-h-[44px] rounded-xl border border-[color:var(--xa-border)] p-3"
        aria-describedby="collection-archive-limits"
        onChange={event => setFiles(Array.from(event.target.files ?? []))} />
    </label>
    <p id="collection-archive-limits" className="text-sm text-[color:var(--xa-text-secondary)]">
      {c('factoryArchiveLimits')}
    </p>
    {(selection.error || failure) && <p role="alert" className="text-sm">{c(selection.error || failure)}</p>}
    {selection.images.length > 0 && <details className="xa-factory-advanced rounded-xl border border-[color:var(--xa-border)] p-3">
      <summary className="cursor-pointer min-h-[44px] py-3 text-sm">
        {c('factoryArchiveOrder')} · {selection.images.length} / {art?.quantity ?? '—'}
      </summary>
      <ol className="max-h-52 space-y-1 overflow-y-auto text-sm">
        {selection.images.map(({ name, key }, index) => <li className="break-words" key={key}>{index + 1}. {name}</li>)}
      </ol>
    </details>}
    <button type="button" className="btn-primary min-h-[44px] text-sm"
      onClick={() => { void prepare() }} disabled={!canPrepare || completed !== null}>
      {c('factoryArchiveBuild')}
    </button>
    {completed !== null && <p role="status" className="text-sm">
      {c('factoryArchiveBuilding')} {completed} / {art?.quantity}
    </p>}
    {ready && <div className="space-y-3">
      <p role="status" className="text-sm">{c('factoryArchiveLocal')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary min-h-[44px] text-sm"
          onClick={() => downloadBlob(ready.archive, 'xartists-collection.car')}>{c('factoryArchiveDownload')}</button>
        <button type="button" className="btn-secondary min-h-[44px] text-sm" onClick={() => {
          const manifest = new Blob([JSON.stringify(ready.manifest, null, 2)], { type: 'application/json' })
          downloadBlob(manifest, 'xartists-collection-manifest.json')
        }}>{c('factoryArchiveManifest')}</button>
      </div>
    </div>}
  </section>
}
