import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
import {quests,journeyStatus,freshProgress} from '../public/game/city-life.mjs';
import {learningRoutes,guidanceText} from '../public/game/city-orientation.mjs';

test('five learning routes start at a distinct, walkable place and each stop has a quiz',()=>{
 assert.deepEqual(learningRoutes.map(j=>j.title),['Art et culture','Création','Crypto','Tech et IA','Finance']);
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
 assert.equal(starts.size,5);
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
