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
import { renderFactoryTemplateFiles } from '../lib/factoryTemplateRender'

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
  const [importedFiles, setImportedFiles] = useState<File[]>([])
  const [generated, setGenerated] = useState<{art: ArtCollectionDraft; files: File[]}|null>(null)
  const [rendered, setRendered] = useState<number|null>(null)
  const [renderError, setRenderError] = useState(false)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const generation = useRef<AbortController|null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const generatedFiles = generated && generated.art === art && rightsDeclared ? generated.files : null
  const files = generatedFiles ?? importedFiles
  const canRender = art?.mode === 'template' && art.creatorType === 'human_artist' && rightsDeclared && art.editions.every(row => row.xartists.rights_confirmed_by_creator)
  useEffect(() => {
    setGenerated(null)
    setRenderError(false)
    setPreviewIndex(0)
    return () => generation.current?.abort()
  }, [art, rightsDeclared])
  useEffect(() => {
    setPreviewUrl('')
    const file = generatedFiles?.[previewIndex]
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [generatedFiles, previewIndex])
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

  const render = async () => {
    if (!art || !canRender || generation.current || operation.current) return
    const controller = new AbortController()
    generation.current = controller
    setGenerated(null)
    setResult(null)
    setImportedFiles([])
    if (fileInput.current) fileInput.current.value = ''
    setRenderError(false)
    setRendered(0)
    try {
      const output = await renderFactoryTemplateFiles(art, {
        signal: controller.signal,
        onProgress: done => { if (!controller.signal.aborted) setRendered(done) },
      })
      if (!controller.signal.aborted) {
        setPreviewIndex(0)
        setGenerated({art, files:output})
      }
    } catch {
      if (!controller.signal.aborted) setRenderError(true)
    } finally {
      generation.current = null
      setRendered(null)
    }
  }

  const prepare = async () => {
    if (!art || !canPrepare || operation.current || generation.current) return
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
      <input ref={fileInput} type="file" multiple accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="block w-full min-w-0 min-h-[44px] rounded-xl border border-[color:var(--xa-border)] p-3"
        aria-describedby="collection-archive-limits"
        disabled={rendered !== null || completed !== null}
        onChange={event => { setGenerated(null); setRenderError(false); setImportedFiles(Array.from(event.target.files ?? [])) }} />
    </label>
    <p id="collection-archive-limits" className="text-sm text-[color:var(--xa-text-secondary)]">
      {c('factoryArchiveLimits')}
    </p>
    {art?.mode === 'template' && art.creatorType === 'human_artist' && <div className="space-y-3 rounded-xl border border-[color:var(--xa-border)] p-3" data-testid="factory-template-renderer">
      <h3 className="font-semibold text-sm">{c('factoryRenderHeading')}</h3>
      <p className="text-sm">{c('factoryRenderNote')}</p>
      <button type="button" className="btn-secondary min-h-[44px] text-sm" disabled={!canRender || rendered !== null || completed !== null}
        onClick={() => { void render() }}>{c('factoryRenderAction')}</button>
      {rendered !== null && <div className="space-y-2">
        <p role="status" className="text-sm">{c('factoryRenderProgress')} {rendered} / {art.quantity}</p>
        <button type="button" className="btn-secondary min-h-[44px] text-sm" onClick={() => generation.current?.abort()}>{c('factoryRenderCancel')}</button>
      </div>}
      {renderError && <p role="alert" className="text-sm">{c('factoryRenderError')}</p>}
      {generatedFiles && <div className="space-y-2">
        <p role="status" className="text-sm">{generatedFiles.length} · {c('factoryRenderReady')}</p>
        {previewUrl && <img src={previewUrl} alt={c('factoryRenderPreview')+' '+(previewIndex+1)} className="block aspect-square w-full max-w-[320px] rounded-xl object-contain" />}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-secondary min-h-[44px] text-sm" disabled={previewIndex===0} onClick={() => setPreviewIndex(i=>i-1)}>{c('factoryRenderPrevious')}</button>
          <span className="text-sm">{previewIndex+1} / {generatedFiles.length}</span>
          <button type="button" className="btn-secondary min-h-[44px] text-sm" disabled={previewIndex===generatedFiles.length-1} onClick={() => setPreviewIndex(i=>i+1)}>{c('factoryRenderNext')}</button>
          <button type="button" className="btn-secondary min-h-[44px] text-sm" onClick={() => downloadBlob(generatedFiles[previewIndex],generatedFiles[previewIndex].name)}>{c('factoryRenderDownload')}</button>
        </div>
      </div>}
    </div>}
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
      onClick={() => { void prepare() }} disabled={!canPrepare || completed !== null || rendered !== null}>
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
