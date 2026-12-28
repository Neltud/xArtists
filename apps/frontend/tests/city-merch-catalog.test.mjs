import test from 'node:test';
import assert from 'node:assert/strict';
import {merchCollection,MERCH_UNIT_ID,merchDossier,MERCH_DISCLOSURE,addMerchShelf,merchDesigns,addMerchMannequins,merchFamilies} from '../public/game/city-merch-catalog.mjs';
import {mallUnits,mallRoom,mallFixtures,addMallArchitecture} from '../public/game/city-mall.mjs';
test('12 distinct concept SKUs, no inventory, verified design or checkout',()=>{
 assert.equal(merchCollection.length,12);assert.equal(new Set(merchCollection.map(p=>p.sku)).size,12);
 assert.ok(merchCollection.every(p=>p.status==='concept'&&p.checkoutEnabled===false&&p.stock===null&&!p.artworkApproved));
 assert.ok(merchDossier().includes('29,90 € indicatifs'));assert.ok(MERCH_DISCLOSURE.includes('aucun produit disponible'));
});
test('existing GH-03 room and fixture identity preserved, six product props stay in rack',()=>{
 const u=mallUnits.find(u=>u.id===MERCH_UNIT_ID);
 assert.equal(u.name,'Salon des étoffes');assert.equal(mallUnits.length,8);
 const rack=mallFixtures.find(x=>x.unit===u.id&&x.kind==='mall-display');
 let marks=0;
 const m={quad:(...args)=>{marks++;for(const [x,y,z] of args.slice(0,4)){assert.ok(Math.abs(x-rack.x)<=rack.w/2+.001);assert.ok(Math.abs(z-rack.z)<=rack.d/2+.001);assert.ok(y>=0&&y<=rack.h);}},box:(x,y,z,w,h,d)=>{assert.ok(Math.abs(x-rack.x)+w/2<=rack.w/2+.001);
 assert.ok(Math.abs(z-rack.z)+d/2<=rack.d/2+.001);
 assert.ok(y>=0&&y+h<=rack.h+.001);}};
 const M=()=>0,P={bronze:0,walnut:0,white:0,dark:0};
 for(let i=0;i<3;i++)addMerchShelf(m,rack,.15+i*.79,i,M,P);assert.equal(marks,8);
});

test('own brand masters are mapped to six products, never approved automatically',()=>{
 assert.equal(Object.keys(merchDesigns).length,3);
 assert.ok(merchCollection.every(x=>x.designPath.startsWith('/brands/merch/')&&!x.artworkApproved));
});


test('three collection families and two mannequin meshes fit existing plinth',()=>{
 assert.deepEqual(merchFamilies,['textile','art','accessoires']);
 assert.deepEqual(merchFamilies.map(f=>merchCollection.filter(p=>p.family===f).length),[4,3,5]);
 assert.equal(merchCollection.filter(p=>p.displayedInRack).length,6);
 const p=mallFixtures.find(x=>x.unit===MERCH_UNIT_ID&&x.kind==='mall-plinth');
 let boxes=0,marks=0;
 const bound=(x,z,w=0,d=0)=>{assert.ok(Math.abs(x-p.x)+w/2<=p.w/2+.001);assert.ok(Math.abs(z-p.z)+d/2<=p.d/2+.001)};
 addMerchMannequins({box:(x,y,z,w,h,d)=>{bound(x,z,w,d);assert.ok(y>=p.h&&y+h<=p.h+1);boxes++},
  prism:(x,y,z,r,h)=>{bound(x,z,2*r,2*r);assert.ok(y+h<=p.h+1)},
  quad:(...a)=>{for(const [x,y,z] of a.slice(0,4))bound(x,z);marks++}},p,()=>0,{bronze:0,dark:0,white:0});
 assert.equal(boxes,10);assert.equal(marks,4);
});
