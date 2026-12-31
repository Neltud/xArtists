import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCampaign,createCampaign,currentTask,currentScene,isWalkable,segmentWalkable,stepCampaign,skipCinematic,interactCampaign,getDialogueLine,continueDialogue,answerCampaignChoice,advanceStage,taskTarget,togglePause,npcPose,encodeCheckpoint,decodeCheckpoint,campaignProgress} from '../public/game/mission-campaign-core.mjs';
import {addCampaignSet,addCampaignCharacter,createMeshCollector} from '../public/game/mission-campaign-mesh.mjs';
const actor={name:'Guide de test',height:1.75,skin:[.6,.4,.3],shirt:[.1,.4,.5],pants:[.2,.2,.3],hair:[.1,.1,.1],accent:[.8,.7,.2],style:'cap'};
const scene={id:'fixture',title:'Fixture',bounds:[-5,5,-5,5],spawn:[0,3,0],objects:[
{id:'floor',shape:'box',material:'floor',center:[0,-.05,0],size:[10,.1,10],solid:false},
{id:'block',shape:'box',material:'floor',center:[2,.5,0],size:[1,1,1],solid:true,rotation:.2},
{id:'sphere',shape:'sphere',material:'floor',center:[-2,.5,-2],size:[1,1,1],solid:false},
{id:'rotated',shape:'box',material:'floor',center:[-3,.5,0],size:[1,1,2],solid:true,rotation:.3}
],points:[{id:'p',label:'Repère',position:[0,-1]}]};
const npc={id:'n',character:'actor',path:[[0,1],[0,0]],speed:.5};
const pack={schema:3,id:'fixture-pack',revision:'test',scenes:{fixture:scene},materials:{floor:{color:[.3,.4,.5]}},characters:{actor},missions:[{id:'test',title:'Test',stages:[{id:'s1',set:'fixture',title:'Fixture',intro:'Intro',npcs:[npc],tasks:[{id:'t1',kind:'talk',npc:'n',label:'Talk',radius:1.2,result:'Talk done',dialogue:[{speaker:'Guide',text:'Hello'},{speaker:'Player',text:'Thank you'}]},{id:'t2',kind:'inspect',point:'p',label:'Inspect',radius:1.2,result:'Done'}]}]}]};
const fresh=()=>validateCampaign(structuredClone(pack));
test('validates a minimal campaign and rejects invalid geometry, dialogue and paths',()=>{
 assert.equal(fresh().id,'fixture-pack');
 for(const mutate of [p=>p.schema=2,p=>p.scenes.fixture.objects[1].size=[0,1,1],p=>p.missions[0].stages[0].tasks[0].npc='no',p=>p.missions[0].stages[0].npcs[0].path=[[2,0]],p=>p.missions[0].stages[0].tasks[1].point='no']){let p=structuredClone(pack);mutate(p);assert.throws(()=>validateCampaign(p));}
});
test('collision, rotation and timestep limiting',()=>{
 const p=fresh(),s=currentScene(p,createCampaign(p));assert(!isWalkable(s,2,0));assert(!isWalkable(s,-3,0));assert(!isWalkable(s,NaN,0));assert(!segmentWalkable(s,[0,0],[4,0]));
 let st=skipCinematic(createCampaign(p));let n=stepCampaign(p,st,{forward:1},100);assert(Math.hypot(n.player.x-st.player.x,n.player.z-st.player.z)<=.276);
 for(let i=0;i<1000;i++){n=stepCampaign(p,n,{forward:Math.sin(i*.14),strafe:Math.cos(i*.13),turn:.8},.05);assert(isWalkable(s,n.player.x,n.player.z));}
});
test('cinematic, pause, dialogue and ordered completion block remote actions',()=>{
 let p=fresh(),s=createCampaign(p);assert.equal(s.mode,'cinematic');assert.equal(interactCampaign(p,s),s);
 for(let i=0;i<40;i++)s=stepCampaign(p,s,{},.10);assert.equal(s.mode,'play');
 s=togglePause(s);let n=stepCampaign(p,s,{forward:1},.1);assert.equal(n,s);s=togglePause(s);
 assert.equal(interactCampaign(p,s).taskIndex,0);const t=taskTarget(p,s);s={...s,player:{...s.player,x:t.x,z:t.z}};
 s=interactCampaign(p,s);assert.equal(s.mode,'dialogue');assert.equal(getDialogueLine(p,s).text,'Hello');assert.equal(advanceStage(p,s),s);s=continueDialogue(p,s);assert.equal(getDialogueLine(p,s).text,'Thank you');s=continueDialogue(p,s);assert.equal(s.taskIndex,1);
 s={...s,player:{...s.player,x:0,z:-1}};s=interactCampaign(p,s);assert.equal(s.mode,'stage-complete');s=advanceStage(p,s);assert.equal(s.done,true);assert.equal(campaignProgress(p,s).completed,1);
});
test('NPC route is continuous, bounded and pause-safe',()=>{
 let p=fresh();const n=p.missions[0].stages[0].npcs[0];let prev=null;
 for(let t=0;t<15;t+=.05){const pose=npcPose(n,t);assert(isWalkable(scene,pose.x,pose.z,.18));if(prev)assert(Math.hypot(pose.x-prev.x,pose.z-prev.z)<=.026);prev=pose;}
 assert.equal(npcPose(n,5,true).walking,false);
});
test('checkpoints restore only matching valid local state',()=>{
 let p=fresh(),s=skipCinematic(createCampaign(p));const raw=encodeCheckpoint(p,s);assert.deepEqual(decodeCheckpoint(p,raw).player,s.player);
 const bad=JSON.parse(raw);bad.player.x=2;bad.player.z=0;assert.equal(decodeCheckpoint(p,JSON.stringify(bad)),null);
 bad.player.x=0;bad.revision='other';assert.equal(decodeCheckpoint(p,JSON.stringify(bad)),null);
 assert.equal(decodeCheckpoint(p,'{'),null);
});
test('native mesh adapter emits actual finite geometry and animated characters',()=>{
 let p=fresh(),m=createMeshCollector();const r=addCampaignSet(m,scene,p.materials);assert.equal(r.objects,4);assert(m.triangleCount>30);assert(m.data().every(Number.isFinite));
 const a=createMeshCollector(),b=createMeshCollector();addCampaignCharacter(a,actor,{x:0,z:0,walking:true,phase:0},{});addCampaignCharacter(b,actor,{x:0,z:0,walking:true,phase:1.5},{});assert(a.data().every(Number.isFinite));assert.notDeepEqual(a.data(),b.data());
});

import {campaignAtlas,campaignJournal,preserveCampaignProgress} from '../public/game/mission-campaign-atlas.mjs';
import {createCampaignSurfaceMesh} from '../public/game/mission-campaign-surface.mjs';

test('collect and choice validate input, freeze movement, reject wrong choice, catalogue journal entry, and preserve progress',()=>{
 let p=structuredClone(pack),st=p.missions[0].stages[0];st.tasks=[
 {id:'c',kind:'collect',point:'p',label:'Collect',result:'Collected',radius:1.2,evidence:{title:'Note',note:'Fixture observation'}},
 {id:'q',kind:'choice',point:'p',label:'Choice',result:'Correct',radius:1.2,question:'Question?',options:['A','B'],correct:1,feedback:'Try again'}];
 p.scenes.fixture.region='Test region';p.scenes.fixture.atlasRegion='Proposed hub';p.scenes.fixture.atlasPlacement={kind:'proposed'};
 validateCampaign(p);
 for(const change of [q=>q.missions[0].stages[0].tasks[0].evidence.note='',q=>q.missions[0].stages[0].tasks[1].correct=2,q=>q.missions[0].stages[0].tasks[1].options=['A','A']]){const bad=structuredClone(p);change(bad);assert.throws(()=>validateCampaign(bad));}
 let s=skipCinematic(createCampaign(p));assert.equal(interactCampaign(p,s).taskIndex,0);
 s={...s,player:{...s.player,x:0,z:-1}};s=interactCampaign(p,s);assert.equal(campaignJournal(p,s).length,1);
 s=interactCampaign(p,s);assert.equal(s.mode,'choice');assert.equal(stepCampaign(p,s,{forward:1},.1),s);assert.equal(answerCampaignChoice(p,s,9),s);
 assert.equal(answerCampaignChoice(p,togglePause(s),1).taskIndex,1);s=answerCampaignChoice(p,s,0);assert.equal(s.mode,'choice');assert.equal(s.message,'Try again');
 s=answerCampaignChoice(p,s,1);assert.equal(s.mode,'stage-complete');assert.equal(s.cleared.length,1);
 const n=preserveCampaignProgress(s,createCampaign(p));assert.equal(campaignJournal(p,n).length,1);assert.equal(campaignAtlas(p,n).completed,1);assert.equal(campaignAtlas(p,n).groups[0].region,'Proposed hub');
 assert.equal(decodeCheckpoint(p,encodeCheckpoint(p,s)).cleared.length,1);
});
test('surface projection preserves geometry count and encodes finite materials',()=>{
 const p=fresh(),scene=p.scenes.fixture,m=createMeshCollector();addCampaignSet(m,scene,p.materials);
 const data=createCampaignSurfaceMesh(scene,p.materials,createMeshCollector,addCampaignSet);
 assert.equal(data.length,m.data().length);assert(data.every(Number.isFinite));assert.equal(data[9],3);
});
