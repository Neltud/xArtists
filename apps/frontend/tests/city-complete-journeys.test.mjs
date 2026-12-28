import test from 'node:test';
import assert from 'node:assert/strict';
import {journeys} from '../public/game/city-journeys.mjs';
import {culturalMissions} from '../public/game/city-culture-missions.mjs';
import {learningRoutes,completeLearningRoutes,allLearningRoutes,routeFromPage,journeyStepState,initialJourneyStop} from '../public/game/city-orientation.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {quests,freshProgress,journeyStatus} from '../public/game/city-life.mjs';
import {pageJourneyLinks} from '../public/game/city-page-journeys.mjs';
test('six introductory paths retain all five original routes and the new seven-stop culture route; nine canonical journeys cover all 48 buildings',()=>{
 const original=[
  ['collectionneur',['museum','maison','editions','venues']],
  ['artiste',['studio','world-rights','gallery-builder','collective-gallery']],
  ['crypto',['wallet','nft-factory','dao']],
  ['tech',['twin','lab','lia']],
  ['finance',['analytics','simulation','daily']],
 ];
 const cultureStops=['tours','history','editions','studio','academy','gallery-builder','command'];
 const cultureSources={
  tours:'https://asia.si.edu/glossary/silk-road/',
  history:'https://www.britishmuseum.org/sites/default/files/2024-06/Museum_explorers_Ancient_Egypt.pdf#page=9',
  editions:'https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html',
  studio:'https://www.metmuseum.org/art/collection/search/286656',
  academy:'https://www.metmuseum.org/essays/geometric-patterns-in-islamic-art',
  'gallery-builder':'https://pontdugard.fr/fr/decouvrir/histoire',
  command:'https://www.nasa.gov/missions/apollo/apollo-11-mission-overview/',
 };
 assert.equal(learningRoutes.length,6);
 assert.deepEqual(learningRoutes.map(j=>[j.id,j.stops]),[...original,['culture-generale',cultureStops]]);
 const culture=learningRoutes.find(j=>j.id==='culture-generale');
 assert.equal(culture.title,'Arts, techniques et civilisations');assert.equal(culture.stops.length,7);
 assert.deepEqual(new Set(Object.keys(culturalMissions)),new Set(cultureStops));
 for(const id of cultureStops){
  assert.equal(quests[id],culturalMissions[id],id+' quiz');
  assert.equal(quests[id].source.href,cultureSources[id],id+' source');
 }
 const canonicalIds=['artiste','collectionneur','recherche','civique','media','finance','services','tech','community'];
 assert.deepEqual(journeys.map(j=>j.id),canonicalIds);
 assert.equal(completeLearningRoutes.length,9);
 assert.deepEqual(completeLearningRoutes.map(j=>j.id),canonicalIds.map(id=>'parcours-'+id));
 assert.equal(allLearningRoutes.length,16);assert.equal(new Set(allLearningRoutes.map(j=>j.id)).size,16);assert.equal(allLearningRoutes[0].id,'chroniques-xartists');
 assert.equal(buildings.length,48);assert.equal(new Set(buildings.map(b=>b.id)).size,48);
 assert.deepEqual(new Set(completeLearningRoutes.flatMap(j=>j.stops)),new Set(buildings.map(b=>b.id)));
 for(const complete of completeLearningRoutes){const canonical=journeys.find(j=>'parcours-'+j.id===complete.id);assert.deepEqual(complete.stops,canonical.stops);for(const id of complete.stops)assert(Object.hasOwn(quests,id),id);assert.equal(journeyStatus(complete,freshProgress()).done,0)}
});
test('page route links keep the same selected route and only valid member place IDs',()=>{
 for(const b of buildings){const g=pageJourneyLinks(b.serviceId||b.id,b.id);for(const j of g.routes){const link=new URL((j.next||j.first).gameHref,'https://xartists.art');assert.equal(link.searchParams.get('journey'),'parcours-'+j.id);assert(routeFromPage(link.searchParams.get('journey'),link.searchParams.get('place')));assert.equal(link.origin,'https://xartists.art')}}
 assert.equal(routeFromPage('parcours-artiste','wallet'),null);assert.equal(routeFromPage('artiste','studio'),null);assert.equal(routeFromPage('//evil.invalid','studio'),null);
});
test('journey steps label real visited and solved state, not permission or simulated completion',()=>{
 const r=completeLearningRoutes.find(j=>j.id==='parcours-artiste'),p=freshProgress(),before=JSON.stringify(p);
 assert(journeyStepState(r,p).every(s=>s.status==='undiscovered'));assert.equal(JSON.stringify(p),before);p.visited.push('studio','world-rights');p.solved.push('studio');
 assert.deepEqual(journeyStepState(r,p).slice(0,3).map(s=>s.status),['solved','visited','undiscovered']);assert.equal(journeyStatus(r,p).done,1);
});

test('returning player resumes the journey, respecting an explicit linked stop and rejecting unrelated places',()=>{
 const p=freshProgress(),id='parcours-artiste';assert.equal(initialJourneyStop(id,p),'studio');assert.equal(initialJourneyStop(id,p,'world-rights'),'world-rights');
 p.visited.push('world-rights');assert.equal(initialJourneyStop(id,p,'world-rights'),'world-rights');p.solved.push('world-rights');
 assert.equal(initialJourneyStop(id,p,'world-rights'),'studio');assert.equal(initialJourneyStop(id,p,'wallet'),'studio');
 assert.equal(initialJourneyStop('bad',p,'world-rights'),null);
 for(const stop of completeLearningRoutes.find(r=>r.id===id).stops)p.solved.push(stop);
 assert.equal(initialJourneyStop(id,p),null);
});
test('alternate physical locations never create an unrelated journey parameter',()=>{
 for(const b of buildings){const g=pageJourneyLinks(b.serviceId||b.id,b.id);for(const alt of g.alternatives){const u=new URL(alt.gameHref,'https://xartists.art');assert.equal(u.searchParams.get('place'),alt.id);assert.equal(u.searchParams.has('journey'),false)}}
});
