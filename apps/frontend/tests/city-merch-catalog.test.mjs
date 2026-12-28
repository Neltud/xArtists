import test from 'node:test';
import assert from 'node:assert/strict';
import {merchCollection,MERCH_UNIT_ID,merchDossier,MERCH_DISCLOSURE,addMerchShelf} from '../public/game/city-merch-catalog.mjs';
import {mallUnits,mallRoom,mallFixtures,addMallArchitecture} from '../public/game/city-mall.mjs';
test('six distinct concept SKUs, no inventory, verified design or checkout',()=>{
 assert.equal(merchCollection.length,6);assert.equal(new Set(merchCollection.map(p=>p.sku)).size,6);
 assert.ok(merchCollection.every(p=>p.status==='concept'&&p.checkoutEnabled===false&&p.stock===null&&!p.artworkApproved));
 assert.ok(merchDossier().includes('29,90 € indicatifs'));assert.ok(MERCH_DISCLOSURE.includes('aucun produit disponible'));
});
test('existing GH-03 room and fixture identity preserved, six product props stay in rack',()=>{
 const u=mallUnits.find(u=>u.id===MERCH_UNIT_ID);
 assert.equal(u.name,'Salon des étoffes');assert.equal(mallUnits.length,8);
 const rack=mallFixtures.find(x=>x.unit===u.id&&x.kind==='mall-display');
 const m={box:(x,y,z,w,h,d)=>{assert.ok(Math.abs(x-rack.x)+w/2<=rack.w/2+.001);
 assert.ok(Math.abs(z-rack.z)+d/2<=rack.d/2+.001);
 assert.ok(y>=0&&y+h<=rack.h+.001);}};
 const M=()=>0,P={bronze:0,walnut:0,white:0,dark:0};
 for(let i=0;i<3;i++)addMerchShelf(m,rack,.15+i*.79,i,M,P);
});
