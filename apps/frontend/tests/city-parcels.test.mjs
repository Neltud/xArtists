import {test} from 'node:test';import assert from 'node:assert/strict';
import {freeParcels,parcels,buildings,blocked,parcelAt} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {plotCatalogue,plotById,parcelSaleInfo,cadastralTitles,architecturalTitles} from '../public/game/city-parcels.mjs';

test('all three discoverable plots derive from the real map, have a clear GPS approach and no simulated sale',()=>{
 assert.equal(plotCatalogue.length,3);assert.deepEqual(plotCatalogue.map(p=>p.area),[100,100,132]);
 for(const p of plotCatalogue){assert.equal(parcelAt(p.door.x,p.door.z).id,p.id);assert(!blocked(p.door.x,p.door.z));const route=findRoute({x:0,z:0},p.door);assert(route.length>=2);assert(route.slice(1).every((p,i)=>segmentClear(route[i],p)));assert.match(p.previewPath,/^\/game\/studio.html\?parcel=parcel-free-/);const sale=parcelSaleInfo(p.id);assert.equal(sale.purchaseAvailable,false);assert.equal(sale.amount,null);assert.equal(sale.receiver,null);assert.equal(sale.ownership,'not_verified');}
 for(const id of ['parcel-dao','__proto__','https://bad.example','parcel-free-4']){assert.equal(plotById(id),null);assert.equal(parcelSaleInfo(id),null)}
});
test('cadastre design: 51 unique land references, 48 building references linked to their actual plots; no minted or market claims',()=>{
 assert.equal(cadastralTitles.length,parcels.length);assert.equal(cadastralTitles.length,51);assert.equal(architecturalTitles.length,buildings.length);assert.equal(architecturalTitles.length,48);
 assert.equal(new Set([...cadastralTitles,...architecturalTitles].map(x=>x.ref)).size,99);assert.equal(cadastralTitles.filter(x=>x.saleEligible).length,3);assert(architecturalTitles.every(x=>!x.saleEligible&&cadastralTitles.some(p=>p.ref===x.parcelRef&&p.buildingId===x.buildingId)));
 assert([...cadastralTitles,...architecturalTitles].every(x=>x.chain==='multiversx'&&x.status==='not_minted'&&x.tokenId===null&&x.collectionId===null&&x.owner===null&&x.rights==='in_game_use_only'));
});
