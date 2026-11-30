import { createHash } from 'node:crypto'
import { CID } from 'multiformats/cid'
import * as cbor from '@ipld/dag-cbor'
import {
  collectionFileCid as uri, validateCollectionManifest as validateManifest,
  verifyCollectionImage, verifyCollectionMetadata,
} from '../../src/lib/collectionPublicProof.mjs'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const check = (condition, message) => { if (!condition) throw new Error(message) }
export { validateManifest }

async function boundedGet(request, url, max) {
  const response = await request(url, { method: 'GET', redirect: 'error',
    cache: 'no-store', signal: AbortSignal.timeout(30000) })
  if (!response.ok || response.status !== 200 || !response.body) {
    await response.body?.cancel()
    throw new Error('Gateway HTTP ' + response.status)
  }
  const reader = response.body.getReader()
  const chunks = []; let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      check(size <= max, 'Gateway response exceeds bound')
      chunks.push(value)
    }
    return Buffer.concat(chunks, size)
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock() }
}

/** Read-only point-in-time proof. Never changes the manifest, pins or mints. */
export async function verifyPublicCollection(manifest, gateway, { request = fetch, concurrency = 4 } = {}) {
  const root = validateManifest(manifest)
  const origin = new URL(gateway)
  check(origin.protocol === 'https:' && !origin.username && !origin.password &&
    origin.pathname === '/' && !origin.search && !origin.hash, 'Use an HTTPS gateway origin only')
  check(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 8, 'Invalid concurrency')
  const address = value => origin.origin + '/ipfs/' + value
  const rootBytes = await boundedGet(request, address(root) + '?format=raw', 2 * 1024 * 1024)
  check(sha(rootBytes) === Buffer.from(root.multihash.digest).toString('hex'), 'Root CID digest mismatch')
  const dag = cbor.decode(rootBytes)
  check(dag.version === 1 && Array.isArray(dag.editions) &&
    dag.editions.length === manifest.quantity, 'Root edition count mismatch')
  for (const [i, row] of manifest.editions.entries()) {
    const pair = dag.editions[i]
    check(Array.isArray(pair) && pair.length === 2 &&
      CID.asCID(pair[0])?.equals(uri(row.image_uri)) &&
      CID.asCID(pair[1])?.equals(uri(row.metadata_uri)), 'Root link mismatch at edition ' + row.edition)
  }
  let next = 0, verified = 0
  const failures = []
  async function worker() {
    for (;;) {
      const i = next++
      if (i >= manifest.quantity) return
      const row = manifest.editions[i]
      try {
        const metadata = await boundedGet(request, address(uri(row.metadata_uri)), 128 * 1024)
        await verifyCollectionMetadata(row, metadata)
        const image = await boundedGet(request, address(uri(row.image_uri)), row.image_bytes)
        await verifyCollectionImage(row, image)
        verified++
      } catch (error) {
        failures.push({ edition: row.edition, error: String(error.message).slice(0, 200) })
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, manifest.quantity) }, worker))
  return { schema: 'xartists-public-ipfs-proof/v1', checked_at: new Date().toISOString(),
    gateway: origin.origin, archive_root: root.toString(), quantity: manifest.quantity,
    verified, failures: failures.sort((a,b) => a.edition-b.edition),
    public_read_verified: verified === manifest.quantity,
    persistence_verified: false, mint_verified: false }
}
