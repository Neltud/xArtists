import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateArchive} from '../src/lib/dailyArchive.mjs'
const source=(id)=>({url:'https://example.test/'+id,publisher:id,publishedAt:'2026-11-30T08:00:00Z',collectedAt:'2026-11-30T09:00:00Z',license:'CC BY 4.0',rightsEvidence:'https://example.test/license',rightsVerified:true,primaryId:id,independenceGroup:id})
const edition=()=>({date:'2026-11-30',publishedAt:'2026-11-30T10:00:00Z',title:'Test',titleFr:'Test',analysis:'Test',manifestoFr:'Test',manifestoEn:'Test',provenance:'AI draft',edition:'1/1',reviewStatus:'approved',contradictionsResolved:true,sources:[source('a'),source('b')],image:null,imageGenerated:false,artPrompt:'Test'})
test('empty or approved archive accepted',()=>{assert.deepEqual(validateArchive([]),[]);assert.equal(validateArchive([edition()]).length,1)})
test('unknown rights, missing dates, contradictions, duplicates and mirrors fail closed',()=>{
 for(const mutate of [e=>e.sources[0].rightsVerified=false,e=>delete e.sources[0].publishedAt,e=>e.contradictionsResolved=false,e=>e.sources[1].independenceGroup='a',e=>e.sources[1].primaryId='a',e=>e.sources[0].publishedAt='2026-11-28T08:00:00Z',e=>e.image='javascript:alert(1)',e=>e.reviewStatus='draft']){const e=edition();mutate(e);assert.throws(()=>validateArchive([e]))}
 assert.throws(()=>validateArchive([edition(),edition()]))
})
