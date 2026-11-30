/** NFT Factory: deterministic unsigned drafts and local, sequential reconciliation.
 * No signing, sending, public IPFS verification or NFT ownership assertion here.
 */
import { CID } from 'multiformats/cid'
import { buildEsdtNftCreateTx, walletAddressToHex, isValidCollectionId, verifyArtistTransaction } from './studioOnChainMint'
import type { ArchiveManifest } from './collectionArchive.mjs'
import { factoryEditionAttributes } from './collectionArchive.mjs'

type Draft = ReturnType<typeof buildEsdtNftCreateTx>
export type FactoryMintDraft = {
  edition: number; imageUri: string; metadataUri: string; transaction: Draft
}
export type FactoryMintPlan = {
  schema: 'xartists-factory-mint-plan/v1'; wallet: string; collection: string;
  root: string; royaltiesPct: number; drafts: FactoryMintDraft[];
  publicationVerified: false; signingEnabled: false
}
type Attempt = { at: number; hash: string | null; status: 'pending' | 'transaction_confirmed' | 'transaction_failed' }
export type FactoryMintJournal = {
  schema: 'xartists-factory-mint-journal/v1'; wallet: string; collection: string; root: string;
  royaltiesPct: number; entries: { edition: number; data: string; attempts: Attempt[] }[]
}
const HASH = /^[a-f0-9]{64}$/
function requireThat(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message)
}
function canonicalCid(value: string) {
  const cid = CID.parse(value)
  requireThat(cid.version === 1 && cid.multihash.code === 0x12 &&
    cid.multihash.digest.length === 32 && cid.toString() === value, 'CID non canonique')
  return cid
}
function mediaCid(uri: string) {
  requireThat(typeof uri === 'string' && uri.startsWith('ipfs://'), 'URI IPFS requise')
  const cid = canonicalCid(uri.slice(7))
  requireThat(cid.code === 0x70 || cid.code === 0x55, 'CID média incompatible')
  return cid.toString()
}

export function prepareFactoryMintPlan(manifest: ArchiveManifest, wallet: string, collection: string, royaltiesPct: number): FactoryMintPlan {
  requireThat(manifest?.schema === 'xartists-collection-archive/v1' && manifest.rights_declared === true &&
    Number.isInteger(manifest.quantity) && manifest.quantity >= 1 && manifest.quantity <= 10000 &&
    Array.isArray(manifest.editions) && manifest.editions.length === manifest.quantity, 'Manifeste invalide')
  requireThat(wallet === wallet.toLowerCase(), 'Adresse wallet non canonique')
  walletAddressToHex(wallet)
  requireThat(isValidCollectionId(collection) && collection === collection.split('-')[0].toUpperCase()+'-'+collection.split('-')[1].toLowerCase(), 'Collection invalide')
  const root = canonicalCid(manifest.archive_root)
  requireThat(root.code === 0x71, 'Racine DAG-CBOR requise')
  requireThat(Number.isFinite(royaltiesPct) && royaltiesPct >= 0 && royaltiesPct <= 10 &&
    Math.abs(royaltiesPct * 100 - Math.round(royaltiesPct * 100)) < 1e-8, 'Royalties : 0–10 %, deux décimales')
  const drafts = manifest.editions.map((row, i) => {
    requireThat(row.edition === i + 1 && typeof row.name === 'string' && row.name === row.name.trim() &&
      row.name.length >= 1 && row.name.length <= 50 &&
      !/[\u0000-\u001f\u007f]/u.test(row.name), 'Nom ou numéro invalide, édition '+(i+1))
    requireThat(HASH.test(row.image_sha256) && HASH.test(row.metadata_sha256), 'Empreinte invalide')
    mediaCid(row.image_uri)
    const metadata = mediaCid(row.metadata_uri)
    // Keep the existing Studio metadata convention. Root and edition bind the
    // transaction to the exact Factory plan even when images are reused.
    const attributes = factoryEditionAttributes(root.toString(), row.edition, metadata)
    const transaction = {...buildEsdtNftCreateTx({tokenIdentifier:collection, name:row.name, royaltiesPct,
      attributes, uris:[row.image_uri, row.metadata_uri]}), receiver:wallet}
    return {edition:row.edition, imageUri:row.image_uri, metadataUri:row.metadata_uri, transaction}
  })
  return {schema:'xartists-factory-mint-plan/v1',wallet,collection,root:root.toString(),royaltiesPct,
    drafts,publicationVerified:false,signingEnabled:false}
}

export function newFactoryMintJournal(plan: FactoryMintPlan): FactoryMintJournal {
  return {schema:'xartists-factory-mint-journal/v1',wallet:plan.wallet,collection:plan.collection,
    root:plan.root,royaltiesPct:plan.royaltiesPct,
    entries:plan.drafts.map(draft=>({edition:draft.edition,data:draft.transaction.data,attempts:[]}))}
}

/** Imported journals are only local records. Validate against a freshly rebuilt plan.
 * This is not an authenticity proof or authorization to sign.
 */
export function validateFactoryJournal(plan: FactoryMintPlan, journal: FactoryMintJournal) {
  requireThat(journal?.schema === 'xartists-factory-mint-journal/v1' && journal.wallet === plan.wallet &&
    journal.collection === plan.collection && journal.root === plan.root && journal.royaltiesPct === plan.royaltiesPct &&
    Array.isArray(journal.entries) && journal.entries.length === plan.drafts.length, 'Journal différent du plan')
  const hashes = new Set<string>()
  let unresolved = 0, priorIncomplete = false
  for (const [i, entry] of journal.entries.entries()) {
    requireThat(entry.edition === plan.drafts[i].edition && entry.data === plan.drafts[i].transaction.data &&
      Array.isArray(entry.attempts) && entry.attempts.length <= 100, 'Édition différente du plan')
    requireThat(!priorIncomplete || entry.attempts.length === 0, 'Historique hors séquence')
    if (entry.attempts[entry.attempts.length-1]?.status !== 'transaction_confirmed') priorIncomplete = true
    for (const [j, attempt] of entry.attempts.entries()) {
      requireThat(Number.isSafeInteger(attempt.at) && attempt.at > 0 &&
        ['pending','transaction_confirmed','transaction_failed'].includes(attempt.status) &&
        (attempt.hash === null ? attempt.status === 'pending' :
          typeof attempt.hash === 'string' && HASH.test(attempt.hash) && !hashes.has(attempt.hash)) &&
        (j === entry.attempts.length - 1 || attempt.status === 'transaction_failed') &&
        (j === 0 || attempt.at >= entry.attempts[j-1].at), 'Historique de transaction invalide')
      if (attempt.hash) hashes.add(attempt.hash)
      if (attempt.status === 'pending') unresolved++
    }
  }
  requireThat(unresolved <= 1, 'Plusieurs transactions non résolues')
}

const last = (entry: FactoryMintJournal['entries'][number]) => entry.attempts[entry.attempts.length-1]
const copy = (journal: FactoryMintJournal): FactoryMintJournal => ({
  ...journal, entries:journal.entries.map(entry=>({...entry,attempts:entry.attempts.map(attempt=>({...attempt}))}))
})

/** Reserve ONE edition before any eventual signing integration. The caller must
 * durably commit the returned journal first. This module never opens a wallet.
 */
export function reserveFactoryEdition(plan: FactoryMintPlan, journal: FactoryMintJournal, edition: number, at = Date.now()) {
  validateFactoryJournal(plan,journal)
  requireThat(!journal.entries.some(entry=>last(entry)?.status === 'pending'), 'Transaction précédente à réconcilier')
  const expected = journal.entries.find(entry=>last(entry)?.status !== 'transaction_confirmed')
  requireThat(expected?.edition === edition, 'Édition suivante requise')
  requireThat(Number.isSafeInteger(at) && at > 0, 'Date invalide')
  const next=copy(journal)
  next.entries[edition-1].attempts.push({at,hash:null,status:'pending'})
  validateFactoryJournal(plan,next)
  return next
}

export function attachFactoryHash(plan: FactoryMintPlan, journal: FactoryMintJournal, edition: number, rawHash: string) {
  validateFactoryJournal(plan,journal)
  const hash=rawHash.trim().toLowerCase()
  requireThat(HASH.test(hash), 'Hash transaction invalide')
  const next=copy(journal)
  const entry=next.entries[edition-1]
  const attempt=entry && last(entry)
  requireThat(attempt?.status === 'pending' && (attempt.hash === null || attempt.hash === hash), 'Aucun reçu en attente correspondant')
  attempt.hash=hash
  validateFactoryJournal(plan,next)
  return next
}

/** Read-only chain lookup. Success confirms a matching transaction, not the
 * emitted NFT nonce, ownership, or a persistent storage guarantee.
 */
export async function reconcileFactoryEdition(plan: FactoryMintPlan, journal: FactoryMintJournal, edition: number,
  verify = verifyArtistTransaction): Promise<FactoryMintJournal> {
  validateFactoryJournal(plan,journal)
  const next=copy(journal)
  const entry=next.entries[edition-1]
  const attempt=entry && last(entry)
  requireThat(attempt?.status === 'pending' && attempt.hash, 'Hash requis pour réconcilier')
  const result=await verify(attempt.hash,plan.wallet,1,{data:entry.data,at:attempt.at})
  if(result === 'confirmed') attempt.status='transaction_confirmed'
  if(result === 'failed') attempt.status='transaction_failed'
  validateFactoryJournal(plan,next)
  return next
}
