// Imports a reviewed edition only. No external API, payments or blockchain.
import {readFile,writeFile,rename,unlink,open} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {validateArchive} from '../src/lib/dailyArchive.mjs'
const archive=fileURLToPath(new URL('../public/data/daily/editions.json',import.meta.url))

// This lock protects a single filesystem. Distributed editorial writers must
// additionally use a GitHub branch/head lease and re-read main before merge.
export async function appendReviewedEdition(archivePath,next,{now=Date.now()}={}) {
  validateArchive([next])
  if(!Number.isFinite(now)||Date.parse(next.publishedAt)>now)throw Error('Future publication timestamp')
  const lock=archivePath+'.lock'
  const handle=await open(lock,'wx',0o600)
  const temporary=archivePath+'.'+randomUUID()+'.tmp'
  try {
    const previous=validateArchive(JSON.parse(await readFile(archivePath,'utf8')))
    const combined=validateArchive([...previous,next])
    await writeFile(temporary,JSON.stringify(combined,null,2)+'\n',{flag:'wx'})
    await rename(temporary,archivePath)
    return combined
  } finally {
    try { await unlink(temporary).catch(error=>{if(error.code!=='ENOENT')throw error}) }
    finally { try { await handle.close() } finally { await unlink(lock) } }
  }
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [input,...rest]=process.argv.slice(2)
  if(!input||rest.length)throw Error('Usage: node scripts/publish-daily.mjs <reviewed-edition.json>')
  const next=JSON.parse(await readFile(input,'utf8'))
  await appendReviewedEdition(archive,next)
  console.log('Validated edition staged locally: '+next.date+'; commit and normal Pages CI still required.')
}
