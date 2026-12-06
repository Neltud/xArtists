// Read-only handoff. Never schedules posts, uploads images or changes the archive.
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {validateArchive} from '../src/lib/dailyArchive.mjs'
const origin='https://xartists.art'
const archiveUrl=origin+'/data/daily/editions.json'
const imageUrl=date=>origin+'/data/daily/artworks/'+date+'.jpg'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
async function readBounded(request,url,type,max){
  const r=await request(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)})
  if(!r.ok||r.url!==url||r.headers.get('content-type')?.split(';')[0].trim()!==type||!r.body)throw Error('Public readback failed')
  const reader=r.body.getReader(), chunks=[]
  let total=0
  try {
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      total+=value.byteLength
      if(total>max)throw Error('Readback size limit')
      chunks.push(Buffer.from(value))
    }
  } finally {await reader.cancel();reader.releaseLock()}
  return Buffer.concat(chunks)
}
export async function prepareDailyDistribution(date,expectedSha,{request=fetch}={}){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^[a-f0-9]{64}$/.test(expectedSha))throw Error('Date and reviewed JPEG SHA-256 required')
  const raw=await readBounded(request,archiveUrl,'application/json',16*1024*1024)
  const edition=validateArchive(JSON.parse(raw.toString('utf8'))).find(e=>e.date===date)
  if(!edition||Date.parse(edition.publishedAt)>Date.now())throw Error('No approved published edition')
  if(edition.image!==imageUrl(date)||edition.imageGenerated!==true||edition.imageRightsVerified!==true)throw Error('Approved static artwork required')
  const bytes=await readBounded(request,edition.image,'image/jpeg',8*1024*1024)
  if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217||sha(bytes)!==expectedSha)throw Error('Artwork integrity mismatch')
  const text=[`xArtists DAILY | ${date}`,edition.titleFr,edition.manifestoFr,'—',edition.title,edition.manifestoEn,'Original AI-generated artwork · 1/1','One day. One artwork. One contradiction.',origin+'/explore/daily','#xArtists #xArtistsDaily #DigitalArt'].join('\n\n')
  if([...text].length>2200)throw Error('Caption requires editorial shortening')
  return {date,archiveSha256:sha(raw),artworkSha256:expectedSha,media:[edition.image],text,providers:[{network:'instagram'},{network:'facebook'}],draft:true,autoPublish:false,requiresOperatorChecks:['independent review evidence','live route and deployment','account authorization','planner duplicate check','explicit scheduling']}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [date,digest,...rest]=process.argv.slice(2)
  if(!date||!digest||rest.length)throw Error('Usage: node scripts/prepare-daily-social.mjs DATE REVIEWED_JPEG_SHA256')
  console.log(JSON.stringify(await prepareDailyDistribution(date,digest),null,2))
}
