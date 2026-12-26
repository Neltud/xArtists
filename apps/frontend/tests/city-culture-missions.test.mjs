import test from 'node:test';
import assert from 'node:assert/strict';
import {culturalMissions} from '../public/game/city-culture-missions.mjs';
import {learningRoutes} from '../public/game/city-orientation.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {quests,freshProgress,readProgress,visit,answer,xp,journeyStatus} from '../public/game/city-life.mjs';
import {freshTreasure,earnKey,claimChest} from '../public/game/city-treasure.mjs';

const ids=buildings.map(({id})=>id);
const route=learningRoutes.find(({id})=>id==='culture-generale');
test('seven sourced local missions each have a real building, distinct question, explanation and clues',()=>{
 const verified=new Set(['asia.si.edu','www.metmuseum.org','pontdugard.fr','www.loc.gov','www.britishmuseum.org','www.nasa.gov']);
 assert.deepEqual(new Set(route.stops),new Set(Object.keys(culturalMissions)));assert.equal(route.stops.length,7);
 const cards=Object.values(culturalMissions);
 assert.equal(new Set(cards.map(q=>q.question)).size,7);
 assert.deepEqual(new Set(cards.map(q=>q.theme)),new Set(['Arts','Techniques','Civilisations']));
 for(const [id,q] of Object.entries(culturalMissions)){
  assert(ids.includes(id)); assert.equal(quests[id],q);
  assert(q.clue.length>24&&q.explanation.length>60&&q.answers[q.correct]);
  assert.equal(new Set(q.answers).size,3);
  const u=new URL(q.source.href);assert.equal(u.protocol,'https:');assert(verified.has(u.hostname));
 }
});
test('new guest route advances only at visited and solved terminals; reload does not duplicate local XP',()=>{
 const p=freshProgress();
 for(let i=0;i<route.stops.length;i++){
  const id=route.stops[i],q=quests[id];
  assert.equal(journeyStatus(route,p).next,id);assert(!answer(p,id,q.correct));
  visit(p,id,ids);assert(!answer(p,id,(q.correct+1)%3));
  assert(answer(p,id,q.correct));assert.equal(xp(p),(i+1)*110);
  assert(answer(p,id,q.correct));assert.equal(xp(p),(i+1)*110);
 }
 assert.deepEqual(journeyStatus(route,p),{next:null,done:7,total:7});
 assert.deepEqual(readProgress(JSON.stringify(p),ids),p);
 assert.equal(readProgress(JSON.stringify({visited:['studio'],solved:['studio']}),ids).solved[0],'studio');
});
test('the existing same-ID puzzle key and chest can still be earned only once',()=>{
 const t=freshTreasure(),q=quests.studio;
 assert(!claimChest(t,'studio'));assert(!earnKey(t,'studio',q,(q.correct+1)%3));
 assert(earnKey(t,'studio',q,q.correct));assert(!earnKey(t,'studio',q,q.correct));
 assert(claimChest(t,'studio'));assert(!claimChest(t,'studio'));
});

test('les missions excluent les affiliations non autorisées',()=>assert.doesNotMatch(JSON.stringify(culturalMissions),/unesco/i));
