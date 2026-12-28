import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conversationShot,localDialogueVoice,localFrenchVoice,voiceExcerpt,createLocalDialogueVoice,dialogueRouteChoice} from '../public/game/city-npc-conversation.mjs';
import {neighborhoodResidents} from '../public/game/city-neighborhood-population.mjs';
import {genesisRoster} from '../public/game/city-genesis-npc.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,freshProgress,visit,answer,quests,xp,journeyStatus} from '../public/game/city-life.mjs';
import {museumArchivist} from '../public/game/city-archivist.mjs';
import {intelligenceResident} from '../public/game/city-intelligence-avatars.mjs';
import {residentForm} from '../public/game/city-resident-form.mjs';
import {characterMesh} from '../public/game/city-character.mjs';
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
test('real XA-0267 resident has safe two-shots on portrait and desktop without movement or replacing its art',()=>{
 const art=genesisRoster('local-233');assert.equal(art.id,'XA-0267');
 const poses={portrait:0,desktop:0,creature:0};
 for(const t of [0,20,40,60]){
  const resident=neighborhoodResidents(t).find(x=>x.id==='local-233');assert(resident);
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,player={x:resident.x+1.6*Math.cos(a),z:resident.z+1.6*Math.sin(a)};
   if(blocked(player.x,player.z,.65))continue;
   const before=JSON.stringify([player,resident]);
   for(const [name,aspect,residentHeight] of [['portrait',.52,1.72],['desktop',1.6,1.72],['creature',.52,.78]]){
    const pose=conversationShot(player,resident,{aspect,blocked,ground:()=>.15,residentHeight,residentRadius:name==='creature'?.65:.36});
    if(!pose)continue;assert(pose.eye.every(Number.isFinite)&&pose.center.every(Number.isFinite));assert(!blocked(pose.eye[0],pose.eye[2],.16));assert(Number.isFinite(pose.playerFacing)&&Number.isFinite(pose.residentFacing));poses[name]++;
   }
   assert.equal(JSON.stringify([player,resident]),before);
  }
 }
 assert(poses.portrait>0&&poses.desktop>0&&poses.creature>0,JSON.stringify(poses));console.log('Actual accepted local-233 safe shot samples:',poses);
 assert.equal(conversationShot({x:0,z:0},{x:0,z:1},{blocked:()=>true}),null);
 assert.equal(conversationShot({x:0,z:0},{x:0,z:4},{blocked:()=>false}),null);
});
test('only proven device-local French voice is selected; utterance state controls approximate lips and cancellation',()=>{
 let time=0,sent=null,cancelled=0,callback=null,state=[];
 const local={name:'French local',lang:'fr-FR',localService:true},remote={name:'French remote',lang:'fr-FR',localService:false},unknown={name:'French unknown',lang:'fr-FR'},english={name:'English local',lang:'en-US',localService:true};
 const synth={getVoices:()=>[remote,unknown,english,local],speak:u=>{sent=u},cancel:()=>{cancelled++}};
 class U{constructor(text){this.text=text}}
 const v=createLocalDialogueVoice({synthesis:synth,Utterance:U,now:()=>time,schedule:fn=>{callback=fn;return 1},unschedule:()=>{},onState:s=>state.push(s.state)});
 assert.equal(localFrenchVoice(synth),local);assert(v.available());assert.equal(v.mouth(),0);
 assert(v.start('Bonjour. Découvrons le musée.'));assert.equal(sent.voice,local);assert.equal(v.status,'pending');assert.equal(v.mouth(),0);
 sent.onstart();time=50;assert(v.mouth()>0);assert.equal(v.mouth(true),0);sent.onboundary();time=1200;assert.equal(v.mouth(),0);
 time=1400;sent.onboundary();assert(v.mouth()>0);
 const old=sent;v.stop();assert.equal(cancelled,1);assert.equal(v.mouth(),0);old.onstart();assert.equal(v.mouth(),0);
 assert(v.start('Une autre phrase.'));sent.onstart();sent.onend();assert.equal(v.status,'idle');assert.equal(v.mouth(),0);
 assert(v.start('Attente.'));callback();assert.equal(v.status,'unavailable');assert.equal(cancelled,2);
 const unavailable=createLocalDialogueVoice({synthesis:{getVoices:()=>[remote,unknown],speak(){throw Error('must not call')}},Utterance:U});assert(!unavailable.start('Bonjour'));assert.equal(unavailable.mouth(),0);
 assert.equal(voiceExcerpt('a'.repeat(500)).text.length,320);
 assert.deepEqual(voiceExcerpt('Bonjour.'),{text:'Bonjour.',excerpt:false});
 assert(state.includes('speaking'));
});
test('procedural resident lips really add visible mesh detail only for the speaking model',()=>{
 const mk=new Function('mul',source.slice(source.indexOf('function mesh(){'),source.indexOf('// X Dimension: static'))+';return mesh()');
 const args={x:0,z:0,color:[.9,.7,.5],seconds:0,phase:.2,facing:0,detail:true,form:residentForm(267),speed:0};
 const render=mouth=>{const m=mk((c,k)=>c.map(x=>x*k));characterMesh(m,{...args,speechMouth:mouth});return m};
 const idle=render(0),speaking=render(.8);assert(speaking.p.length>idle.p.length);assert(speaking.p.every(Number.isFinite));assert(speaking.c.every(Number.isFinite));assert.deepEqual(render(0).p,idle.p);
});
test('runtime keeps genuine pause, native trusted voice button, advice, art disclaimer, interruption cleanup and compact scene',()=>{
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../public/game/city-interface.css',import.meta.url),'utf8');
 assert(source.includes("$('talkDialog').open||$('parcelOfferDialog').open"));assert(source.includes('conversationVoice.active&&now-conversationRenderAt>=85'));
 assert(source.includes('!e.isTrusted||!conversationText'));assert(source.includes('conversationShot(s.player,s.resident'));
 assert(source.includes('conversationMouth(p.id)'));assert(source.includes("stopConversationScene();const fromAccessible"));
 assert(source.includes("document.hidden&&$('talkDialog').open"));assert(source.includes('Le statut physique et NFT n’est pas attesté'));
 assert(html.includes('id="talkRoute"'));assert(html.includes('id="talkMission"'));assert(html.includes('id="talkArtworkDetails"'));assert(html.includes('id="talkVoice"'));assert(html.includes('id="talkClose"'));
 const academy=readFileSync(new URL('../public/game/city-academy-npc-ui.mjs',import.meta.url),'utf8');assert(academy.includes('onVoiceText(view.voice)'));assert(academy.includes('onVoiceText(spoken)'));assert(source.includes('conversationVoice.start(conversationText,conversationSpeechLocale)'));assert(source.includes('message.dataset.dialogueLanguage=view.text.language'));assert(source.includes('localizedResidentStory(canonical,citizen,buildings,gameLocale.lang,placeName)'));
 assert(css.includes('#talkDialog.cinematic-dialogue::backdrop'));assert(css.includes('max-height:43dvh'));
});

test('actual archivist and intelligence guides have local wall-safe conversation cameras without changing the resident',()=>{
 for(const id of ['museum','lia','agents']){
  const room=roomFor(buildings.find(b=>b.id===id),'hall'),resident=id==='museum'?museumArchivist(room,null,0,true):intelligenceResident(room,null,0,true);
  assert(resident,id);let count=0;
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,p={x:resident.x+1.4*Math.cos(a),z:resident.z+1.4*Math.sin(a)};if(insideBlocked(room,p.x,p.z,.55))continue;
   const before=JSON.stringify([p,resident]);for(const aspect of [.52,1.6]){const shot=conversationShot(p,resident,{aspect,blocked:(x,z,r)=>insideBlocked(room,x,z,r),ground:()=>0});if(shot){assert(!insideBlocked(room,shot.eye[0],shot.eye[2],.16));count++}}
   assert.equal(JSON.stringify([p,resident]),before);
  }assert(count>0,id+' has no safe shot');console.log('Indoor resident safe shots',id,count);
 }
});
test('advice, mission and cancel are explicit routing choices; only actual quiz changes progression',()=>{
 const ids=buildings.map(b=>b.id),p=freshProgress(),story={stops:['guide','museum','maison']};
 const before=JSON.stringify(p),options={adviceId:'academy',missionId:journeyStatus(story,p).next,storyActive:true,validIds:ids};
 assert.deepEqual(dialogueRouteChoice({...options,action:'advice'}),{id:'academy',pauseStory:true});
 assert.deepEqual(dialogueRouteChoice({...options,action:'mission'}),{id:'guide',pauseStory:false});
 assert.equal(dialogueRouteChoice({...options,action:'cancel'}),null);
 assert.equal(dialogueRouteChoice({...options,action:'mission',storyActive:false}),null);
 assert.deepEqual(dialogueRouteChoice({...options,action:'mission',storyActive:false,allowResume:true}),{id:'guide',pauseStory:false});
 assert.equal(dialogueRouteChoice({...options,action:'advice',adviceId:'invented'}),null);
 assert.equal(JSON.stringify(p),before);assert.equal(xp(p),0);
 visit(p,'guide',ids);assert.equal(journeyStatus(story,p).next,'guide');answer(p,'guide',quests.guide.correct);assert.equal(xp(p),110);
 assert.deepEqual(dialogueRouteChoice({...options,missionId:journeyStatus(story,p).next,action:'mission'}),{id:'museum',pauseStory:false});
 assert.equal(xp(p),110);assert(source.includes("function currentDialogueMission(){return narrativeStatus(progress).next||null;}"));assert(source.includes("if(action==='mission'){storeGuidedJourney(NARRATIVE_ID)"));
});

test('native local voice must match actual language, exact locale preferred; unknown and remote never speak',()=>{
 const remote={name:'remote',lang:'de-DE',localService:false},fr={name:'French',lang:'fr-FR',localService:true},en={name:'English',lang:'en-US',localService:true},deAT={name:'Austria',lang:'de-AT',localService:true},de={name:'Germany',lang:'de-DE',localService:true};let spoken=null;class U{constructor(text){this.text=text}}const synthesis={getVoices:()=>[remote,fr,en,deAT,de],speak:u=>{spoken=u},cancel:()=>{}};assert.equal(localDialogueVoice(synthesis,'de-DE'),de);assert.equal(localDialogueVoice(synthesis,'de-CH'),deAT);assert.equal(localDialogueVoice(synthesis,'ar-SA'),null);assert.equal(localDialogueVoice(synthesis,'xx-XX'),null);const v=createLocalDialogueVoice({synthesis,Utterance:U,schedule:()=>1,unschedule:()=>{}});assert(v.start('Guten Tag','de-DE'));assert.equal(spoken.voice,de);assert.equal(spoken.lang,'de-DE');v.stop();spoken=null;assert(!v.start('مرحبا','ar-SA'));assert.equal(spoken,null);assert.equal(v.mouth(),0);assert(v.start('Bonjour','fr-FR'));assert.equal(spoken.voice,fr);v.stop();
});
