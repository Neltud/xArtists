import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings} from '../public/game/city-map.mjs'
import {journeys} from '../public/game/city-journeys.mjs'
import {journeys as cityJourneys} from '../public/game/city-life.mjs'
import {pageJourneyLinks} from '../public/game/city-page-journeys.mjs'
import {moduleTarget} from '../public/game/module-host.mjs'
import {catalogue} from './architecture-catalogue.mjs'
import {loadSource} from './load-source.mjs'
const {publicStage}=loadSource('src/experience/publicReadiness.ts')
const {MODULE_PURPOSE}=loadSource('src/experience/modulePurpose.ts')
const {spatialPlace}=loadSource('src/experience/spatialPlace.ts')
const ids=new Map(buildings.map(b=>[b.id,b]))

test('release matrix: 48 physical places, 45 canonical services, nine complete routes and conservative readiness',()=>{
 assert.equal(buildings.length,48);assert.equal(catalogue.length,45);assert.equal(journeys.length,9)
 assert.equal(cityJourneys,journeys)
 const covered=new Set(journeys.flatMap(j=>j.stops))
 assert.deepEqual([...covered].sort(),[...ids.keys()].sort())
 const rows=buildings.map(b=>{
  const id=b.serviceId||b.id,service=catalogue.find(c=>c.id===id)
  assert.ok(service,b.id);assert.equal(b.path,service.path)
  assert.ok(MODULE_PURPOSE[id]?.every(Boolean),id)
  const target=moduleTarget(buildings,b.id)
  const guide=pageJourneyLinks(id,b.id)
  assert.equal(guide.current.id,b.id);assert.equal(spatialPlace(id,b.id),b.id)
  assert.equal(guide.current.gameHref,'/game/?place='+b.id)
  assert.equal(new URL(target.classic,'https://xartists.art').searchParams.get('view'),'page')
  assert.equal(new URL(target.immersive,'https://xartists.art').searchParams.get('view'),'immersive')
  assert.ok(guide.routes.length,b.id)
  for(const route of guide.routes){
   const journey=journeys.find(j=>j.id===route.id)
   assert.ok(route.titleFr&&route.titleEn);assert.equal(journey.stops[route.index-1],b.id)
   const next=route.next||route.first
   assert.equal(next.id,journey.stops[route.index]||journey.stops[0])
   assert.ok(ids.has(next.id));assert.notEqual(next.id,b.id)
   assert.equal(new URL(next.gameHref,'https://xartists.art').origin,'https://xartists.art')
  }
  return {place:b.id,route:service.path,stage:publicStage(id),mode:'guest visit; service permissions unchanged',next:guide.routes.map(j=>(j.next||j.first).id)}
 })
 assert.equal(new Set(rows.map(r=>r.route)).size,45)
 assert.deepEqual(catalogue.reduce((counts,m)=>(counts[publicStage(m.id)]++,counts),{browse:0,preview:0,roadmap:0}),{browse:10,preview:29,roadmap:6})
 for(const id of ['trading','staking','liquidity','hatom','burnify','sale'])assert.equal(rows.find(r=>r.place===id).stage,'roadmap')
 // Explicit matrix output for review, not a financial or capability claim.
 if(process.env.XA_JOURNEY_MATRIX==='1')console.table(rows)
})
test('community service links keep the physical location and reject unrelated or malicious query input',()=>{
 for(const b of buildings.filter(b=>b.community)){
  const target=moduleTarget(buildings,b.id)
  assert.equal(new URL(target.classic,'https://xartists.art').searchParams.get('place'),b.id)
  assert.equal(new URL(target.immersive,'https://xartists.art').searchParams.get('place'),b.id)
  assert.equal(pageJourneyLinks(b.serviceId).alternatives.find(p=>p.id===b.id).gameHref,'/game/?place='+b.id)
  for(const unsafe of ['wallet','//evil.example','__proto__','constructor']){
   assert.equal(pageJourneyLinks(b.serviceId,unsafe).current.id,b.serviceId)
   assert.equal(spatialPlace(b.serviceId,unsafe),b.serviceId)
  }
 }
})
