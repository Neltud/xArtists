import type { ArtMetadata } from './artCollectionPaper.mjs'

export type ArchiveManifest = {
  schema: 'xartists-collection-archive/v1'
  title: string
  plan_digest: string | null
  quantity: number
  archive_root: string
  rights_declared: true
  ipfs_pinned: false
  mint_state: 'not_minted'
  editions: {
    edition: number
    source_name: string
    name: string
    image_uri: string
    image_sha256: string
    image_bytes: number
    metadata_uri: string
    metadata_sha256: string
  }[]
}

export const MAX_COLLECTION_EDITIONS: number
export const MAX_LOCAL_COLLECTION_EDITIONS: number
export const MAX_LOCAL_COLLECTION_BYTES: number
export function factoryEditionAttributes(archiveRoot: string, edition: number, metadataCid: string): string

export function orderCollectionFiles(files: File[]): { file: File; name: string; key: string; mime: string }[]
export function exportLocalCollectionArchive(input: {
  title: string
  files: File[]
  editions: Pick<ArtMetadata, 'edition' | 'name' | 'description' | 'attributes'>[]
  planDigest?: string | null
  rightsDeclared: boolean
  signal?: AbortSignal
  onProgress?: (done: number, total: number) => void
}): Promise<{ archive: Blob; manifest: ArchiveManifest }>
