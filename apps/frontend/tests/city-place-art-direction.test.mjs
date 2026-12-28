import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {artDirection,PLACE_ART_DIRECTION,BESPOKE_EXTERIORS} from '../public/game/city-place-art-direction.mjs';
import {facadeIdentity,signatureBuilding} from '../public/game/city-signature.mjs';
import {interiorFinishProfile,ceilingLightFixtures} from '../public/game/city-interior-finishes.mjs';
import {packArchitecturalLights} from '../public/game/city-architectural-light.mjs';
import {neighborhoodResidents,neighborhoodDialogue} from '../public/game/city-neighborhood-population.mjs';
import {academyResident} from '../public/game/city-academy-npcs.mjs';
import {moduleTopic,MODULE_LOCALES} from '../public/game/city-module-locales.mjs';
import {localizedResidentStory} from '../public/game/city-dialogue-locale.mjs';
test('each canonical place has an authored material direction; actual generic façade palette remains distinct and emissive',()=>{
 assert.deepEqual(Object.keys(PLACE_ART_DIRECTION).sort(),buildings.map(b=>b.id).sort());
 assert.equal(new Set(Object.values(PLACE_ART_DIRECTION).map(p=>p.concept)).size,48);
 assert.equal(artDirection('__proto__'),null);
 const colors=new Set(),lamps=new Set();let faces=0;
 for(const b of buildings){const p=artDirection(b.id),g=signatureBuilding(b);assert(p);assert(Object.isFrozen(p));
  for(const field of ['stone','trim','lamp'])assert(p[field].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert(facadeIdentity(b).stone.every(Number.isFinite));
  if(!BESPOKE_EXTERIORS.includes(b.id)){assert.deepEqual(g.materials[5].color,p.lamp);assert.equal(g.materials[5].kind,'light');colors.add(g.materials[0].color.join(','));lamps.add(p.lamp.join(','));}
  faces+=g.parts.reduce((n,part)=>n+part.i.length/3,0);
 }
 assert.equal(colors.size,42);assert.equal(lamps.size,42);assert(faces<74500);
});
test('all interior profiles retain their room plans and four-source GPU light ceiling',()=>{
 let rooms=0;const actual=new Set();
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z),p=interiorFinishProfile(r,b);
  rooms++;for(const k of ['floor','ceiling','trim','lamp'])assert(p[k].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  if(z==='hall')actual.add(JSON.stringify([p.floor,p.trim,p.lamp]));
  const fixtures=ceilingLightFixtures(r,b);assert(fixtures.every(f=>[f.x,f.y,f.z,f.power].every(Number.isFinite)));
  const pack=packArchitecturalLights(r,r.entry);assert.equal(pack.length,16);assert(pack.every(Number.isFinite));
 }
 assert.equal(rooms,146);assert(actual.size>=43);
});
test('47 existing local specialists and five Sfumato educators cover all 48 buildings, with eight-language editorial subjects',()=>{
 const people=neighborhoodResidents(0),places=new Set(),specialists=people.filter(p=>neighborhoodDialogue(p).specialty);
 assert.equal(specialists.length,47);
 for(const p of specialists){const story=neighborhoodDialogue(p);assert.equal(story.destination,p.place);assert.equal(story.specialty,p.place);places.add(p.place);
  for(const lang of MODULE_LOCALES){const topic=moduleTopic(p.place,lang),translated=localizedResidentStory(story,p,buildings,lang);assert.equal(topic.locale,lang);assert.equal(translated.role.language,lang);assert(translated.role.text.endsWith(' · '+topic.title));assert.equal(translated.text.language,lang);assert.equal(translated.canonical.destination,p.place);}
 }
 const educators=people.filter(academyResident);assert.equal(educators.length,5);for(const p of educators)places.add(p.place);
 assert.deepEqual([...places].sort(),buildings.map(b=>b.id).sort());assert.equal(people.length,240);
});
