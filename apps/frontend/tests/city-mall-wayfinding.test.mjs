import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mallPath,mallStop,mallDossier,mallVisitMemory,mallStops} from '../public/game/city-mall-wayfinding.mjs';
import {mallUnits,MALL_STATUS,mallNearUnit} from '../public/game/city-mall.mjs';
import {shoppingSites,shoppingRoom} from '../public/game/city-shopping.mjs';
import {insideBlocked,nearTerminal} from '../public/game/city-life.mjs';
import {buildings,parcels} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {shops,mountShopRoutes} from '../public/game/city-shop-routes.mjs';
const s=shoppingSites.find(q=>q.id==='stage-hall'),r=shoppingRoom(s,roomFor(buildings.find(b=>b.id===s.service),'hall')),cafe=mallUnits.find(u=>u.id==='GH-04');
test('one street destination, three nested valid walkable stops, no new services or parcels',()=>{
 assert.equal(shops.length,16);assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(shops.filter(q=>q.id==='stage-hall').length,1);assert.deepEqual(mallStops.map(q=>q.id),['GH-04','forum','GH-03']);assert(!mallStop('wallet'));
 for(const p of [r.entry,...mallUnits.map(q=>q.desk),r.terminal])for(const id of ['GH-04','forum','GH-03']){
  const path=mallPath(r,p,id);assert.deepEqual(path[0],p);assert.deepEqual(path.at(-1),id==='forum'?r.terminal:mallUnits.find(u=>u.id===id).desk);assert(path.length>=2&&path.length<=10);
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.15));for(let j=0;j<=n;j++)assert(!insideBlocked(r,a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,.65),id+' clearance');}
 }
 assert.equal(mallNearUnit(r,cafe.desk),cafe);assert(nearTerminal(r,r.terminal));assert.deepEqual(mallPath(r,{x:NaN,z:0},'forum'),[]);assert.deepEqual(mallPath(r,r.entry,'x'),[]);
});
test('dossier and resident welcome are purely session-local, same text for both guest modes; no rights',()=>{
 const m=mallVisitMemory(),other=mallVisitMemory();assert.match(m.greeting('GH-04'),/bienvenue/);assert(m.toggle('GH-04'));assert.match(m.greeting('GH-04'),/bon retour/);assert.match(other.greeting('GH-04'),/bienvenue/);assert(!other.has('GH-04'));assert(!m.toggle('invalid'));assert.equal(m.greeting('invalid'),'');assert(!m.toggle('GH-04'));assert(!m.has('GH-04'));
 const dossier=mallDossier(cafe);assert.match(dossier.title,/GH-04/);assert(dossier.status.includes(MALL_STATUS));assert.match(dossier.status,/Aucune réservation, location, priorité ou transaction/);assert.equal(mallDossier({id:'GH-04'}),null);
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');assert(source.includes('openMallUnit(mallUnits.find(u=>u.id===stop),true)'));assert(source.includes('const dossier=mallDossier(unit)'));assert(source.includes("mallVisitNotes.greeting(unit.id)"));assert(source.includes('mallNav.forEach'));
});
test('Carnet offers inline stops only for the gallery and forwards its selected mode, not a 17th destination',()=>{
 const nodes={};let mode='accessible';const calls=[];const mock=()=>({children:[],value:'',append(q){this.children.push(q);if(!this.value&&q.value)this.value=q.value;},addEventListener(){}});for(const id of ['cityShops','shopChoice','shopGuide','shopHint','mallStopGroup','mallStopChoice'])nodes[id]=mock();
 const prevDoc=globalThis.document,prevOption=globalThis.Option;globalThis.document={getElementById:id=>nodes[id],createElement:mock};globalThis.Option=function(text,value){Object.assign(this,{text,value})};
 try{const refresh=mountShopRoutes({position:()=>s.door,mode:()=>mode,guide:(shop,stop)=>calls.push([shop.id,stop])});nodes.shopChoice.value='stage-hall';refresh();assert(!nodes.mallStopGroup.hidden);assert.match(nodes.shopHint.textContent,/Dossier accessible/);nodes.shopGuide.onclick();assert.deepEqual(calls.pop(),['stage-hall','GH-04']);nodes.mallStopChoice.value='forum';mode='mall';refresh();assert.match(nodes.shopGuide.textContent,/chemin intérieur/);nodes.shopGuide.onclick();assert.deepEqual(calls.pop(),['stage-hall','forum']);mode='car';refresh();assert(nodes.shopGuide.disabled);nodes.shopGuide.onclick();assert.equal(calls.length,0);nodes.shopChoice.value='book-hall';mode='foot';refresh();assert(nodes.mallStopGroup.hidden);nodes.shopGuide.onclick();assert.deepEqual(calls.pop(),['book-hall',null]);}finally{globalThis.document=prevDoc;globalThis.Option=prevOption;}
});
