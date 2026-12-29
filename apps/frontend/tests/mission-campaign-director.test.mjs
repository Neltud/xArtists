import test from 'node:test';
import assert from 'node:assert/strict';
import {LIGHTING_PRESETS,FILM_FRAMINGS,FILM_EXPRESSIONS,validateFilmDirection,filmDirection,buildOpeningFilm,sampleOpeningFilm,playerFilmCamera,dialogueFilmCamera,directedActorPose} from '../public/game/mission-campaign-director.mjs';
import {LOCATION_ARCHETYPES,LOCATION_SCHEMA} from '../public/game/mission-campaign-location-atlas.mjs';
import {STORY_SCHEMA,parseStoryManifest,buildStoryCampaign} from '../public/game/mission-campaign-story.mjs';
import {createCampaign,skipCinematic,interactCampaign,continueDialogue,isWalkable,currentStage} from '../public/game/mission-campaign-core.mjs';
import {createMeshCollector,addCampaignCharacter} from '../public/game/mission-campaign-mesh.mjs';
function fixture(v=0){
 const locations=LOCATION_ARCHETYPES.map((archetype,i)=>({id:'location-'+i,title:'Fixture '+i,region:'Test region',variant:v,archetype,anchor:null}));
 return {schema:STORY_SCHEMA,id:'film-fixture',title:'Private fixture',atlas:{schema:LOCATION_SCHEMA,id:'fixture-atlas',title:'Fixture atlas',locations},characters:[{id:'one',name:'Guide A',palette:1,style:'long',height:1.75},{id:'two',name:'Guide B',palette:2,style:'short',height:1.63}],stages:locations.map((l,i)=>({id:'stage-'+i,chapter:String(i),location:l.id,title:'Fixture stage',period:'Fixture time',transition:{kind:'cut',label:'Fixture transition'},intro:'Synthetic stage',cast:['one','two'],dialogue:[{speaker:'one',text:'Original fixture.'},{speaker:'two',text:'Second fixture.'}],mission:{kind:'inspect',label:'Observe',note:'Fixture note'}}))};
}
const direction=(framing='intimate',lighting='dawn')=>({lighting,framing,expression:'hope',pace:'gentle',lineExpressions:['concern','resolve'],note:'Synthetic direction'});
test('optional film direction is strict, immutable and backward-compatible',()=>{
 const raw=fixture();raw.stages[0].direction=direction();
 const story=parseStoryManifest(JSON.stringify(raw));assert(Object.isFrozen(story.stages[0].direction));assert(Object.isFrozen(story.stages[0].direction.lineExpressions));
 assert.equal(filmDirection(story.stages[1],story.atlas.locations[1]).framing,'intimate');
 for(const mutate of [d=>d.lighting='unknown',d=>d.framing='unknown',d=>d.expression='invalid',d=>d.pace='fastest',d=>d.lineExpressions.pop(),d=>d.lineExpressions[0]='invalid',d=>d.note='\nwrong',d=>d.url='https://invalid.test']){
  let d=direction();mutate(d);assert.throws(()=>validateFilmDirection(d,2));
 }
 for(const light of Object.values(LIGHTING_PRESETS)){assert(light.density>0&&light.density<.1);assert(light.key.every(v=>Number.isFinite(v)&&v>=0&&v<=1))}
});
test('all seven variants of every archetype and all five framings produce three safe shots and restore exact player viewpoint',()=>{
 for(let variant=0;variant<7;variant++){
  const story=parseStoryManifest(JSON.stringify(fixture(variant))),pack=buildStoryCampaign(story);
  for(const [i,s] of story.stages.entries()){
   const scene=pack.scenes[s.location],stage=pack.missions[0].stages[i],state=skipCinematic(createCampaign(pack,'story',i)),before=structuredClone(state);
   for(const framing of FILM_FRAMINGS){
    const film=buildOpeningFilm(scene,stage,direction(framing));assert.equal(film.shots.length,3,variant+' '+s.location+' '+framing);
    for(let t=0;t<film.duration;t+=.25){const f=sampleOpeningFilm(film,t);assert(f&&Object.values(f.camera).every(Number.isFinite));assert(isWalkable(scene,f.camera.x,f.camera.z,.20));assert(f.fade>=0&&f.fade<=1)}
    const end=sampleOpeningFilm(film,film.duration-1e-6).camera,player=playerFilmCamera(state.player);
    for(const k of ['x','y','z','yaw','pitch','fov'])assert(Math.abs(end[k]-player[k])<.001,k);
    assert.equal(sampleOpeningFilm(film,film.duration),null);
   }
   assert.deepEqual(state,before);
  }
 }
});
test('dialogue cuts to real speaker, performances change facial geometry, reduced motion remains stable',()=>{
 const raw=fixture();raw.stages[0].direction=direction();
 const story=parseStoryManifest(JSON.stringify(raw)),pack=buildStoryCampaign(story),s=story.stages[0],d=s.direction;
 let state=skipCinematic(createCampaign(pack,'story'));state={...state,player:{...state.player,x:1.15,z:5.8}};state=interactCampaign(pack,state);
 assert.equal(state.mode,'dialogue');const before=structuredClone(state),stage=currentStage(pack,state),cam=dialogueFilmCamera(pack,state,s,d,1);
 assert(isWalkable(pack.scenes[s.location],cam.x,cam.z));assert.notEqual(cam.z,state.player.z);
 const poses=[directedActorPose(pack,state,stage.npcs[0],s,d,cam,.2),directedActorPose(pack,state,stage.npcs[0],s,d,cam,1.3)];
 assert(poses.every(p=>p.speaking&&p.expression==='concern'));assert.notEqual(poses[0].mouth,poses[1].mouth);
 function mesh(p){const m=createMeshCollector();addCampaignCharacter(m,pack.characters.one,p,{detail:true});assert(m.data().every(Number.isFinite));return m.data()}
 assert.notDeepEqual(mesh(poses[0]),mesh(poses[1]));
 for(const e of FILM_EXPRESSIONS)assert(mesh({...poses[0],expression:e}).length>1000);
 const reduced=directedActorPose(pack,state,stage.npcs[0],s,d,cam,4,false,true);
 assert.equal(reduced.mouth,0);assert.equal(reduced.blink,0);assert.equal(reduced.gesture,0);assert.equal(reduced.headPitch,0);assert.deepEqual(dialogueFilmCamera(pack,state,s,d,4,true),playerFilmCamera(state.player));
 assert.deepEqual(state,before);
 const next=continueDialogue(pack,state),cam2=dialogueFilmCamera(pack,next,s,d,1),p2=directedActorPose(pack,next,stage.npcs[1],s,d,cam2,.7);
 assert(p2.speaking);assert.equal(p2.expression,'resolve');assert.notEqual(cam2.z,cam.z);
});
