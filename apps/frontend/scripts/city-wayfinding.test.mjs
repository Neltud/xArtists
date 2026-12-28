import test from 'node:test'
import assert from 'node:assert/strict'
import {readFavorites,toggleFavorite,graphicsPreference,destinationBeacon} from '../public/game/city-wayfinding.mjs'
import {navigationRows} from '../public/game/city-navigation-menu.mjs'

const buildings = [{id:'lia',name:'Tour',door:{x:1,z:2}},{id:'market',name:'Marché',door:{x:4,z:5}}]

test('favorites survive a reload and never unlock services',()=>{
  let value
  globalThis.localStorage={getItem:()=>value,setItem:(_,s)=>{value=s}}
  try {
    value='["deleted","lia","lia"]'
    const ids=readFavorites(buildings)
    assert.deepEqual([...ids],['lia'])
    assert.equal(toggleFavorite(ids,'market'),true)
    assert.equal(readFavorites(buildings).size,2)
    toggleFavorite(ids,'lia')
    const pinned=buildings.filter(b=>readFavorites(buildings).has(b.id))
    assert.deepEqual(navigationRows(pinned,{view:'services'}),[])
    assert.equal(navigationRows(pinned,{view:'map'})[0].discovered,false)
    value='bad json'
    assert.equal(readFavorites(buildings).size,0)
    assert.equal(graphicsPreference(),'auto')
    graphicsPreference('performance')
    assert.equal(graphicsPreference(),'performance')
  } finally {delete globalThis.localStorage}
})
test('unavailable storage leaves session favorites usable',()=>{
  const ids=new Set()
  assert.equal(toggleFavorite(ids,'lia'),false)
  assert.ok(ids.has('lia'))
})
test('search by activity retains discovery filters',()=>{
  for(const [query,id] of [['journal xOrus','lia'],['acheter œuvre','market']]){
    assert.equal(navigationRows(buildings,{view:'map',query})[0].building.id,id)
    assert.deepEqual(navigationRows(buildings,{view:'services',query}),[])
  }
})
test('terrain height, reduced motion and low detail budget',()=>{
  function draw(time,reduced,lean,level=22){
    const calls=[]
    destinationBeacon({prism:(...args)=>calls.push(args)},buildings[0].door,()=>level,time,reduced,lean,[1,1,1])
    return calls
  }
  assert.equal(draw(0,true,false)[0][1],24.55)
  assert.deepEqual(draw(0,true,false),draw(1,true,false))
  assert.notDeepEqual(draw(0,false,false),draw(1,false,false))
  assert.equal(draw(0,false,true).length,1)
  assert.equal(draw(0,false,false).length,12)
  assert.equal(draw(0,false,false,NaN).length,0)
})
