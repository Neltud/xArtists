import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {prepareDailyDistribution} from '../scripts/prepare-daily-social.mjs'
const date='2026-11-30', image='https://xartists.art/data/daily/artworks/'+date+'.jpg'
const bytes=Buffer.from([255,216,1,2,255,217])
const hash=createHash('sha256').update(bytes).digest('hex')
const source=id=>({publisher:id,url:'https://example.test/'+id,primaryId:id,independenceGroup:id,license:'CC BY 4.0',rightsEvidence:'https://example.test/license',rightsVerified:true,publishedAt:date+'T08:00:00Z',collectedAt:date+'T09:00:00Z'})
const edition=()=>({date,publishedAt:date+'T10:00:00Z',title:'Synthetic',titleFr:'Fictif',analysis:'Fixture',manifestoFr:'FR',manifestoEn:'EN',provenance:'Fixture',reviewStatus:'approved',contradictionsResolved:true,edition:'1/1',sources:[source('a'),source('b')],image,imageGenerated:true,imageRightsVerified:true})
function mock(editions,media=bytes,opts={}){
  const calls=[]
  const request=async(url,init)=>{
    calls.push(url)
    assert.equal(init.redirect,'error')
    const isArchive=url.endsWith('editions.json')
    const r=new Response(isArchive?JSON.stringify(editions):media,{status:200,headers:{'content-type':isArchive?'application/json':opts.type??'image/jpeg'}})
    Object.defineProperty(r,'url',{value:opts.redirect??url})
    return r
  }
  return {request,calls}
}
test('approved publicly readable edition yields draft only',async()=>{
  const {request,calls}=mock([edition()])
  const result=await prepareDailyDistribution(date,hash,{request})
  assert.equal(result.draft,true)
  assert.equal(result.autoPublish,false)
  assert.deepEqual(result.media,[image])
  assert.deepEqual(result.providers,[{network:'instagram'},{network:'facebook'}])
  assert.equal(calls.length,2)
})
test('unapproved, missing, duplicate and unverified sources fail before artwork fetch',async()=>{
  const bad=edition();bad.sources[0].rightsVerified=false
  for(const entries of [[],[{...edition(),reviewStatus:'pending'}],[edition(),edition()],[bad]]){
    const {request,calls}=mock(entries)
    await assert.rejects(prepareDailyDistribution(date,hash,{request}))
    assert.equal(calls.length,1)
  }
})
test('external artwork, wrong bytes, HTML fallback, redirect and invalid digest fail closed',async()=>{
  for(const [entries,media,opts,digest] of [
    [[{...edition(),image:'https://example.test/a.jpg'}],bytes,{},hash],
    [[edition()],Buffer.from([255,216,9,255,217]),{},hash],
    [[edition()],bytes,{type:'text/html'},hash],
    [[edition()],bytes,{redirect:'https://example.test/other'},hash],
    [[edition()],bytes,{},'unknown']
  ]){
    const {request}=mock(entries,media,opts)
    await assert.rejects(prepareDailyDistribution(date,digest,{request}))
  }
})
