import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {localizedPlaceInfo,localizedPurpose,localizedHallTitle,moduleLocaleLabels,MODULE_LOCALES} from '../public/game/city-module-locales.mjs';
import {CANONICAL,REVIEWED_ON} from '../public/game/city-module-translations.mjs';
const root=process.env.MODULE_LOCALE_CANONICAL_ROOT||fileURLToPath(new URL('../',import.meta.url));
const places=JSON.parse(readFileSync(join(root,'public/game/place-information.json'),'utf8'));
const {HALL_TITLES}=await import(pathToFileURL(join(root,'public/game/city-room-titles.mjs')));
const raw=readFileSync(join(root,'src/experience/modulePurpose.ts'),'utf8');
const purposes=Object.fromEntries(raw.split('\n').map(l=>l.match(/^\s*'?([a-z-]+)'?:\[(.*)\],/)).filter(Boolean).map(m=>[m[1],Array.from(m[2].matchAll(/'([^']*)'/g),x=>x[1])]));
function info(id){const p=places.places[id];return {...p,reviewedOn:places.reviewedOn,source:places.sources[p.source]}}
test('all 48 modules plus clinic, no obsolete primary source, unchanged source URLs',()=>{
 assert.equal(Object.keys(places.places).length,49);assert.equal(Object.keys(purposes).length,48);assert.equal(Object.keys(HALL_TITLES).length,48);
 assert.equal(places.reviewedOn,REVIEWED_ON);assert.deepEqual(Object.keys(CANONICAL).sort(),Object.keys(places.places).sort());
 for(const id of Object.keys(places.places)){
  assert.deepEqual(CANONICAL[id].info,places.places[id]);assert.deepEqual(CANONICAL[id].source,places.sources[places.places[id].source]);
  assert.deepEqual(CANONICAL[id].purpose,purposes[id]??null);assert.equal(CANONICAL[id].hall,HALL_TITLES[id]??null);
 }
});
for(const lang of MODULE_LOCALES)test(lang+' all 49 editorial entries and 48 purposes, warnings and halls',()=>{
 for(const id of Object.keys(places.places)){
  const original=info(id),i=localizedPlaceInfo(original,id,lang);
  assert.equal(i.locale,lang);assert.ok(i.title.trim());assert.ok(i.text.trim());assert.deepEqual(i.source,original.source);
  if(lang==='fr'||lang==='en'){assert.equal(i.title,original[lang==='fr'?'titleFr':'titleEn']);assert.equal(i.text,original[lang])}
  if(id==='recovery-clinic')continue;
  const p=localizedPurpose(purposes[id],id,lang),h=localizedHallTitle(HALL_TITLES[id],id,lang);
  assert.equal(p.locale,lang);assert.equal(h.locale,lang);assert.ok(p.purpose.trim()&&p.warning.trim()&&h.title.trim());
  if(lang==='fr'){assert.deepEqual([p.purpose,p.warning],purposes[id].slice(0,2));assert.equal(h.title,HALL_TITLES[id])}
  if(lang==='en')assert.deepEqual([p.purpose,p.warning],purposes[id].slice(2));
 }
 assert.ok(Object.values(moduleLocaleLabels(lang)).every(x=>x.trim()));
});
test('stale editorial or source falls back without old claim',()=>{
 for(const mutated of [{...info('trading'),reviewedOn:'2026-12-30'},{...info('trading'),en:'Updated boundary'},{...info('trading'),source:{name:'Updated',url:'https://example.com'}}]){
  const v=localizedPlaceInfo(mutated,'trading','es');assert.equal(v.locale,'en');assert.equal(v.text,mutated.en);assert.deepEqual(v.source,mutated.source);
 }
});
test('updated purpose or hall does not show obsolete translation',()=>{
 const p=[...purposes.trading];p[3]='Current canonical boundary';assert.equal(localizedPurpose(p,'trading','zh').warning,p[3]);
 assert.deepEqual(localizedHallTitle('Nouvel accueil','trading','ar'),{title:'Nouvel accueil',locale:'fr'});
});
test('unknown locale, region and prototype-safe IDs',()=>{
 assert.equal(localizedPlaceInfo(info('trading'),'trading','ar-EG').locale,'ar');
 assert.equal(localizedPlaceInfo(info('trading'),'trading','it').locale,'en');
 assert.equal(localizedPlaceInfo(info('trading'),'__proto__','es').locale,'en');
 assert.equal(localizedPlaceInfo(null,'trading','es'),null);
 assert.equal(localizedPurpose(undefined,'trading','es'),null);
});
