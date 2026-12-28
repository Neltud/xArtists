import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {moduleGuidance} from '../public/game/city-module-guidance.mjs';
import {moduleTarget,localActivityTarget,hasGalleryWorkshop} from '../public/game/module-host.mjs';
import {validatePlaceCatalog,placeInformation} from '../public/game/city-place-info.mjs';
const source=readFileSync(new URL('../src/experience/modulePurpose.ts',import.meta.url),'utf8');
// This file is a literal editorial catalogue. Evaluate only the exact
// object expression (no application code, React or network invoked).
const start=source.indexOf('{',source.indexOf(' = ')),end=source.indexOf('\n}',start);
const catalogue=new Function('return ('+source.slice(start,end+2)+')')();
const raw=JSON.parse(readFileSync(new URL('../public/game/place-information.json',import.meta.url),'utf8'));
test('all 48 actual spatial locations have an explicit bilingual editorial purpose, not inherited copy',()=>{
 assert.equal(buildings.length,48);assert.equal(Object.keys(catalogue).length,48);
 for(const b of buildings){
  assert(Object.hasOwn(catalogue,b.id),b.id);const r=moduleGuidance(buildings,b.id,catalogue),t=moduleTarget(buildings,b.id);
  assert(r?.editorial&&t,b.id);assert.equal(r.action,catalogue[b.id][0]);assert.equal(r.limit,catalogue[b.id][1]);assert.equal(r.immersive,t.immersive);assert.equal(r.classic,t.classic);
  assert(catalogue[b.id].length===4&&catalogue[b.id].every(x=>typeof x==='string'&&x.trim()&&x.length<=200));
 }
 assert.notEqual(catalogue['civic-hall'][0],catalogue.guide[0]);assert.notEqual(catalogue['collective-gallery'][0],catalogue.museum[0]);assert.notEqual(catalogue['makers-house'][0],catalogue['gallery-builder'][0]);
 assert.equal(moduleTarget(buildings,'civic-hall').id,'guide');assert.equal(moduleTarget(buildings,'collective-gallery').id,'museum');assert.equal(moduleTarget(buildings,'makers-house').id,'gallery-builder');
 assert(hasGalleryWorkshop('collective-gallery'));assert(localActivityTarget('architecture',['makers-house']));assert(!localActivityTarget('architecture',[]));
});
test('editorial labels explicitly distinguish paper, observations and local activities from operations',()=>{
 assert.match(catalogue.payments[0],/paper/);assert.match(catalogue.payments[1],/preuve de règlement/);
 assert.match(catalogue.liquidity[1],/relevé EGLD.*ni une cotation/);assert.match(catalogue.status[1],/ne prouve pas/);
 assert.match(catalogue.venues[1],/aucune|n’active/);
 for(const id of ['trading','staking','liquidity','burnify','hatom','sale','payments'])assert(catalogue[id][1].length>15);
});
test('shared gallery copy states actual visit limits; source metadata remains valid',()=>{
 const c=validatePlaceCatalog(raw);assert(c);const row=placeInformation(c,'collective-gallery');assert(row);assert.match(row.fr,/ne publie pas une œuvre/);assert.match(row.fr,/transfère aucun droit/);assert.match(row.en,/neither publishes/);
 for(const b of buildings)assert(placeInformation(c,b.id),b.id);
});
