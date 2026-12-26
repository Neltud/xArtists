import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
import {museumWorld,connectorWalkable} from '../public/game/city-museum-world.mjs';
import {roomExitGuide,connectorExitGuide,interiorSegmentClear,indoorExitCue} from '../public/game/city-exit-guidance.mjs';
function validate(guide,walkable){
 assert.ok(guide?.path.length>=2);
 assert.deepEqual(guide.path.at(-1),guide.goal);
 for(let i=1;i<guide.path.length;i++)assert.ok(interiorSegmentClear(guide.path[i-1],guide.path[i],walkable));
}
test('real room entry and return routes across all authored modules stay on walkable floor',()=>{
 let total=0;const failures=[];
 for(const b of buildings)for(const zone of roomZonesFor(b)){
  const r=roomFor(b,zone),start=r.entry,guide=roomExitGuide(r,start);
  if(!guide?.path.length){failures.push(b.id+':'+zone+':'+JSON.stringify({start,goal:guide?.goal}));continue}
  validate(guide,(x,z)=>!insideBlocked(r,x,z));total++;
 }
 assert.deepEqual(failures,[]);assert.ok(total>=144);
});
test('route takes a real detour around centered obstruction',()=>{
 const room={width:12,depth:12,objects:[{x:0,z:0,w:4,d:2}],fixtures:[],terminal:{x:0,z:-20},exit:{x:0,z:5}};
 const start={x:0,z:-4},guide=roomExitGuide(room,start);
 assert.equal(interiorSegmentClear(start,room.exit,(x,z)=>!insideBlocked(room,x,z)),false);
 validate(guide,(x,z)=>!insideBlocked(room,x,z));assert.ok(guide.path.length>2);
});
test('sealed gap and invalid start fail closed rather than pretending a route',()=>{
 const room={width:12,depth:12,objects:[{x:0,z:0,w:12,d:2}],terminal:{z:-20},exit:{x:0,z:5}};
 const start={x:0,z:-4},guide=roomExitGuide(room,start);
 assert.deepEqual(guide.path,[]);assert.match(indoorExitCue(guide,start,0),/non calculé/);
 assert.equal(roomExitGuide(room,{x:NaN,z:0}),null);
});
test('actual continuous corridors return to hall without cutting across their walls',()=>{
 const museum=buildings.find(b=>b.id==='museum'),world=museumWorld(museum);
 for(const p of Object.values(world.links)){
  const start=p.vestibules.find(v=>v.zone===p.zone);
  const guide=connectorExitGuide(p,start);
  validate(guide,(x,z)=>connectorWalkable(p,x,z));assert.deepEqual(guide.goal,{x:p.vestibules[0].x,z:p.vestibules[0].z});
 }
});
test('near exit requests physical passage; cue rotates with camera',()=>{
 const room={width:10,depth:10,objects:[],terminal:{z:-20},exit:{x:0,z:4}},start={x:0,z:2};
 const g=roomExitGuide(room,start);
 assert.match(indoorExitCue(g,start,0),/↓/);
 assert.match(indoorExitCue(g,start,Math.PI),/↑/);
 assert.match(indoorExitCue(roomExitGuide(room,room.exit),room.exit,0),/franchis/);
});

test('1044 representative accepted walking positions across all authored rooms have a collider-checked way out',()=>{
 let count=0;const failures=[];
 for(const b of buildings)for(const zone of roomZonesFor(b)){
  const r=roomFor(b,zone);
  for(const x of [-.32,0,.32])for(const z of [-.32,0,.32]){
   const p={x:x*r.width,z:z*r.depth};if(insideBlocked(r,p.x,p.z))continue;
   const g=roomExitGuide(r,p);count++;
   if(!g?.path.length){failures.push(b.id+':'+zone+':'+JSON.stringify(p));continue}
   validate(g,(x,z)=>!insideBlocked(r,x,z));
  }
 }
 assert.ok(count>=1044);assert.deepEqual(failures,[]);
});
test('reuses a verified route as the player walks, without retaining mutable position references',()=>{
 const room={width:12,depth:12,objects:[{x:0,z:0,w:4,d:2}],fixtures:[],terminal:{x:0,z:-20},exit:{x:0,z:5}};
 const p={x:0,z:-4},first=roomExitGuide(room,p);
 p.z=-3.6;assert.equal(first.path[0].z,-4);
 const next=roomExitGuide(room,p,first);
 validate(next,(x,z)=>!insideBlocked(room,x,z));assert.deepEqual(next.path[0],p);
});
