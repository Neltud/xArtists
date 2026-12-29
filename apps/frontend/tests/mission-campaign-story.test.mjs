import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STORY_SCHEMA,MAX_STORY_BYTES,parseStoryManifest,buildStoryCampaign,readStoryAction,storyJournal,nextStoryStage} from '../public/game/mission-campaign-story.mjs';
import {LOCATION_SCHEMA,LOCATION_ARCHETYPES} from '../public/game/mission-campaign-location-atlas.mjs';
import {createCampaign,skipCinematic,stepCampaign,interactCampaign,continueDialogue,answerCampaignChoice,currentTask,currentStage,taskTarget,isInRange,npcPose} from '../public/game/mission-campaign-core.mjs';
import {addCampaignCharacter,createMeshCollector} from '../public/game/mission-campaign-mesh.mjs';
const actor=(id,name,palette=0)=>({id,name,palette,style:'short',height:1.75});
function fixture(all=false){
 const locations=(all?LOCATION_ARCHETYPES:['street','garden']).map((archetype,i)=>({id:'location-'+i,title:'Fixture '+i,region:'Synthetic region',variant:i%7,archetype,anchor:null}));
 return {schema:STORY_SCHEMA,id:'fixture-story',title:'Private fixture',atlas:{schema:LOCATION_SCHEMA,id:'fixture-atlas',title:'Fixture atlas',locations},characters:[actor('a','Actor A'),actor('b','Actor B',1),actor('c','Actor C',2)],stages:locations.map((l,i)=>({id:'stage-'+i,chapter:'Chapter '+i,location:l.id,title:'Fixture stage '+i,period:'Period '+i,transition:{kind:i%2?'memory':'travel',label:'Fixture transition'},intro:'Synthetic intro',cast:['a','b','c'],dialogue:[{speaker:'a',text:'Original test line.'},{speaker:'b',text:'Second fixture line.'}],mission:i%2?{kind:'choice',label:'Answer fixture',note:'Choice note',question:'Which?',options:['A','B'],correct:1,feedback:'Try again.'}:{kind:'collect',label:'Inspect fixture',note:'Journal note'}}))};
}
const parse=f=>parseStoryManifest(JSON.stringify(f));
test('strict import: bounds, all locations covered, reference integrity, no unexpected keys',()=>{
 const s=parse(fixture());assert(Object.isFrozen(s));assert(Object.isFrozen(s.stages[0].dialogue[0]));
 for(const mutate of [f=>f.schema='bad',f=>f.stages[0].id='__proto__',f=>f.stages[1].id=f.stages[0].id,f=>f.stages[0].location='unknown',f=>f.stages.pop(),f=>f.stages[0].cast=['missing'],f=>f.stages[0].cast=['a','a'],f=>f.stages[0].dialogue[0].speaker='missing',f=>f.stages[0].dialogue.forEach(l=>l.speaker='player'),f=>f.stages[0].dialogue[0].html='<script>',f=>f.stages[0].transition.kind='unknown',f=>f.stages[1].mission.correct=8,f=>f.stages[0].mission.options=['A','B'],f=>f.characters[0].palette=7,f=>f.characters[0].height=5,f=>f.characters.push(f.characters[0]),f=>f.stages[1].mission.options=['A','A']]){
  const f=fixture();mutate(f);assert.throws(()=>parse(f));
 }
 assert.throws(()=>parseStoryManifest('x'.repeat(MAX_STORY_BYTES+1)));
});
test('all archetypes: encounter accessible by physical movement, dialogue ordered, choices gated, NPC meshes finite',()=>{
 const story=parse(fixture(true)),pack=buildStoryCampaign(story);
 for(let i=0;i<story.stages.length;i++){
  let s=skipCinematic(createCampaign(pack,'story',i)),st=currentStage(pack,s);
  assert.equal(nextStoryStage(pack,s),s);
  assert.equal(interactCampaign(pack,s).taskIndex,0);
  for(let n=0;n<40&&!isInRange(pack,s);n++)s=stepCampaign(pack,s,{forward:1},.1);
  assert(isInRange(pack,s),st.id);s=interactCampaign(pack,s);assert.equal(s.mode,'dialogue');
  const frozen=stepCampaign(pack,s,{forward:1},.1);assert.deepEqual(frozen.player,s.player);
  s=continueDialogue(pack,s);assert.equal(s.mode,'dialogue');s=continueDialogue(pack,s);assert.equal(s.taskIndex,1);
  for(let j=0;j<100&&!isInRange(pack,s);j++)s=stepCampaign(pack,s,{forward:1},.1);
  assert(isInRange(pack,s),st.id);s=interactCampaign(pack,s);
  if(currentTask(pack,s)?.kind==='choice'){assert.equal(s.mode,'choice');let bad=answerCampaignChoice(pack,s,0);assert.equal(bad.taskIndex,1);s=answerCampaignChoice(pack,bad,1)}
  assert.equal(s.mode,'stage-complete',st.id);assert.equal(storyJournal(story,s).length,1);
  for(const n of st.npcs){
   const mesh=createMeshCollector();addCampaignCharacter(mesh,pack.characters[n.character],npcPose(n,3),{detail:false});assert(mesh.triangleCount>30);assert(mesh.data().every(Number.isFinite));
  }
 }
});
test('reading mode preserves ordered dialogue, correct-choice gating, repeated sets, completion and journal',()=>{
 const f=fixture();f.stages.push({...structuredClone(f.stages[0]),id:'return-stage',chapter:'Return',title:'Return to same place'});
 const story=parse(f),pack=buildStoryCampaign(story);let s=skipCinematic(createCampaign(pack,'story'));
 for(let i=0;i<story.stages.length;i++){
  assert.equal(s.stageIndex,i);assert.equal(s.taskIndex,0);assert.equal(nextStoryStage(pack,s),s);
  s=readStoryAction(pack,s);assert.equal(s.mode,'dialogue');s=readStoryAction(pack,s);assert.equal(s.dialogueIndex,1);s=readStoryAction(pack,s);assert.equal(s.mode,'play');assert.equal(s.taskIndex,1);
  s=readStoryAction(pack,s);
  if(s.mode==='choice'){assert.equal(readStoryAction(pack,s),s);const rejected=answerCampaignChoice(pack,s,0);assert.equal(rejected.mode,'choice');s=answerCampaignChoice(pack,rejected,1)}
  assert.equal(s.mode,'stage-complete');assert.equal(storyJournal(story,s).length,i+1);
  s=nextStoryStage(pack,s);
 }
 assert.equal(s.mode,'complete');assert.equal(s.done,true);assert.equal(storyJournal(story,s).length,3);assert.equal(nextStoryStage(pack,s),s);
});
test('loader uses only local file and same-origin map; DOM text rendering, no persistence',()=>{
 const ui=readFileSync(new URL('../public/game/mission-campaign-story-ui.mjs',import.meta.url),'utf8');
 assert.match(ui,/file\.text\(\)/);assert.match(ui,/textContent/);
 assert.doesNotMatch(ui.replace('http://www.w3.org/2000/svg','svg-namespace'),/localStorage|sessionStorage|indexedDB|sendBeacon|innerHTML|https?:\/\//);
 assert.equal([...ui.matchAll(/\bfetch\(/g)].length,1);assert.match(ui,/fetch\('\.\/heritage\/world-atlas\/land\.json'/);
});
