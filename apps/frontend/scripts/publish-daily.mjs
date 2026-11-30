// Imports a reviewed edition only. No external API, payments or blockchain.
import {readFile,writeFile,rename,unlink} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {validateArchive} from '../src/lib/dailyArchive.mjs'
const archive=fileURLToPath(new URL('../public/data/daily/editions.json',import.meta.url))
const [input,...rest]=process.argv.slice(2)
if(!input||rest.length)throw Error('Usage: node scripts/publish-daily.mjs <reviewed-edition.json>')
const previous=validateArchive(JSON.parse(await readFile(archive,'utf8')))
const next=JSON.parse(await readFile(input,'utf8'))
const combined=validateArchive([...previous,next])
const temporary=archive+'.'+randomUUID()+'.tmp'
try {
  await writeFile(temporary,JSON.stringify(combined,null,2)+'\n',{flag:'wx'})
  await rename(temporary,archive)
} finally { await unlink(temporary).catch(()=>{}) }
console.log('Validated edition staged locally: '+next.date+'; commit and normal Pages CI still required.')
