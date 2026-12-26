import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
import {quests,journeyStatus,freshProgress} from '../public/game/city-life.mjs';
import {learningRoutes,guidanceText,mapPresentation} from '../public/game/city-orientation.mjs';

test('seven learning routes start at a distinct, walkable place and each stop has a quiz',()=>{
 assert.deepEqual(learningRoutes.map(j=>j.title),['Art et culture','Création','Crypto','Tech et IA','Finance','Arts, techniques et civilisations','XBTC · Les trois encres']);
 const starts=new Set();
 for(const path of learningRoutes){
  const first=journeyStatus(path,freshProgress()).next;
  starts.add(first);
  let origin={x:0,z:0};
  for(const id of path.stops){
   const b=buildings.find(b=>b.id===id);
   assert(b&&Object.hasOwn(quests,id),id);
   assert(findRoute(origin,b.door,false).length>1,id+' unreachable');
   origin=b.door;
  }
 }
 assert.equal(starts.size,7);
});
test('directions stay readable and no path or an interior does not imply teleportation',()=>{
 const target={id:'museum',name:'Musée xArtists'};
 assert.match(guidanceText(null),/exploration libre/i);
 assert.match(guidanceText(target,{cue:{direction:'→',distance:36}}),/^→ À droite · 36 m jusqu’au prochain passage/);
 assert.match(guidanceText(target,{arrived:true}),/entrée à proximité/);
 assert.match(guidanceText(target,{inside:'studio',arrived:true}),/rejoins la rue/i);
 assert.match(guidanceText(target,{inside:'museum'}),/guide du lieu/);
 assert.match(guidanceText(target,{routeReady:false}),/repère la destination/);
});

test('map legend and title describe the actual city, local room or connected building',()=>{
 const street=mapPresentation();assert.equal(street.title,'Plan de la ville');assert.equal(street.height,104);assert.equal(street.legend,true);
 const hall=mapPresentation({building:'market'});assert.equal(hall.title,'Plan de la salle');assert.equal(hall.height,160);assert.equal(hall.legend,false);assert.match(hall.key,/retour à l’accueil/);
 const dao=mapPresentation({building:'dao',shared:true});assert.equal(dao.title,'Plan du bâtiment');assert.equal(dao.height,190);assert.equal(dao.legend,false);assert.match(dao.key,/sortie vers la rue/);
 const museum=mapPresentation({building:'museum',museum:true,shared:true});assert.equal(museum.title,'Plan du musée');
 const stair=mapPresentation({building:'dao',stair:true});assert.equal(stair.title,'Plan du passage');assert.match(stair.key,/palier/);
});

test('XBTC uses solved missions and resumes after reload without duplicating XP',async()=>{
 const {visit,answer,readProgress,xp}=await import('../public/game/city-life.mjs');
 const path=learningRoutes.find(route=>route.id==='xbtc');
 assert.deepEqual(path.stops,['simulation','wallet','museum']);
 const ids=buildings.map(b=>b.id);
 let progress=freshProgress();
 for(const id of path.stops){
  visit(progress,id,ids);
  assert.equal(answer(progress,id,-1),false);
  assert.equal(journeyStatus(path,progress).next,id);
  assert(answer(progress,id,quests[id].correct));
  const score=xp(progress);
  answer(progress,id,quests[id].correct);
  assert.equal(xp(progress),score);
  progress=readProgress(JSON.stringify(progress),ids);
 }
 assert.deepEqual(journeyStatus(path,progress),{done:3,total:3,next:null});
});

test('XBTC print requires all three quizzes and the local artwork label',async t=>{
 const {renderPrint}=await import('../public/game/city-xbtc.mjs');
 const path=learningRoutes.find(route=>route.id==='xbtc');
 let downloads=0;
 const nodes={
  canvas:{getContext:()=>new Proxy({},{get:()=>()=>{}}),toDataURL:()=> 'data:image/png;base64,AA=='},
  '#xbtcSave':{focus(){}},'#xbtcFeedback':{},'#xbtcLabels':{}
 };
 const panel={querySelector:id=>nodes[id]};
 const previous=globalThis.document;
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 globalThis.document={getElementById:()=>panel,createElement:()=>({click(){downloads++}})};
 const save=nodes['#xbtcSave'],labels=nodes['#xbtcLabels'];
 renderPrint(path,{solved:path.stops.slice(0,2)});
 assert(labels.hidden&&save.hidden);
 save.onclick();
 assert.equal(downloads,0);
 renderPrint(path,{solved:path.stops});
 assert(!labels.hidden);
 const choose=local=>labels.onclick({target:{matches:()=>true,hasAttribute:()=>local}});
 choose(false);
 assert(save.hidden);
 choose(true);
 assert(!save.hidden&&labels.hidden);
 save.onclick();
 assert.equal(downloads,1);
 renderPrint(null,freshProgress());
 assert(panel.hidden);
});
