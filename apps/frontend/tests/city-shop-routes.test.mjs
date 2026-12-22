import test from 'node:test'
import assert from 'node:assert/strict'
import {shops,atShop} from '../public/game/city-shop-routes.mjs'
import {findRoute,segmentClear} from '../public/game/city-motion.mjs'
import {buildings} from '../public/game/city-map.mjs'

test('all shops lead to distinct usable entrances with an existing service',()=>{
 assert.equal(shops.length,16)
 assert.equal(shops.filter(s=>s.indoor).length,4)
 assert.equal(new Set(shops.map(s=>s.id)).size,16)
 const start={x:0,z:0}
 for(const s of shops){
  assert(buildings.some(b=>b.id===s.service&&b.name===s.serviceName))
  assert(!atShop(s,start))
  assert.deepEqual(shops.filter(t=>atShop(t,s.door)),[s])
  const path=findRoute(start,s.door)
  assert(path.length>1,s.name)
  assert.deepEqual(path.at(-1),s.door)
  for(let i=1;i<path.length;i++)assert(segmentClear(path[i-1],path[i],.75),s.id)
 }
})
