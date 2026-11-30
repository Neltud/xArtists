import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { CarReader } from '@ipld/car'
import { decode as decodeCbor } from '@ipld/dag-cbor'
import { decode as decodePb } from '@ipld/dag-pb'
import { CID } from 'multiformats/cid'
import { prepareArtCollection } from '../src/lib/artCollectionPaper.mjs'
import { exportLocalCollectionArchive } from '../src/lib/collectionArchive.mjs'
import {
  parseStudioCollectionManifest, STUDIO_IPFS_READ_GATEWAY, STUDIO_IPFS_FALLBACK_GATEWAY, verifyPublishedStudioEdition,
} from '../src/lib/studioPublishedEdition.mjs'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0foAAAAASUVORK5CYII=', 'base64')
const image = name => new File([png], name, { type: 'image/png' })
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const run = promisify(execFile)

async function inputForArchive() {
  const art = await prepareArtCollection({
    title: 'Atelier des couleurs',
    description: 'Deux éditions de recette',
    quantity: 2,
    seed: 'recette-01',
    mode: 'template',
    rightsConfirmed: true,
    overrides: { 2: { name: 'Lumière violette' } },
  })
  return {
    title: art.title,
    planDigest: art.planDigest,
    files: [image('02.png'), image('01.png')],
    editions: art.editions,
    rightsDeclared: true,
  }
}

async function readUnixfsFile(reader, cid) {
  const block = await reader.get(cid)
  assert.ok(block, `missing block ${cid}`)
  if (cid.code === 0x55) return Buffer.from(block.bytes)
  assert.equal(cid.code, 0x70)
  const { Links } = decodePb(block.bytes)
  return Buffer.concat(await Promise.all(Links.map(link => readUnixfsFile(reader, link.Hash))))
}

test('an archive binds real image bytes and editable metadata to each edition', async () => {
  const input = await inputForArchive()
  const { archive, manifest } = await exportLocalCollectionArchive(input)
  const reader = await CarReader.fromBytes(new Uint8Array(await archive.arrayBuffer()), { verify: true })
  const [root] = await reader.getRoots()
  assert.equal(manifest.archive_root, root.toString())
  assert.equal(manifest.ipfs_pinned, false)
  assert.equal(manifest.mint_state, 'not_minted')
  assert.deepEqual(manifest.editions.map(item => item.source_name), ['01.png', '02.png'])
  assert.equal(manifest.editions[0].image_uri, manifest.editions[1].image_uri)
  const index = decodeCbor((await reader.get(root)).bytes)
  assert.equal(index.editions.length, 2)
  for (const [i, [imageCid, metadataCid]] of index.editions.entries()) {
    const row = manifest.editions[i]
    const restored = await readUnixfsFile(reader, imageCid)
    const metadata = await readUnixfsFile(reader, metadataCid)
    const parsed = JSON.parse(metadata)
    assert.deepEqual(restored, png)
    assert.equal(row.image_uri, 'ipfs://' + imageCid)
    assert.equal(row.metadata_uri, 'ipfs://' + metadataCid)
    assert.equal(row.image_sha256, sha(restored))
    assert.equal(row.metadata_sha256, sha(metadata))
    assert.equal(parsed.image, row.image_uri)
    assert.equal(parsed.name, input.editions[i].name)
    assert.deepEqual(parsed.attributes, input.editions[i].attributes)
    assert.equal(parsed.properties.plan_digest, input.planDigest)
  }
  const reordered = await exportLocalCollectionArchive({ ...input, files: [...input.files].reverse() })
  assert.equal(reordered.manifest.archive_root, manifest.archive_root)
})

test('incomplete, mismatched or cancelled archive inputs produce no export', async () => {
  const input = await inputForArchive()
  await assert.rejects(exportLocalCollectionArchive({ ...input, rightsDeclared: false }), /collection_rights_required/)
  await assert.rejects(exportLocalCollectionArchive({ ...input, files: [image('01.png')] }), /collection_file_count/)
  await assert.rejects(exportLocalCollectionArchive({ ...input, files: [image('same.png'), image('SAME.png')] }), /duplicate_file_name/)
  const wrongBytes = new File([Buffer.alloc(48)], 'bad.png', { type: 'image/png' })
  await assert.rejects(exportLocalCollectionArchive({ ...input, files: [input.files[0], wrongBytes] }), /image_header/)
  const controller = new AbortController()
  await assert.rejects(exportLocalCollectionArchive({
    ...input, signal: controller.signal, onProgress: () => controller.abort(),
  }), { name: 'AbortError' })
})

test('operator CLI writes a verified archive and never replaces a previous output', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'xartists-collection-test-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const input = join(directory, 'source')
  await mkdir(input)
  await writeFile(join(input, '001.png'), png)
  const output = join(directory, 'result.car')
  const script = fileURLToPath(new URL('../scripts/build-collection-archive.mjs', import.meta.url))
  const args = [script, '--input', input, '--output', output, '--title', 'Recette', '--description', 'Image unique', '--confirm-rights']
  const { stdout } = await run(process.execPath, args)
  const manifest = JSON.parse(stdout)
  const previous = await readFile(output)
  const reader = await CarReader.fromBytes(previous, { verify: true })
  assert.equal((await reader.getRoots())[0].toString(), manifest.archive_root)
  assert.deepEqual(await readUnixfsFile(reader, CID.parse(manifest.editions[0].image_uri.slice(7))), png)
  await assert.rejects(run(process.execPath, args), /EEXIST/)
  assert.deepEqual(await readFile(output), previous)
})

async function studioFixture() {
  const { archive, manifest: example } = await exportLocalCollectionArchive(await inputForArchive())
  const manifest = await parseStudioCollectionManifest(JSON.stringify(example))
  const reader = await CarReader.fromBytes(new Uint8Array(await archive.arrayBuffer()), { verify: true })
  const row = manifest.editions[1]
  const uriToUrl = uri => STUDIO_IPFS_READ_GATEWAY + uri.slice(7)
  const files = new Map([
    [uriToUrl(row.image_uri), png],
    [uriToUrl(row.metadata_uri), await readUnixfsFile(reader, CID.parse(row.metadata_uri.slice(7)))],
  ])
  return { manifest, row, files }
}

test('Studio checks a real archive edition with two bounded credential-free reads', async () => {
  const { manifest, row, files } = await studioFixture()
  const requests = []
  const prepared = await verifyPublishedStudioEdition(manifest, 2, {
    request: async (url, init) => {
      requests.push(url)
      assert.equal(init.method, 'GET')
      assert.equal(init.redirect, 'error')
      assert.equal(init.credentials, 'omit')
      assert.ok(files.has(url))
      return new Response(files.get(url))
    },
  })
  assert.deepEqual(new Set(requests), new Set(files.keys()))
  assert.deepEqual(prepared, {
    title: row.name, mediaUri: row.image_uri, metadataUri: row.metadata_uri,
    attributes: 'metadata:' + row.metadata_uri.slice(7) + ';tags:xartists,studio;factory:' + manifest.archive_root + ':2',
  })
})

test('Studio rejects a changed root, a foreign URL, unpublished data and forged bytes', async () => {
  const { manifest, row, files } = await studioFixture()
  await assert.rejects(parseStudioCollectionManifest(JSON.stringify({
    ...manifest, editions: [{ ...manifest.editions[0], metadata_uri: row.metadata_uri }, row],
  })), /studio_manifest_invalid/)
  await assert.rejects(parseStudioCollectionManifest(JSON.stringify({
    ...manifest, editions: [manifest.editions[0], { ...row, image_uri: 'https://example.org/image.png' }],
  })), /studio_manifest_invalid/)
  await assert.rejects(verifyPublishedStudioEdition(manifest, 2, {
    request: async () => new Response('Off the gateway', { status: 404 }),
  }), /studio_ipfs_unavailable/)
  const mediaUrl = STUDIO_IPFS_READ_GATEWAY + row.image_uri.slice(7)
  const changed = Buffer.from(png)
  changed[40] ^= 1
  const forged = { ...manifest, editions: [manifest.editions[0], { ...row, image_sha256: sha(changed) }] }
  await assert.rejects(verifyPublishedStudioEdition(forged, 2, {
    request: async url => new Response(url === mediaUrl ? changed : files.get(url)),
  }), /studio_ipfs_mismatch/)
  await assert.rejects(verifyPublishedStudioEdition(manifest, 2, {
    request: async url => new Response(url === mediaUrl ? Buffer.concat([png, png]) : files.get(url)),
  }), /studio_ipfs_mismatch/)
  await assert.rejects(verifyPublishedStudioEdition(manifest, 2, {
    signal: AbortSignal.abort(),
    request: async () => assert.fail('A cancelled import must not start a request'),
  }), /studio_ipfs_unavailable/)
})

test('Studio can recover public media through a second fixed gateway without credentials', async()=>{
 const {manifest,row,files}=await studioFixture()
 const requests=[]
 const result=await verifyPublishedStudioEdition(manifest,2,{request:async(url,init)=>{
  requests.push(url)
  assert.equal(init.credentials,'omit')
  if(url.startsWith(STUDIO_IPFS_READ_GATEWAY))return new Response(null,{status:503})
  assert.ok(url.startsWith(STUDIO_IPFS_FALLBACK_GATEWAY))
  return new Response(files.get(url.replace(STUDIO_IPFS_FALLBACK_GATEWAY,STUDIO_IPFS_READ_GATEWAY)))
 }})
 assert.equal(result.mediaUri,row.image_uri)
 assert.equal(requests.length,4)
})
test('Studio does not retry an integrity mismatch on another gateway',async()=>{
 const {manifest,row,files}=await studioFixture()
 const requests=[]
 await assert.rejects(verifyPublishedStudioEdition(manifest,2,{request:async url=>{
  requests.push(url)
  return new Response(url===STUDIO_IPFS_READ_GATEWAY+row.image_uri.slice(7)?Buffer.alloc(png.length):files.get(url))
 }}),/studio_ipfs_mismatch/)
 assert.ok(requests.every(url=>url.startsWith(STUDIO_IPFS_READ_GATEWAY)))
})
