import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gardenShops,gardenSites,buildings,blocked,nearest,nearbyGardenKiosk,freeParcels} from '../public/game/city-map.mjs'
import {addRetailShop,signPixels} from '../public/game/city-retail.mjs'
import {moduleTarget} from '../public/game/module-host.mjs'

test('twelve independent shops retain the 48 canonical buildings and all six original kiosks',()=>{
 assert.equal(buildings.length,48)
 assert.equal(gardenSites.length,6)
 assert.equal(gardenShops.length,12)
 assert.equal(new Set(gardenShops.map(s=>s.shopId)).size,12)
 for(const g of gardenSites){
  const shops=gardenShops.filter(s=>s.id===g.id)
  assert.equal(shops.length,2)
  assert.deepEqual(shops[0].approach,g.approach)
  assert.equal(shops[0].service,g.service)
 }
})
test('every shop has a walkable approach, solid body, unambiguous interaction and canonical service',()=>{
 for(const s of gardenShops){
  assert.equal(blocked(s.approach.x,s.approach.z),false,s.shopId)
  assert.equal(blocked(s.kiosk.x,s.kiosk.z),true,s.shopId)
  assert.equal(nearbyGardenKiosk(s.approach)?.shopId,s.shopId)
  assert.equal(nearest(s.approach),null)
  assert.ok(moduleTarget(buildings,s.service),s.shopId)
  assert.ok(!freeParcels().some(({rect:[x0,z0,x1,z1]})=>s.approach.x>=x0&&s.approach.x<=x1&&s.approach.z>=z0&&s.approach.z<=z1))
 }
 assert.equal(nearbyGardenKiosk({x:NaN,z:0}),null)
})
test('render geometry stays inside collision envelopes and bounded triangle budget',()=>{
 let total=0
 for(const s of gardenShops){
  let count=0
  const point=(x,y,z)=>{
   assert.ok([x,y,z].every(Number.isFinite))
   if(y>.08){assert.ok(Math.abs(x-s.kiosk.x)<=.940001,s.shopId);assert.ok(Math.abs(z-s.kiosk.z)<=.430001,s.shopId)}
  }
  const m={
   box(x,y,z,w,h,d){assert.ok(w>0&&h>0&&d>0);count+=12;point(x-w/2,y,z-d/2);point(x+w/2,y+h,z+d/2)},
   prism(x,y,z,r,h,c,n){count+=3*n;point(x-r,y,z-r);point(x+r,y+h,z+r)},
   quad(...args){count+=2;args.slice(0,4).forEach(p=>point(...p))}
  }
  // The flat approach marker is outside the kiosk, but below the .08m
  // collision threshold. All other solid geometry is inside.
  addRetailShop(m,s,c=>c)
  assert.ok(count<650,s.shopId)
  total+=count
  const {pixels,width}=signPixels(s.signText)
  for(let i=0;i<s.signText.length;i++)assert.ok(pixels.some(([x])=>Math.floor(x/4)===i),s.signText)
  assert.ok(width<=31)
 }
 assert.ok(total<7800)
})
