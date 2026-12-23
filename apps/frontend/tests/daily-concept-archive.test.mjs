import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validateConceptArchive,searchConcepts} from '../src/lib/dailyConceptArchive.mjs'
import {validateArchive} from '../src/lib/dailyArchive.mjs'
const data=JSON.parse(readFileSync(new URL('../src/data/daily-concepts.json',import.meta.url),'utf8'))
test('23 dated original concept titles are searchable; no fake final assets or approved editions',()=>{
 const rows=validateConceptArchive(data)
 assert.equal(rows.length,23)
 assert.deepEqual(rows.map(x=>x.date),Array.from({length:23},(_,i)=>'2026-12-'+String(23-i).padStart(2,'0')))
 assert.equal(rows[0].titleFr,'Le Thermostat des privilèges')
 assert.equal(rows.at(-1).titleFr,'Le brevet du ciel')
 assert.equal(searchConcepts(rows,'privileges').length,1)
 assert.equal(searchConcepts(rows,'2026-12-21')[0].titleFr,"Le brevet de l'immortalité")
 assert.equal(searchConcepts(rows,'zzzz').length,0)
 assert.throws(()=>validateArchive(rows))
 for(const r of rows){assert.equal(r.imageStatus,'not_verified');assert.equal(r.editorialStatus,'not_approved');assert(!Object.hasOwn(r,'image'))}
})
test('unverified concept catalogue cannot claim an artwork, a publication or duplicate date',()=>{
 const row=data[0]
 for(const m of [{...row,image:'https://example.com/image.jpg'},{...row,editorialStatus:'approved'},{...row,date:'2026-02-30'},{...row,titleFr:'<script>'}]){
  assert.throws(()=>validateConceptArchive([m]))
 }
 assert.throws(()=>validateConceptArchive([row,row]))
})
test('DAILY shows dated concepts before the distinct editorial archive and preserves the studio',()=>{
 const src=readFileSync(new URL('../src/pages/DailyPage.tsx',import.meta.url),'utf8')
 assert(src.indexOf('<DailyConceptGallery')<src.indexOf('Archive éditoriale vérifiée'))
 assert.match(src,/<DailyArtLab fr=\{fr\}\/>/)
 assert.match(src,/data\/daily\/editions.json/)
})
