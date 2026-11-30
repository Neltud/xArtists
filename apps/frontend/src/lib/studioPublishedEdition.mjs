import { collectionRoot, factoryEditionAttributes } from './collectionArchive.mjs'
import {
  collectionFileCid, validateCollectionManifest, verifyCollectionImage, verifyCollectionMetadata,
} from './collectionPublicProof.mjs'
import { verifiedHeader } from './creatorEvidencePaper.mjs'

export const STUDIO_IPFS_READ_GATEWAY = 'https://ipfs.filebase.io/ipfs/'
export const STUDIO_IPFS_FALLBACK_GATEWAY = 'https://ipfs.io/ipfs/'
export const MAX_COLLECTION_MANIFEST_BYTES = 20 * 1024 * 1024
const MAX_METADATA_BYTES = 128 * 1024
const sha256Hex = /^[a-f0-9]{64}$/
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const fail = code => { throw new Error(code) }

function fileCid(uri) {
  const cid = collectionFileCid(uri)
  if (cid.code !== 0x70) fail('studio_manifest_invalid')
  return cid
}

export async function parseStudioCollectionManifest(text) {
  if (typeof text !== 'string' || text.length > MAX_COLLECTION_MANIFEST_BYTES) fail('studio_manifest_invalid')
  try {
    const manifest = JSON.parse(text)
    const expectedRoot = validateCollectionManifest(manifest)
    if (manifest.plan_digest !== null &&
        (typeof manifest.plan_digest !== 'string' || !sha256Hex.test(manifest.plan_digest))) fail('studio_manifest_invalid')
    const links = manifest.editions.map(entry => {
      if (entry.name.trim().length < 2 || entry.name.length > 100 ||
          /[\u0000-\u001f\u007f]/u.test(entry.name)) fail('studio_manifest_invalid')
      return [fileCid(entry.image_uri), fileCid(entry.metadata_uri)]
    })
    const root = await collectionRoot(links)
    if (!root.cid.equals(expectedRoot)) fail('studio_manifest_invalid')
    return manifest
  } catch {
    fail('studio_manifest_invalid')
  }
}

async function readPublishedFile(gateway, cid, maxBytes, request, signal) {
  let response
  try {
    response = await request(gateway + cid, {
      method: 'GET', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      cache: 'no-store', signal,
    })
  } catch {
    fail('studio_ipfs_unavailable')
  }
  if (!response.ok || response.status !== 200 || !response.body) {
    await response.body?.cancel()
    fail('studio_ipfs_unavailable')
  }
  const reader = response.body.getReader()
  const bytes = new Uint8Array(maxBytes)
  let offset = 0
  try {
    while (true) {
      let chunk
      try {
        chunk = await reader.read()
      } catch {
        fail('studio_ipfs_unavailable')
      }
      if (chunk.done) return bytes.subarray(0, offset)
      if (offset + chunk.value.byteLength > maxBytes) fail('studio_ipfs_mismatch')
      bytes.set(chunk.value, offset)
      offset += chunk.value.byteLength
    }
  } finally {
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export async function verifyPublishedStudioEdition(manifest, edition, { request = fetch, signal } = {}) {
  const entry = Number.isSafeInteger(edition) ? manifest.editions[edition - 1] : null
  if (!entry) fail('studio_manifest_invalid')
  if (entry.name.trim().length > 50) fail('studio_manifest_title_length')
  const mediaCid = fileCid(entry.image_uri)
  const metadataCid = fileCid(entry.metadata_uri)
  if (signal?.aborted) fail('studio_ipfs_unavailable')
  // Only retry public GETs on availability failures; never mask corrupt bytes.
  // Both origins are fixed and already covered by the application CSP.
  async function readPair(gateway, timeoutMs) {
    if (signal?.aborted) fail('studio_ipfs_unavailable')
    const controller = new AbortController()
    const cancel = () => controller.abort()
    signal?.addEventListener('abort', cancel, { once: true })
    const timeout = globalThis.setTimeout(cancel, timeoutMs)
    try {
      const pair = await Promise.all([
        readPublishedFile(gateway, mediaCid, entry.image_bytes, request, controller.signal),
        readPublishedFile(gateway, metadataCid, MAX_METADATA_BYTES, request, controller.signal),
      ])
      if (controller.signal.aborted) fail('studio_ipfs_unavailable')
      return pair
    } finally {
      cancel()
      globalThis.clearTimeout(timeout)
      signal?.removeEventListener('abort', cancel)
    }
  }
  let pair
  try {
    pair = await readPair(STUDIO_IPFS_READ_GATEWAY, 10000)
  } catch (error) {
    if (signal?.aborted || error?.message !== 'studio_ipfs_unavailable') throw error
    pair = await readPair(STUDIO_IPFS_FALLBACK_GATEWAY, 10000)
  }
  const [mediaBytes, metadataBytes] = pair
  {
    let metadata
    try {
      [metadata] = await Promise.all([
        verifyCollectionMetadata(entry, metadataBytes),
        verifyCollectionImage(entry, mediaBytes),
      ])
    } catch {
      fail('studio_ipfs_mismatch')
    }
    const properties = metadata?.properties
    if ((properties.plan_digest ?? null) !== manifest.plan_digest ||
        !imageTypes.has(properties.mime) || !verifiedHeader(properties.mime, mediaBytes))
      fail('studio_ipfs_mismatch')
    if (signal?.aborted) fail('studio_ipfs_unavailable')
    return {
      title: entry.name.trim(),
      mediaUri: entry.image_uri,
      metadataUri: entry.metadata_uri,
      attributes: factoryEditionAttributes(manifest.archive_root, edition, metadataCid),
    }
  }
}
