import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {merchModuleRoutes,merchRouteFor} from '../public/game/city-merch-module-routes.mjs';
test('exact canonical 48 building ids, valid handoffs and no provider or payment promises',()=>{
 const source=readFileSync(new URL('../public/game/city-map.mjs',import.meta.url),'utf8');
 const block=source.split('const buildingCatalog = [')[1].split('];')[0];
 const ids=[...block.matchAll(/"id":\s*"([^"]+)"/g)].map(m=>m[1]).sort();
 assert.equal(ids.length,48);assert.deepEqual(Object.keys(merchModuleRoutes).sort(),ids);
 for(const r of Object.values(merchModuleRoutes)){
  assert.ok(ids.includes(r.nextModule));assert.equal(r.partnerConfirmed,false);assert.equal(r.checkoutEnabled,false);
  if(['finance-only','separate-finance','separate-donations','separate-original-art'].includes(r.role))assert.deepEqual(r.supplierFamilies,[]);
 }
 assert.equal(merchRouteFor('__proto__'),null);assert.equal(merchRouteFor('studio').role,'design');
});
