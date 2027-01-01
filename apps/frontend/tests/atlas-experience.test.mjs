import test from 'node:test';import assert from'node:assert/strict';
import{readExperience,availableDestinations,isPlannerSite}from'../public/game/heritage/world-atlas/adventure-entry.mjs';
test('default, query, session and invalid values fail safe',()=>{assert.equal(readExperience(),'exploration');assert.equal(readExperience('?experience=story'),'story');assert.equal(readExperience('', 'story'),'story');assert.equal(readExperience('?experience=constructor','story'),'exploration');assert.equal(readExperience('?experience=exploration','story'),'exploration')});
test('only actual gate booleans add conditional cards',()=>{const ids=x=>availableDestinations(x).map(r=>r.id);assert.deepEqual(ids({}),['gavrinis','locmariaquer','giza']);assert.deepEqual(ids({bucegi:true}),['gavrinis','locmariaquer','giza','bucegi']);assert.deepEqual(ids({bucegi:true,sacsay:true}),['gavrinis','locmariaquer','giza','bucegi','sacsayhuaman']);assert.deepEqual(ids({bucegi:'true',sacsay:1}),ids({}))});
test('stable public site IDs only, no arbitrary story route',()=>{assert.equal(isPlannerSite('giza'),true);for(const x of ['constructor','scene-01','https://evil','teotihuacan',null,{},''])assert.equal(isPlannerSite(x),false)});

import {documentaryVisits} from '../public/game/heritage/world-atlas/adventure-entry.mjs';
import * as teo from '../heritage-previews/teo-survey/documentary-route.mjs';
import * as sacsay from '../heritage-previews/sacsay-survey/documentary-route.mjs';

test('documentary shortcuts preserve the atlas language without entering a mission', () => {
 const atlas = 'https://xartists.art/game/heritage/world-atlas/';
 for (const lang of ['fr','en','es','de','ru','uk','zh','ar']) {
  const {heading,viewer,links} = documentaryVisits(lang);
  assert.ok(heading);
  assert.equal(links.length,2);
  assert.equal(viewer,lang === 'fr' ? 'fr' : 'en');
  for (const [index,route] of [teo,sacsay].entries()) {
   const url = new URL(links[index].href,atlas);
   assert.equal(route.documentaryEntryMode(url),'public-documentary');
   assert.equal(route.documentaryLocale(url.search),viewer);
   assert.equal(url.searchParams.has('mode'),false);
   const back = new URL(route.atlasReturnURL(url.search),url);
   assert.equal(back.origin + back.pathname,atlas);
   assert.equal(back.searchParams.get('lang'),lang);
   assert.equal(back.searchParams.get('site'),index === 1 ? 'sacsayhuaman' : null);
  }
 }
 assert.deepEqual(documentaryVisits('constructor'),documentaryVisits('fr'));
});
