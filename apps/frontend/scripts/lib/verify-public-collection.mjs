import { createHash } from 'node:crypto'
import { CID } from 'multiformats/cid'
import * as cbor from '@ipld/dag-cbor'
import { importBytes } from 'ipfs-unixfs-importer'
import { fixedSize } from 'ipfs-unixfs-importer/chunker'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const cid = value => {
  const parsed = CID.parse(value)
  if (parsed.version !== 1 || parsed.multihash.code !== 0x12 ||
      parsed.multihash.digest.length !== 32 || parsed.toString() !== value)
    throw new Error('Unsupported or noncanonical CID')
  return parsed
}
const uri = value => {
  if (typeof value !== 'string' || !value.startsWith('ipfs://')) throw new Error('Invalid IPFS URI')
  return cid(value.slice(7))
}
const check = (condition, message) => { if (!condition) throw new Error(message) }
// Reconstruct the exact UnixFS CID using Factory's deterministic chunking.
async function matchesFileCid(bytes, expected) {
  const result = await importBytes(bytes, { put: async key => key }, {
    chunker: fixedSize({ chunkSize: 256 * 1024 }), cidVersion: 1,
    rawLeaves: true, reduceSingleLeafToSelf: false, blockWriteConcurrency: 1,
  })
  return result.cid.equals(expected)
}

export function validateManifest(m) {
  check(m?.schema === 'xartists-collection-archive/v1' && m.rights_declared === true &&
    Number.isInteger(m.quantity) && m.quantity >= 1 && m.quantity <= 10000 &&
    Array.isArray(m.editions) && m.editions.length === m.quantity, 'Invalid collection manifest')
  const root = cid(m.archive_root)
  check(root.code === cbor.code, 'Invalid root codec')
  for (const [i, row] of m.editions.entries()) {
    check(row?.edition === i + 1 && typeof row.name === 'string' &&
      digest(row.image_sha256) && digest(row.metadata_sha256) &&
      Number.isInteger(row.image_bytes) && row.image_bytes >= 12 &&
      row.image_bytes <= 16 * 1024 * 1024, 'Invalid edition ' + (i + 1))
    uri(row.image_uri); uri(row.metadata_uri)
  }
  return root
}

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
        check(sha(metadata) === row.metadata_sha256, 'Metadata SHA-256 mismatch')
        check(await matchesFileCid(metadata, uri(row.metadata_uri)), 'Metadata CID mismatch')
        const item = JSON.parse(metadata.toString('utf8'))
        check(item.name === row.name && item.image === row.image_uri &&
          item.properties?.edition === row.edition &&
          item.properties?.image_sha256 === row.image_sha256, 'Metadata linkage mismatch')
        const image = await boundedGet(request, address(uri(row.image_uri)), row.image_bytes)
        check(image.length === row.image_bytes && sha(image) === row.image_sha256, 'Image SHA-256 or length mismatch')
        check(await matchesFileCid(image, uri(row.image_uri)), 'Image CID mismatch')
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
