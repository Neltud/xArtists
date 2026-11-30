import type { ArchiveManifest } from './collectionArchive.mjs'

export type PublishedStudioEdition = {
  title: string
  mediaUri: string
  metadataUri: string
  attributes: string
}

export const STUDIO_IPFS_READ_GATEWAY: string
export const STUDIO_IPFS_FALLBACK_GATEWAY: string
export const MAX_COLLECTION_MANIFEST_BYTES: number
export function parseStudioCollectionManifest(text: string): Promise<ArchiveManifest>
export function verifyPublishedStudioEdition(manifest: ArchiveManifest, edition: number, options?: {
  request?: typeof fetch
  signal?: AbortSignal
}): Promise<PublishedStudioEdition>
