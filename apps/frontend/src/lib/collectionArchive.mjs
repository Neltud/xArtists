import { CarWriter } from '@ipld/car'
import * as cbor from '@ipld/dag-cbor'
import { importBytes } from 'ipfs-unixfs-importer'
import { fixedSize } from 'ipfs-unixfs-importer/chunker'
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import { verifiedHeader } from './creatorEvidencePaper.mjs'

export const MAX_COLLECTION_EDITIONS = 10_000
export const MAX_LOCAL_COLLECTION_EDITIONS = 100
export const MAX_LOCAL_COLLECTION_BYTES = 64 * 1024 * 1024
export const MAX_COLLECTION_IMAGE_BYTES = 16 * 1024 * 1024
const IMAGE_TYPES = new Map([
  ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp'],
])
const encoder = new TextEncoder()
const unixfsOptions = {
  chunker: fixedSize({ chunkSize: 256 * 1024 }),
  cidVersion: 1,
  rawLeaves: true,
  reduceSingleLeafToSelf: false,
  blockWriteConcurrency: 1,
}

const ipfsUri = cid => 'ipfs://' + cid
const fail = code => { throw new Error(code) }
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
const validText = (value, min, max) => typeof value === 'string' &&
  value.trim().length >= min && value.length <= max && !/[\u0000-\u001f\u007f]/u.test(value)

export function addCollectionFile(bytes, put) {
  return importBytes(bytes, { put }, unixfsOptions)
}

export async function collectionBytesSha256(bytes) {
  return hex((await sha256.digest(bytes)).digest)
}

export async function collectionRoot(editionLinks) {
  const bytes = cbor.encode({ version: 1, editions: editionLinks })
  return { cid: CID.createV1(cbor.code, await sha256.digest(bytes)), bytes }
}

export function factoryEditionAttributes(archiveRoot, edition, metadataCid) {
  return 'metadata:' + metadataCid + ';tags:xartists,studio;factory:' + archiveRoot + ':' + edition
}

export function orderCollectionFiles(files) {
  if (!Array.isArray(files) || !files.length || files.length > MAX_COLLECTION_EDITIONS)
    fail('collection_file_count')
  const names = new Set()
  return files.map(file => {
    const name = typeof file?.name === 'string' ? file.name.normalize('NFC') : undefined
    if (!validText(name, 1, 255) || /[/\\]/.test(name)) fail('collection_file_name')
    const key = name.toLowerCase()
    if (names.has(key)) fail('collection_duplicate_file_name')
    names.add(key)
    const mime = IMAGE_TYPES.get(key.split('.').pop())
    if (!mime || (file.type && file.type !== 'application/octet-stream' && file.type !== mime) ||
        !Number.isSafeInteger(file.size) || file.size < 12 || file.size > MAX_COLLECTION_IMAGE_BYTES ||
        typeof file.arrayBuffer !== 'function') fail('collection_image_format')
    return { file, name, key, mime }
  }).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
}

function validateEditions(title, editions, count, planDigest) {
  if (!validText(title, 3, 80) || (planDigest != null && !/^[a-f0-9]{64}$/.test(planDigest)))
    fail('collection_metadata_invalid')
  if (!Array.isArray(editions) || editions.length !== count) fail('collection_file_count')
  for (const [index, item] of editions.entries()) {
    if (item?.edition !== index + 1 || !validText(item.name, 2, 100) ||
        !validText(item.description, 1, 800) || !Array.isArray(item.attributes) ||
        item.attributes.length > 24 || item.attributes.some(trait =>
          !validText(trait?.trait_type, 1, 40) || !validText(trait.value, 1, 64)))
      fail('collection_metadata_invalid')
  }
}

/** Shared browser and operator workflow. The writer owns the storage and backpressure. */
export async function buildCollectionArchive({
  title, files, editions, planDigest = null, rightsDeclared, writeBlock, signal, onProgress,
}) {
  if (rightsDeclared !== true) fail('collection_rights_required')
  const ordered = orderCollectionFiles(files)
  validateEditions(title, editions, ordered.length, planDigest)
  const written = new Set()
  const put = async (cid, bytes) => {
    signal?.throwIfAborted()
    const key = cid.toString()
    if (!written.has(key)) {
      await writeBlock({ cid, bytes })
      written.add(key)
    }
    return cid
  }
  const editionLinks = []
  const manifestEntries = []
  for (const [index, { file, name, mime }] of ordered.entries()) {
    signal?.throwIfAborted()
    const imageBytes = new Uint8Array(await file.arrayBuffer())
    if (imageBytes.byteLength !== file.size || !verifiedHeader(mime, imageBytes))
      fail('collection_image_header')
    const mediaSha256 = await collectionBytesSha256(imageBytes)
    const image = await addCollectionFile(imageBytes, put)
    const item = editions[index]
    const metadataBytes = encoder.encode(JSON.stringify({
      name: item.name,
      description: item.description,
      image: ipfsUri(image.cid),
      attributes: item.attributes.map(({ trait_type, value }) => ({ trait_type, value })),
      properties: {
        category: 'image',
        mime,
        image_sha256: mediaSha256,
        edition: item.edition,
        ...(planDigest ? { plan_digest: planDigest } : {}),
      },
    }))
    const metadata = await addCollectionFile(metadataBytes, put)
    editionLinks.push([image.cid, metadata.cid])
    manifestEntries.push({
      edition: item.edition,
      source_name: name,
      name: item.name,
      image_uri: ipfsUri(image.cid),
      image_sha256: mediaSha256,
      image_bytes: imageBytes.byteLength,
      metadata_uri: ipfsUri(metadata.cid),
      metadata_sha256: await collectionBytesSha256(metadataBytes),
    })
    onProgress?.(index + 1, ordered.length)
  }
  // Each CID is an IPLD link, so pinning the root recursively retains both files.
  const { cid: root, bytes } = await collectionRoot(editionLinks)
  await put(root, bytes)
  return {
    root,
    manifest: {
      schema: 'xartists-collection-archive/v1',
      title,
      plan_digest: planDigest,
      quantity: ordered.length,
      archive_root: root.toString(),
      rights_declared: true,
      ipfs_pinned: false,
      mint_state: 'not_minted',
      editions: manifestEntries,
    },
  }
}

export async function exportLocalCollectionArchive(input) {
  if (!Array.isArray(input.files) || input.files.length > MAX_LOCAL_COLLECTION_EDITIONS ||
      input.files.reduce((size, file) => size + file.size, 0) > MAX_LOCAL_COLLECTION_BYTES)
    fail('collection_local_capacity')
  const blocks = []
  const { root, manifest } = await buildCollectionArchive({
    ...input,
    writeBlock: block => { blocks.push(block) },
  })
  const chunks = []
  for await (const chunk of CarWriter.encode([root], blocks)) {
    input.signal?.throwIfAborted()
    chunks.push(chunk)
  }
  return { archive: new Blob(chunks, { type: 'application/vnd.ipld.car' }), manifest }
}
