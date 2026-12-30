import test from 'node:test';
import assert from 'node:assert/strict';
import {helpResident,favorTarget,compileAdventure,recordDecision,consequences,saveAdventure,restoreAdventure,crossPassage,startRide,stepRide,ending} from '../public/game/mission-adventure.mjs';
import {createCampaign,stepCampaign,skipCinematic,continueDialogue,answerCampaignChoice,isWalkable} from '../public/game/mission-campaign-core.mjs';
import {STORY_SCHEMA,readStoryAction,nextStoryStage} from '../public/game/mission-campaign-story.mjs';
import {LOCATION_SCHEMA} from '../public/game/mission-campaign-location-atlas.mjs';
const actor=(id,name,palette=0)=>({id,name,palette,style:'short',height:1.75});
function fixture(){
 const locations=(['mountain','cave']).map((archetype,i)=>({id:'location-'+i,title:'Fixture '+i,region:'Synthetic region',variant:i%7,archetype,anchor:null}));
 return {schema:STORY_SCHEMA,id:'fixture-story',title:'Private fixture',atlas:{schema:LOCATION_SCHEMA,id:'fixture-atlas',title:'Fixture atlas',locations},characters:[actor('a','Actor A'),actor('b','Actor B',1),actor('c','Actor C',2)],stages:locations.map((l,i)=>({id:'stage-'+i,chapter:'Chapter '+i,location:l.id,title:'Fixture stage '+i,period:'Period '+i,transition:{kind:i%2?'memory':'travel',label:'Fixture transition'},intro:'Synthetic intro',cast:['a','b','c'],dialogue:[{speaker:'a',text:'Original test line.'},{speaker:'b',text:'Second fixture line.'}],mission:i%2?{kind:'choice',label:'Answer fixture',note:'Choice note',question:'Which?',options:['A','B'],correct:1,feedback:'Try again.'}:{kind:'collect',label:'Inspect fixture',note:'Journal note'}}))};
}
function sample(){
 const raw=fixture();
 raw.adventure={version:1,beats:[
  {id:'stage-0',passage:true,prop:'capsule',fork:{prompt:'Which witness?',people:['a','b'],answers:['One','Two'],echo:1,lines:['A returns','B returns']}},
  {id:'stage-1',prop:'pillar'}
 ]};
 return raw;
}
test('legacy stories keep their original flow, malformed adventure routes are rejected',()=>{
 assert.equal(compileAdventure(JSON.stringify(fixture())).rules.length,0);
 for(const edit of [x=>x.beats[0].fork.people[0]='missing',x=>x.beats[0].fork.echo=0,x=>x.beats[1].passage=true,x=>x.beats[0].prop='other',x=>x.beats.reverse()]){
  const raw=sample();edit(raw.adventure);assert.throws(()=>compileAdventure(JSON.stringify(raw)));
 }
});
test('decisions persist, update trust, change the next encounter and cannot be granted early',()=>{
 const game=compileAdventure(JSON.stringify(sample())),{pack}=game;
 let s=skipCinematic(createCampaign(pack));
 assert.throws(()=>recordDecision(game,s,{},0));
 s=readStoryAction(pack,s);
 while(s.mode==='dialogue')s=continueDialogue(pack,s);
 s=readStoryAction(pack,s);
 assert.equal(s.mode,'stage-complete');
 const outcomes=[];
 for(const n of [0,1]){
  const history=recordDecision(game,s,{},n),memory=consequences(game,history,1);
  assert.equal(memory.trust[n?'b':'a'],2);
  assert.equal(memory.lines[0],n?'B returns':'A returns');
  assert.throws(()=>recordDecision(game,s,history,1-n));
  let next=crossPassage(game,s,nextStoryStage(pack,s));
  assert.equal(next.player.z-40,s.player.z);
  assert.throws(()=>restoreAdventure(game,saveAdventure(game,next,{})));
  assert.throws(()=>restoreAdventure(game,saveAdventure(game,next,{0:2})));
  assert.deepEqual(restoreAdventure(game,saveAdventure(game,next,history)).history,history);
  for(let i=0;i<180;i++)next=stepCampaign(pack,next,{forward:1},.05);
  assert.ok(next.player.z<8&&next.player.z>4);
  assert.ok(isWalkable(pack.scenes['location-1'],next.player.x,next.player.z));
  next=readStoryAction(pack,next);
  while(next.mode==='dialogue')next=continueDialogue(pack,next);
  next=answerCampaignChoice(pack,readStoryAction(pack,next),1);
  assert.equal(nextStoryStage(pack,next).done,true);
  outcomes.push(ending(game,history));
 }
 assert.notEqual(outcomes[0],outcomes[1]);
});
test('transit needs steering, permits retries and applies an ally time bonus',()=>{
 assert.equal(startRide('chase',true).limit-startRide('chase').limit,4);
 for(const mode of ['rail','chase']){
  let r=startRide(mode);
  for(let i=0;i<550;i++)r=stepRide(r,{boost:true},.05);
  assert.ok(r.failed);
  r=startRide(mode);
  for(let i=0;i<550&&!r.finished;i++){
   const target=[-1,1,0,-1,1,0][r.gate];
   r=stepRide(r,{boost:true,steer:Math.sign(target-r.lane)},.05);
  }
  assert.ok(r.finished);assert.equal(r.misses,0);
 }
});

test('optional delivery follows the moving resident and survives a checkpoint exactly once',()=>{
 const raw=sample();
 raw.adventure.beats[0].favor={request:'Please help',item:'Parcel',thanks:'Thank you'};
 const game=compileAdventure(JSON.stringify(raw));
 let state=skipCinematic(createCampaign(game.pack)),history={};
 assert.deepEqual(helpResident(game,state,history),{});
 for(let step=0;step<3;step++){
  state.elapsed=3;
  const p=favorTarget(game,state,history);
  assert.equal(p.step,step);
  state.player={...state.player,x:p.x,z:p.z};
  history=helpResident(game,state,history);
  assert.deepEqual(restoreAdventure(game,saveAdventure(game,state,history)).history,history);
  assert.equal(consequences(game,history,1).trust.b,Number(step===2));
 }
 assert.equal(helpResident(game,state,history),history);
 for(const invalid of [{'favor-0':4},{'favor-1':3}])assert.throws(()=>restoreAdventure(game,saveAdventure(game,state,invalid)));
 raw.adventure.beats[0].favor.item='';
 assert.throws(()=>compileAdventure(JSON.stringify(raw)));
});
