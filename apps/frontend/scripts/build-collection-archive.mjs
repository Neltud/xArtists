import { openAsBlob } from 'node:fs'
import { link, mkdtemp, open, readdir, readFile, rmdir, stat, unlink } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { CarWriter } from '@ipld/car'
import { code as dagCborCode } from '@ipld/dag-cbor'
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import { buildCollectionArchive, MAX_COLLECTION_EDITIONS } from '../src/lib/collectionArchive.mjs'

async function loadImages(directory) {
  const candidates = (await readdir(directory, { withFileTypes: true }))
    .filter(entry => /\.(jpe?g|png|webp)$/i.test(entry.name))
  if (!candidates.length || candidates.length > MAX_COLLECTION_EDITIONS)
    throw new Error('Choose a directory with 1 to 10,000 JPG, PNG or WebP images.')
  const files = []
  for (const entry of candidates) {
    if (!entry.isFile()) throw new Error('Image paths must be regular files.')
    const { name } = entry
    const blob = await openAsBlob(join(directory, name))
    files.push({ name, size: blob.size, arrayBuffer: () => blob.arrayBuffer() })
  }
  return files
}

async function loadEditions(values, quantity) {
  if (values.draft) {
    if ((await stat(values.draft)).size > 16 * 1024 * 1024)
      throw new Error('The draft JSON exceeds 16 MiB.')
    const { title, editions, planDigest, plan_digest } = JSON.parse(await readFile(values.draft, 'utf8'))
    return { title, editions, planDigest: planDigest ?? plan_digest }
  }
  if (!values.title || !values.description) throw new Error('Provide --draft or both --title and --description.')
  const editions = Array.from({ length: quantity }, (_, i) => ({
    edition: i + 1,
    name: values.title + ' #' + String(i + 1).padStart(4, '0'),
    description: values.description,
    attributes: [{ trait_type: 'Edition', value: String(i + 1) }],
  }))
  return { title: values.title, editions }
}

async function writeArchive(destination, input) {
  const directory = await mkdtemp(join(dirname(destination), '.xartists-car-'))
  const temporary = join(directory, 'collection.car')
  try {
    // Both root CIDs have the same codec and digest length. The final CID can
    // be installed after streaming the blocks without re-reading the media.
    const placeholder = CID.createV1(dagCborCode, await sha256.digest(new Uint8Array()))
    const handle = await open(temporary, 'wx+')
    const controller = new AbortController()
    try {
      const { writer, out } = CarWriter.create([placeholder])
      const writing = (async () => {
        let failure
        for await (const chunk of out) {
          if (failure) continue
          try {
            await handle.writeFile(chunk)
          } catch (error) {
            // Drain the channel so the producer can unwind after a write error.
            failure = error
            controller.abort(error)
          }
        }
        if (failure) throw failure
      })()
      const building = (async () => {
        try {
          return await buildCollectionArchive({
            ...input,
            writeBlock: block => writer.put(block),
            signal: controller.signal,
          })
        } finally {
          await writer.close()
        }
      })()
      const [result, sink] = await Promise.allSettled([building, writing])
      if (sink.status === 'rejected') throw sink.reason
      if (result.status === 'rejected') throw result.reason
      const { root, manifest } = result.value
      await CarWriter.updateRootsInFile(handle, [root])
      await handle.sync()
      // Publishing the completed temp file locally never replaces an existing archive.
      await link(temporary, destination)
      return manifest
    } finally {
      await handle.close()
    }
  } finally {
    await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error })
    await rmdir(directory)
  }
}

try {
  const { values } = parseArgs({ options: {
    input: { type: 'string' },
    output: { type: 'string' },
    draft: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    'confirm-rights': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  } })
  if (values.help) {
    console.log(
      'Usage: node apps/frontend/scripts/build-collection-archive.mjs --input <image-dir>\n' +
      '       --output <new-file.car> --confirm-rights [--draft <draft.json> | --title <title> --description <description>]\n' +
      'The archive is written locally and the manifest is emitted as JSON to stdout. ' +
      'Image names determine edition order.',
    )
  } else {
    if (!values.input || !values.output?.endsWith('.car') || !values['confirm-rights'])
      throw new Error('Provide --input, --output with a .car extension and --confirm-rights. See --help.')
    const files = await loadImages(values.input)
    const metadata = await loadEditions(values, files.length)
    const manifest = await writeArchive(resolve(values.output), {
      ...metadata, files, rightsDeclared: true,
    })
    console.log(JSON.stringify(manifest))
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
