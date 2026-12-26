import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {neighborhoodResidents,PERMANENT_RESIDENTS} from '../public/game/city-neighborhood-population.mjs';
import {academyResident,beginAcademyDialogue,studyAcademyTopic,answerAcademyTopic,readAcademyMemory} from '../public/game/city-academy-npcs.mjs';
import {genesisRoster} from '../public/game/city-genesis-npc.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';
import {validatePlaceCatalog} from '../public/game/city-place-info.mjs';
import {createStreetCrowd} from '../public/game/city-crowd.mjs';
const catalog=validatePlaceCatalog(JSON.parse(readFileSync(new URL('../public/game/place-information.json',import.meta.url),'utf8')));
assert(catalog);
const academy=buildings.find(b=>b.id==='academy');
const residents=t=>neighborhoodResidents(t,academy,20).filter(p=>p.place==='academy');
test('Academy pilot retains exactly five authored residents, all original portraits, and unchanged 288-city population',()=>{
 const rows=neighborhoodResidents(0);assert.equal(rows.length,240);assert.equal(PERMANENT_RESIDENTS,288);
 assert.equal(rows.filter(academyResident).length,5);
 const pilot=residents(0);assert.deepEqual(pilot.map(p=>p.id),['local-80','local-81','local-82','local-83','local-84']);
 assert.equal(new Set(pilot.map(p=>genesisRoster(p.id).index)).size,5);
 assert.equal(new Set(pilot.map(p=>academyResident(p).role)).size,5);
 assert(!academyResident(rows.find(p=>p.place==='museum')));
});
test('Daily routines span full world-clock cycle, are continuous, collision-safe, and include reciprocal meetings and real pauses',()=>{
 const stages=new Map(),paired=new Set();let old=null,stopped=0;
 for(let t=-35;t<=205;t+=.25){
  const next=residents(t);assert.equal(next.length,5);
  for(const [i,p] of next.entries()){
   assert(!blocked(p.x,p.z,.44));assert(p.speed>=0&&p.speed<.60);
   if(old){assert.equal(p.id,old[i].id);assert(Math.hypot(p.x-old[i].x,p.z-old[i].z)<.155);}
   const seen=stages.get(p.id)||new Set();seen.add(p.routine);stages.set(p.id,seen);
   if(!p.moving)stopped++;
   if(p.meeting){
    const partner=next.find(q=>q.id===p.partner);assert.equal(partner.partner,p.id);
    assert(p.gesture!==partner.gesture,'one speaks and the other listens');assert(p.gesture==='listen'||p.gesture==='talk');
    assert(Math.abs(Math.hypot(p.x-partner.x,p.z-partner.z)-1.2)<.10);
    paired.add(p.id);
   }
  }old=next;
 }
 assert.equal(paired.size,4);assert(stopped>100);
 assert([...stages.values()].every(s=>s.size===6));
 const people=residents(15),crowd=createStreetCrowd();const a=crowd.sample(15,people,{blocked}),b=crowd.sample(15.05,residents(15.05),{blocked});
 assert.equal(a.length,5);assert.equal(b.length,5);assert(b.every(p=>!blocked(p.x,p.z,.4)));
 assert.deepEqual(residents(123),residents(123));
});
test('Eleven source-grounded lessons provide safe multi-turn feedback, canonical destinations and correct memory on reload',()=>{
 const rows=residents(15),allTopics=new Set();let memory=null;
 const expectedAnswers={academy:0,museum:1,tours:2,rwa:0,twin:1,lab:2,'world-rights':0,'gallery-builder':1,'nft-factory':2,wallet:0,tro:1};
 for(const p of rows){
  const start=beginAcademyDialogue(p,{visited:['academy'],solved:['academy']},memory,catalog);
  assert(start.text.includes('accompli la mission'));assert(start.available);assert(!('order' in start));
  memory=start.memory;assert.equal(memory[p.id].visits,1);
  for(const q of start.topics){
   allTopics.add(q.id);
   assert.equal(answerAcademyTopic(p,q.id,0,memory,catalog),null,'must study before quiz');
   assert.equal(studyAcademyTopic(p,'invalid',memory,catalog),null);
   const lesson=studyAcademyTopic(p,q.id,memory,catalog);memory=lesson.memory;
   assert.equal(lesson.fact,catalog.places[q.id].fr);assert.equal(lesson.source.url,catalog.sources[catalog.places[q.id].source].url);
   assert.equal(lesson.reviewedOn,catalog.reviewedOn);assert(buildings.some(b=>b.id===lesson.destination));
   assert(lesson.answers.length===3&&lesson.question.length>10);
   const wrong=answerAcademyTopic(p,q.id,(expectedAnswers[q.id]+1)%3,memory,catalog);
   assert.equal(wrong.correct,false);assert(!wrong.memory[p.id].mastered.includes(q.id));
   const right=answerAcademyTopic(p,q.id,expectedAnswers[q.id],wrong.memory,catalog);assert(right.correct);
   memory=readAcademyMemory(JSON.stringify(right.memory));assert(memory[p.id].mastered.includes(q.id));
   assert.equal(answerAcademyTopic(p,q.id,99,memory,catalog),null);
   for(const forbidden of ['price','order','permissions','transaction','claim'])assert(!(forbidden in right));
  }
  const again=beginAcademyDialogue(p,{},memory,catalog);assert(again.text.includes('réussi'));assert(again.topics.every(t=>t.mastered));memory=again.memory;
 }
 assert.equal(allTopics.size,11);assert.equal(Object.keys(memory).length,5);assert(Object.values(memory).every(m=>m.visits===2));
});
test('Unreviewed or missing source is unavailable and memory accepts only bounded academy fields and known topics',()=>{
 const p=residents(0)[0],first=beginAcademyDialogue(p,{},null,null);
 assert(!first.available);assert.equal(first.topics.length,0);assert.equal(studyAcademyTopic(p,'academy',first.memory,null),null);
 const corrupt=structuredClone(catalog);corrupt.sources.xartists.url='javascript:alert(1)';
 assert(!beginAcademyDialogue(p,{},null,corrupt).available);
 const memory=readAcademyMemory('{"local-80":{"visits":999,"seen":["academy","wallet","academy"],"mastered":["academy","wallet"],"playerText":"private"},"local-79":{"visits":1},"__proto__":{"visits":1}}');
 assert.equal(Object.getPrototypeOf(memory),null);assert.deepEqual(Object.keys(memory),['local-80']);
 assert.deepEqual(memory['local-80'],{visits:99,seen:['academy'],mastered:['academy']});
 assert.deepEqual(Object.keys(readAcademyMemory('x'.repeat(9000))),[]);
 assert.equal(beginAcademyDialogue({id:'local-80',place:'museum',localResident:true},{},memory,catalog),null);
});
