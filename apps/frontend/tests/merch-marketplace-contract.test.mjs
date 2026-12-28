import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {merchCollection,merchDesigns} from '../public/game/city-merch-catalog.mjs';
test('all product design masters are local SVG files; no third-party imagery or text dependency',()=>{
 for(const path of Object.values(merchDesigns)){
  const svg=readFileSync(new URL('../public'+path,import.meta.url),'utf8');
  assert.match(svg,/<svg /);assert.doesNotMatch(svg,/<script|<image|<text|href=|url\(/i);
 }
 assert.equal(merchCollection.length,12);
});
test('existing marketplace links to showroom, uses same canonical catalog, fail-closed renderer',()=>{
 const panel=readFileSync(new URL('../src/components/market/MerchCollectionPanel.tsx',import.meta.url),'utf8');
 const page=readFileSync(new URL('../src/pages/MarketplacePage.tsx',import.meta.url),'utf8');
 assert.match(panel,/asset\('\/game\/city-merch-catalog\.mjs'\)/);
 assert.match(panel,/p\.checkoutEnabled===false/);
 assert.match(panel,/Aucun article disponible à la commande/);
 assert.match(panel,/asset\('\/game\/'\)/);
 assert.match(page,/selected==='art'&&<MerchCollectionPanel\/>/);
});

