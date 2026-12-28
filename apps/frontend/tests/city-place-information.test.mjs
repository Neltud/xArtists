import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,gardenShops} from '../public/game/city-map.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import {clinicBuilding} from '../public/game/city-recovery.mjs';
import {signPixels} from '../public/game/city-retail.mjs';
import {entrySign} from '../public/game/city-entry.mjs';
import {localizedPlaceInfo,moduleLocaleLabels} from '../public/game/city-module-locales.mjs';
import {validatePlaceCatalog,loadPlaceCatalog,placeInformation,setPlaceInfoCard,addPlacePlaque,placePlaqueLabel} from '../public/game/city-place-info.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(read('public/game/place-information.json'));
test('every canonical module, community building, retail destination and recovery room has a distinct sourced entry',()=>{
 assert.ok(validatePlaceCatalog(data));
 assert.equal(buildings.length,48);
 for(const b of [...buildings,clinicBuilding])assert.ok(placeInformation(data,b.id),b.id);
 for(const shop of [...shoppingSites,...gardenShops])assert.ok(placeInformation(data,shop.service),shop.name);
 const ids=[...read('src/experience/modules.ts').matchAll(/module\('([^']+)'/g)].map(m=>m[1]);
 assert.equal(ids.length,45);
 for(const id of ids)assert.ok(placeInformation(data,id),id);
 assert.equal(new Set(buildings.map(b=>placeInformation(data,b.id).fr)).size,48);
 assert.equal(placeInformation(data,'toString'),null);
});
test('catalog rejects unsafe links and missing citations, and fails closed if unavailable',async()=>{
 const changed=structuredClone(data);changed.sources.inpi.url='javascript:alert(1)';
 assert.equal(validatePlaceCatalog(changed),null);
 const missing=structuredClone(data);delete missing.sources.inpi;
 assert.equal(validatePlaceCatalog(missing),null);
 assert.equal(await loadPlaceCatalog(async()=>({ok:false})),null);
 assert.equal(await loadPlaceCatalog(async()=>({ok:true,text:async()=>'<html>'})),null);
 assert.deepEqual(await loadPlaceCatalog(async()=>({ok:true,text:async()=>JSON.stringify(data)})),data);
});
test('context card updates text and source on each place change, and hides unknown information',()=>{
 const nodes=new Map();
 const card={dataset:{},attrs:{},hidden:true,setAttribute(k,v){this.attrs[k]=v},querySelector(q){if(!nodes.has(q))nodes.set(q,{});return nodes.get(q)}};
 setPlaceInfoCard(card,data,'museum','Musée');
 assert.equal(card.hidden,false);
 assert.equal(nodes.get('[data-info-text]').textContent,data.places.museum.fr);
 assert.equal(nodes.get('[data-info-source]').href,data.sources.xartists.url);
 setPlaceInfoCard(card,data,'daily','Rédaction');
 assert.equal(nodes.get('[data-info-source]').href,data.sources.gdelt.url);
 setPlaceInfoCard(card,data,'daily','Rédaction','ar');const translated=localizedPlaceInfo(placeInformation(data,'daily'),'daily','ar');assert.equal(nodes.get('[data-info-text]').textContent,translated.text);assert.equal(nodes.get('[data-info-text]').lang,translated.locale);assert.equal(nodes.get('[data-info-text]').dir,translated.locale==='ar'?'rtl':'ltr');assert.equal(nodes.get('[data-info-source]').href,data.sources.gdelt.url);assert.equal(card.attrs['aria-label'],moduleLocaleLabels('ar').context);
 setPlaceInfoCard(card,data,'missing');assert.equal(card.hidden,true);
});
test('every building plaque emits finite non-solid geometry and the INFO glyph includes F',()=>{
 assert.ok(signPixels('F').pixels.length>0);
 const labels=buildings.map(placePlaqueLabel);assert.equal(new Set(labels).size,48);
 for(const label of labels){assert(label.length<=8);for(const char of label.replaceAll(' ',''))assert(signPixels(char).pixels.length>0,'unreadable '+char+' in '+label)}
 let boxes=0,quads=0;
 const mesh={box(...args){assert.ok(args.slice(0,6).every(Number.isFinite));boxes++},quad(...args){assert.ok(args.slice(0,4).flat().every(Number.isFinite));quads++}};
 for(const b of [...buildings,...shoppingSites]){const before=boxes;addPlacePlaque(mesh,b,c=>c,signPixels);assert.equal(boxes-before,b.id==='ads'?17:3,b.id);}
 assert.equal(boxes,(48+shoppingSites.length)*3+14);assert.ok(quads>48);
 const b=buildings[0];assert.equal(entrySign([b],null,b.door,[b.x,2,b.door.z+3],()=>false).id,b.id);
});
test('module pages, accessible panel and world sign consume the same source catalogue',()=>{
 const city=read('public/game/city.mjs'),html=read('public/game/index.html'),pages=read('src/experience/Pages.tsx');
 assert.match(city,/addPlacePlaque\(m,b/);assert.match(city,/placeInformation\(placeCatalog,sign.id/);
 assert.match(city,/setPlaceInfoCard\(plaque/);assert.match(html,/id="placeInfo"/);assert.match(html,/id="portalPlaceInfo"/);
 assert.equal((pages.match(/<ContextInformation id=\{m.id\}/g)||[]).length,2);
 assert.match(read('src/experience/ContextInformation.tsx'),/\/game\/city-place-info\.mjs/);
});

test('Native MultiversX modules use official network sources and distinguish protocol staking from farming',()=>{
 const data=validatePlaceCatalog(JSON.parse(read('public/game/place-information.json')));assert(data);
 for(const id of ['auction','nft-factory','staking','hatom','burnify','dao','wallet']){const p=placeInformation(data,id);assert(p.source.url.startsWith('https://docs.multiversx.com/'));assert(!/ethereum|erc-721/i.test([p.titleFr,p.titleEn,p.fr,p.en,p.source.name].join(' ')))}
 const stake=data.places.staking;assert.match(stake.fr,/EGLD.*farming TRO\/EGLD/);assert.match(stake.en,/EGLD.*farming is separate/);
});

test('la galerie et le musée utilisent le guide xArtists sans affiliation externe',()=>{ for(const id of ['museum','academy','collective-gallery'])assert.equal(data.places[id].source,'xartists'); assert.equal(data.sources.xartists.url,'https://xartists.art/game/'); assert.doesNotMatch(JSON.stringify(data),/unesco/i); });
