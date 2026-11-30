import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,rm,access} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {appendReviewedEdition} from '../scripts/publish-daily.mjs'
import {validateArchive} from '../src/lib/dailyArchive.mjs'

const source=id=>({url:'https://example.test/'+id,publisher:id,publishedAt:'2026-11-30T08:00:00Z',collectedAt:'2026-11-30T09:00:00Z',license:'CC BY 4.0',rightsEvidence:'https://example.test/license',rightsVerified:true,primaryId:id,independenceGroup:id})
const edition=()=>({date:'2026-11-30',publishedAt:'2026-11-30T10:00:00Z',title:'Synthetic test',titleFr:'Test fictif',analysis:'Test',manifestoFr:'Test',manifestoEn:'Test',provenance:'Fixture only',edition:'1/1',reviewStatus:'approved',contradictionsResolved:true,sources:[source('a'),source('b')],image:null,imageGenerated:false,artPrompt:'Test'})
const now=Date.parse('2026-11-30T11:00:00Z')
async function fixture(t){
  const dir=await mkdtemp(join(tmpdir(),'xa-daily-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const path=join(dir,'archive.json')
  await writeFile(path,'[]\n')
  return path
}
test('committed public archive is valid and contains no future editions',async()=>{
  const data=JSON.parse(await readFile(new URL('../public/data/daily/editions.json',import.meta.url),'utf8'))
  assert.deepEqual(validateArchive(data),data)
  assert.ok(data.every(e=>Date.parse(e.publishedAt)<=Date.now()))
})
test('concurrent imports cannot overwrite or duplicate an edition',async t=>{
  const path=await fixture(t)
  const results=await Promise.allSettled([appendReviewedEdition(path,edition(),{now}),appendReviewedEdition(path,edition(),{now})])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(results.filter(r=>r.status==='rejected').length,1)
  assert.deepEqual(JSON.parse(await readFile(path,'utf8')),[edition()])
  await assert.rejects(appendReviewedEdition(path,edition(),{now}),/duplicate/)
  await assert.rejects(access(path+'.lock'))
})
test('future or unapproved editions leave archive untouched',async t=>{
  const path=await fixture(t)
  await assert.rejects(appendReviewedEdition(path,edition(),{now:now-7200000}),/Future/)
  const invalid=edition();invalid.reviewStatus='draft'
  await assert.rejects(appendReviewedEdition(path,invalid,{now}),/not approved/)
  assert.equal(await readFile(path,'utf8'),'[]\n')
})
test('failed archive parse releases the owned lock, existing foreign lock is not deleted',async t=>{
  const path=await fixture(t)
  await writeFile(path,'not json')
  await assert.rejects(appendReviewedEdition(path,edition(),{now}))
  await assert.rejects(access(path+'.lock'))
  await writeFile(path+'.lock','other writer')
  await assert.rejects(appendReviewedEdition(path,edition(),{now}),{code:'EEXIST'})
  assert.equal(await readFile(path+'.lock','utf8'),'other writer')
})
