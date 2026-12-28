import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {freshProgress,visit,answer,xp,quests,readProgress,journeyStatus} from '../public/game/city-life.mjs';
import {allLearningRoutes,initialJourneyStop} from '../public/game/city-orientation.mjs';
import {NARRATIVE_ID,narrativeMissions,narrativeRoute,narrativeStatus,narrativeInitialChoice} from '../public/game/city-narrative.mjs';
const ids=buildings.map(b=>b.id),validRoutes=allLearningRoutes.map(j=>j.id);
test('48 actual canonical hall quizzes, ordered six chapters and unique authored reasons',()=>{
 assert.equal(narrativeMissions.length,48);assert.deepEqual([...narrativeRoute.stops].sort(),[...ids].sort());assert.equal(new Set(narrativeMissions.map(m=>m.reason)).size,48);
 for(let i=0;i<48;i++){const m=narrativeMissions[i],b=buildings.find(b=>b.id===m.id);assert.equal(m.index,i+1);assert.equal(m.chapterIndex,Math.floor(i/8)+1);assert(m.title.length&&m.reason.length&&m.intro.length);assert.equal(roomFor(b,'hall').quest?.title,quests[m.id].title);}
 assert.equal(allLearningRoutes.find(j=>j.id===NARRATIVE_ID),narrativeRoute);
});
test('new guest receives first mission, existing guests and free choice remain intact',()=>{
 assert.equal(narrativeInitialChoice({validRoutes}),NARRATIVE_ID);assert.equal(narrativeInitialChoice({validRoutes,seen:true}),null);
 assert.equal(narrativeInitialChoice({validRoutes,stored:'artiste',seen:true}),'artiste');assert.equal(narrativeInitialChoice({validRoutes,stored:NARRATIVE_ID,seen:true}),NARRATIVE_ID);
 assert.equal(narrativeInitialChoice({validRoutes,embedded:true}),null);assert.equal(narrativeInitialChoice({validRoutes,explicitPlace:true}),null);
 assert.equal(narrativeInitialChoice({validRoutes,progress:{visited:['guide'],solved:[]}}),null);
});
test('actual quiz controls all 48 ordered advances; visit/wrong answer never grants XP for a mission',()=>{
 const p=freshProgress();
 for(const m of narrativeMissions){
  const before=xp(p);assert.equal(narrativeStatus(p).next.id,m.id);assert.equal(initialJourneyStop(NARRATIVE_ID,p),m.id);
  assert(!answer(p,m.id,quests[m.id].correct));visit(p,m.id,ids);assert.equal(narrativeStatus(p).next.id,m.id);
  assert.equal(xp(p),before+10);assert(!answer(p,m.id,(quests[m.id].correct+1)%quests[m.id].answers.length));assert.equal(xp(p),before+10);
  assert(answer(p,m.id,quests[m.id].correct));assert.equal(xp(p),before+110);assert.equal(narrativeStatus(p).done,m.index);
  assert(answer(p,m.id,quests[m.id].correct));assert.equal(xp(p),before+110);
 }
 assert.equal(narrativeStatus(p).next,null);assert.equal(journeyStatus(narrativeRoute,p).done,48);assert.equal(xp(p),5280);
 assert.deepEqual(readProgress(JSON.stringify(p),ids),p);
});
test('free exploration can complete future quizzes without falsely skipping current objective or removing earned XP',()=>{
 const p=freshProgress(),future=narrativeMissions[2],first=narrativeMissions[0],second=narrativeMissions[1];
 visit(p,future.id,ids);answer(p,future.id,quests[future.id].correct);
 assert.equal(narrativeStatus(p).next.id,first.id);assert.equal(narrativeStatus(p).steps[2].status,'solved');assert.equal(narrativeStatus(p).steps[1].status,'later');
 for(const m of [first,second]){visit(p,m.id,ids);answer(p,m.id,quests[m.id].correct);}
 assert.equal(narrativeStatus(p).next.id,narrativeMissions[3].id);assert.equal(xp(p),330);
});
test('runtime uses existing quiz, single route HUD, free selector and existing guest persistence',()=>{
 const js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert(js.includes('narrativeInitialChoice({stored,seen,progress'));assert(js.includes("guidedJourney===NARRATIVE_ID?narrativeStatus(progress).next:null"));
 assert(js.includes('go.disabled=!!story&&step.id!==story.next?.id'));assert(js.includes('if(answer(progress,b.id,i))'));assert(js.includes('localizeNarrativeMission(questPresentation.mission,gameLocale.lang)'));assert(js.includes('mission?.reason'));assert(js.includes('localizeQuizFromSource(b.id,canonical,gameLocale.lang)'));
 assert(html.includes('data-start-journey="chroniques-xartists"'));assert(html.includes('<option value="">Exploration libre</option>'));
});
