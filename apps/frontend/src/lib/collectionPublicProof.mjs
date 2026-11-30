import { CID } from 'multiformats/cid'
import { code as cborCode } from '@ipld/dag-cbor'
import {
  addCollectionFile, collectionBytesSha256, MAX_COLLECTION_EDITIONS, MAX_COLLECTION_IMAGE_BYTES,
} from './collectionArchive.mjs'

const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const check = (condition, message) => { if (!condition) throw new Error(message) }
const canonicalCid = value => {
  const parsed = CID.parse(value)
  check(parsed.version === 1 && parsed.multihash.code === 0x12 &&
    parsed.multihash.digest.length === 32 && parsed.toString() === value, 'Unsupported or noncanonical CID')
  return parsed
}

export function collectionFileCid(uri) {
  check(typeof uri === 'string' && uri.startsWith('ipfs://'), 'Invalid IPFS URI')
  return canonicalCid(uri.slice(7))
}

export function validateCollectionManifest(manifest) {
  check(manifest?.schema === 'xartists-collection-archive/v1' && manifest.rights_declared === true &&
    Number.isInteger(manifest.quantity) && manifest.quantity >= 1 && manifest.quantity <= MAX_COLLECTION_EDITIONS &&
    Array.isArray(manifest.editions) && manifest.editions.length === manifest.quantity, 'Invalid collection manifest')
  const root = canonicalCid(manifest.archive_root)
  check(root.code === cborCode, 'Invalid root codec')
  for (const [index, row] of manifest.editions.entries()) {
    check(row?.edition === index + 1 && typeof row.name === 'string' &&
      digest(row.image_sha256) && digest(row.metadata_sha256) &&
      Number.isInteger(row.image_bytes) && row.image_bytes >= 12 &&
      row.image_bytes <= MAX_COLLECTION_IMAGE_BYTES, 'Invalid edition ' + (index + 1))
    collectionFileCid(row.image_uri)
    collectionFileCid(row.metadata_uri)
  }
  return root
}

async function matchesFileCid(bytes, expected) {
  const reconstructed = await addCollectionFile(bytes, async cid => cid)
  return reconstructed.cid.equals(expected)
}

export async function verifyCollectionMetadata(row, bytes) {
  check(await collectionBytesSha256(bytes) === row.metadata_sha256, 'Metadata SHA-256 mismatch')
  check(await matchesFileCid(bytes, collectionFileCid(row.metadata_uri)), 'Metadata CID mismatch')
  const item = JSON.parse(new TextDecoder().decode(bytes))
  check(item.name === row.name && item.image === row.image_uri &&
    item.properties?.edition === row.edition &&
    item.properties?.image_sha256 === row.image_sha256, 'Metadata linkage mismatch')
  return item
}

export async function verifyCollectionImage(row, bytes) {
  check(bytes.length === row.image_bytes &&
    await collectionBytesSha256(bytes) === row.image_sha256, 'Image SHA-256 or length mismatch')
  check(await matchesFileCid(bytes, collectionFileCid(row.image_uri)), 'Image CID mismatch')
}
