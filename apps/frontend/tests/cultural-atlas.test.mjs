import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readAtlas,filterAtlas,readPassport,togglePassport,atlasMuseums,exportPassport,atlasRegions} from '../src/lib/culturalAtlas.mjs'

const raw=JSON.parse(readFileSync(new URL('../public/data/art_tour_locations.json',import.meta.url),'utf8'))
const atlas=readAtlas(raw)
test('actual catalogue validates and covers five regions without scores',()=>{
 assert.ok(atlas.locations.length>=72)
 assert.deepEqual(new Set(atlas.locations.map(x=>x.region)),new Set(atlasRegions))
 assert.ok(atlas.locations.every(x=>!Object.hasOwn(x,'score')))
 assert.equal(atlas.updated,raw.updated)
})
test('accent-insensitive multiword search, region and passport filters',()=>{
 const sao=atlas.locations.find(x=>x.city==='São Paulo')
 assert.ok(sao)
 assert.ok(filterAtlas(atlas.locations,{query:'sao paulo',region:'americas'}).some(x=>x.id===sao.id))
 assert.deepEqual(filterAtlas(atlas.locations,{region:'africa',savedOnly:true,saved:[sao.id]}),[])
 assert.deepEqual(filterAtlas(atlas.locations,{savedOnly:true,saved:[sao.id]}),[sao])
})
test('reject invalid or duplicate rows',()=>{
 const row=raw.locations[0]
 for(const locations of [[row,row],[{...row,region:'invalid'}],[{...row,lat:91}],[{...row,venues:[{}]}]])assert.throws(()=>readAtlas({...raw,locations}))
})
test('passport is local, bounded, ordered and exports only known destinations',()=>{
 const [a,b]=atlas.locations
 assert.deepEqual(readPassport('broken'),[])
 assert.deepEqual(readPassport(JSON.stringify([a.id,a.id,'<script>',42,b.id])),[a.id,b.id])
 assert.deepEqual(togglePassport([a.id],a.id),[])
 assert.deepEqual(togglePassport([a.id],b.id),[a.id,b.id])
 const out=exportPassport(atlas,[b.id,'unknown-city',a.id,b.id])
 assert.deepEqual(out.destinations.map(x=>x.id),[b.id,a.id])
 assert.equal(out.kind,'personal-wishlist-not-bookings')
})
test('virtual rooms match exact city only, no false destinations',()=>{
 const rooms=[{id:'tokyo_nm',city:'Tokyo'},{id:'xartists',city:'Tokyo'},{id:'other',city:'Tokyo Bay'}]
 assert.deepEqual(atlasMuseums({city:'Tokyo'},rooms),[rooms[0]])
 assert.deepEqual(atlasMuseums({city:'Kyoto'},rooms),[])
})
