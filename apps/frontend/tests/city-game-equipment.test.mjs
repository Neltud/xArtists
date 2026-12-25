import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {equipmentKey,equipmentCatalogue,readLocalEquipment,saveLocalEquipment,compassDestination,mountEquipmentCatalogue} from '../public/game/city-game-equipment.mjs';
import {cityCommerceTarget} from '../public/game/module-host.mjs';
const catalog=[{id:'museum',name:'Musée',door:{x:10,z:0}},{id:'academy',name:'Académie',door:{x:4,z:0}},{id:'studio',name:'Studio',door:{x:6,z:0}},{id:'market',name:'Marché',path:'/marketplace',door:{x:20,z:0}},{id:'wallet',path:'/wallet',door:{x:0,z:0}}];
test('exactly two explicitly free local playable objects, neither token nor listing nor price',()=>{
 assert.deepEqual(equipmentCatalogue.map(x=>x.id),['eagle-r01','culture-compass']);
 assert(equipmentCatalogue.every(x=>x.access==='local-free'&&x.nft===null&&!('price' in x)&&!('listingId' in x)&&Object.isFrozen(x)));
 assert(Object.isFrozen(equipmentCatalogue));
});
test('local equipment preference cannot grant NFT ownership or other rights',()=>{
 for(const raw of [null,'','bad','null','[]','{"eagleEquipped":1}','{"eagleEquipped":"true"}','{"owned":true,"token":"fake"}'])assert.deepEqual(readLocalEquipment(raw),{eagleEquipped:false});
 assert.deepEqual(readLocalEquipment('{"eagleEquipped":true,"owned":true,"price":0}'),{eagleEquipped:true});
 const writes=[],storage={setItem:(k,v)=>writes.push([k,v])};
 assert(saveLocalEquipment(storage,true));assert(saveLocalEquipment(storage,false));assert.deepEqual(writes,[[equipmentKey,'{"eagleEquipped":true}'],[equipmentKey,'{"eagleEquipped":false}']]);
 assert.equal(saveLocalEquipment({setItem(){throw Error('disabled')}},true),false);
});
test('compass selects nearest undiscovered actual cultural door, excludes current site and avoids wallet or fake site',()=>{
 const origin={x:0,z:0};
 assert.equal(compassDestination(catalog,[],origin).id,'academy');
 assert.equal(compassDestination(catalog,['academy'],origin).id,'studio');
 assert.equal(compassDestination(catalog,['academy'],origin,'studio').id,'museum');
 assert.equal(compassDestination(catalog,catalog.map(b=>b.id),origin).id,'academy');
 assert.equal(compassDestination(catalog,[],{x:NaN,z:0}),null);
 assert.equal(compassDestination([{id:'fake',door:origin}],[],origin),null);
 assert.equal(compassDestination([{id:'museum',door:{x:NaN,z:0}}],[],origin),null);
});
test('catalogue mount exposes actionable local controls, disables unsafe actions, and never offers a buy button',()=>{
 const doc={createElement(tag){return {tag,ownerDocument:doc,children:[],dataset:{},attrs:{},append(...nodes){this.children.push(...nodes)},setAttribute(k,v){this.attrs[k]=v}}}};
 const root=doc.createElement('section'),calls=[];
 const view=mountEquipmentCatalogue(root,{onEagle:()=>calls.push('equip'),onCompass:()=>calls.push('route')});
 const [first,second]=root.children,[eagle,compass]=[first.children.at(-1),second.children.at(-1)];
 assert.equal(view.eagleControl,eagle);assert.equal(view.eagleControl.id,'equipmentEagle');
 view.update({equipped:false,canEquip:true,canCompass:true,compassName:'Académie'});
 assert.equal(eagle.textContent,'Équiper gratuitement');assert.equal(eagle.attrs['aria-pressed'],'false');assert.equal(eagle.disabled,false);
 assert.equal(compass.textContent,'Tracer vers Académie');assert.equal(compass.disabled,false);eagle.onclick();compass.onclick();
 assert.deepEqual(calls,['equip','route']);
 view.update({equipped:true,canEquip:false,canCompass:false,compassName:'Académie'});
 assert.equal(eagle.textContent,'Retirer le harnais');assert.equal(eagle.attrs['aria-pressed'],'true');assert(eagle.disabled&&compass.disabled);
 assert(root.children.every(card=>card.children.some(n=>n.textContent?.includes('aucun NFT associé ni en vente'))));
});
test('general NFT browsing reuses the unchanged mainnet verifier route, no local selection or payment',()=>{
 // The route contract must be checked against the real, canonical city map.
 const market=buildings.find(b=>b.id==='market');assert.equal(market.path,'/explore/market');
 const route=cityCommerceTarget(buildings,'buy');
 assert.equal(route.classic,'/explore/market/?view=page&network=multiversx#xa-market-live-shelf');
 assert.equal(route.immersive,'/explore/market/?view=immersive&network=multiversx#xa-market-live-shelf');
 assert(!route.classic.includes('cityListing'));
 const src=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),markup=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert(src.includes("wardrobeDialog.open&&trigger==='equipmentBrowse'&&action==='buy'&&row===null"));
 assert(src.includes("openCityCommerce('buy','equipmentBrowse')"));
 assert(src.includes('setLocalEagle(!eagleEquipped)'));assert(src.includes('if(!flightCanStart())return;setLocalEagle(true);'));
 assert(src.includes('routeToPlace(stop)'));assert(src.includes("if(!gl||!program)setDrawer(true)"));
 assert(markup.includes('Les objets de jeu ci-dessus ne sont pas en vente.'));assert(markup.includes('revérifiés avant toute signature dans ton wallet'));
 assert(!/fetch\(|sendTransaction\(|signature\(|payment\(/.test(readFileSync(new URL('../public/game/city-game-equipment.mjs',import.meta.url),'utf8')));
});

import {buildings} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
test('the real 48-building map routes the local compass to a canonical physical door',()=>{
 const origin={x:0,z:0},stop=compassDestination(buildings,[],origin);
 assert.equal(buildings.length,48);assert.equal(stop.id,'academy');assert.equal(stop.name,'Académie Sfumato');
 assert(buildings.includes(stop));const route=findRoute(origin,stop.door,false);
 assert(route.length>1);assert.deepEqual(route[0],origin);assert.deepEqual(route.at(-1),stop.door);
 const next=compassDestination(buildings,[stop.id],origin);
 assert(next&&next.id!==stop.id&&buildings.includes(next));
});
