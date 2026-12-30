import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildings} from '../public/game/city-map.mjs'
import {moduleTarget} from '../public/game/module-host.mjs'
import {constellations,siteForPlace,routeId,renderConstellation} from '../public/game/heritage/world-atlas/constellations.mjs'
const sites=JSON.parse(readFileSync(new URL('../public/game/heritage/world-atlas/catalogue.json',import.meta.url)))
test('24 documented sites and 48 city destinations, both directions',()=>{
 assert.equal(sites.length,24)
 assert.deepEqual(constellations.map(r=>r[0]),sites.map(s=>s.Site))
 const addresses=constellations.flatMap(row=>row.slice(1,3))
 assert.deepEqual(addresses.sort(),buildings.map(b=>b.id).sort())
 const services=new Set()
 for(const b of buildings){
  const index=siteForPlace(b.id)
  const slot=constellations[index].indexOf(b.id)
  assert.equal(routeId({type:'xa:astrolabe-route',index,slot}),b.id)
  services.add(moduleTarget(buildings,b.id).id)
 }
 assert.equal(services.size,45)
 for(const [index,slot] of [[-1,1],[24,1],[0,0],[1,3],['1',1],[0,'2']])
  assert.equal(routeId({type:'xa:astrolabe-route',index,slot}),null)
 assert.equal(routeId({type:'other',index:0,slot:1}),null)
})
test('atlas standalone links and embedded directions, no automatic visit',()=>{
 const rows=[],sent=[]
 globalThis.document={createElement:tag=>({tag,style:{}})}
 globalThis.location={origin:'https://xartists.art'}
 globalThis.window={parent:{postMessage:(data,origin)=>sent.push([data,origin])}}
 try{
  for(const [index,site] of sites.entries()){
   for(const embedded of [false,true]){
    rows.length=sent.length=0
    renderConstellation({append:e=>rows.push(e)},index,site.Site,'fr',buildings,embedded)
    assert.equal(sent.length,0)
    const buttons=rows.slice(-2)
    for(const [i,b] of buttons.entries()){
     const id=constellations[index][i+1]
     if(embedded){
      b.onclick()
      assert.equal(routeId(sent[i][0]),id)
      assert.equal(sent[i][1],location.origin)
     }else assert.equal(b.href,'../../?place='+id+'&lang=fr')
    }
   }
  }
 }finally{delete globalThis.document;delete globalThis.location;delete globalThis.window}
})
