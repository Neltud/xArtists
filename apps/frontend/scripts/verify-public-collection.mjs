import { readFile, stat } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { verifyPublicCollection } from './lib/verify-public-collection.mjs'

try {
  const { values } = parseArgs({ options: {
    manifest: { type: 'string' }, gateway: { type: 'string' },
    concurrency: { type: 'string', default: '4' }, help: { type: 'boolean', short: 'h' },
  } })
  if (values.help) {
    console.log('Usage: node scripts/verify-public-collection.mjs --manifest collection.json --gateway https://YOUR-GATEWAY [--concurrency 4]')
  } else {
    if (!values.manifest || !values.gateway) throw new Error('Provide --manifest and --gateway. See --help.')
    if ((await stat(values.manifest)).size > 32 * 1024 * 1024) throw new Error('Manifest exceeds 32 MiB')
    const manifest = JSON.parse(await readFile(values.manifest, 'utf8'))
    const report = await verifyPublicCollection(manifest, values.gateway, { concurrency: Number(values.concurrency) })
    console.log(JSON.stringify(report, null, 2))
    if (!report.public_read_verified) process.exitCode = 1
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
