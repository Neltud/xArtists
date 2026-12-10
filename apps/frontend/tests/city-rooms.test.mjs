import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {interiorFor,insideBlocked,stationPoints,nearTerminal,nearbyStation,freshProgress,readProgress,visit,inspectStation} from '../public/game/city-life.mjs';
import {roomFor,roomZones,nearbyRoomPortal,roomTransition,normalizeRoomZone,roomNames,secretLinks,secretPortal,nearbySecretPortal,secretTransition} from '../public/game/city-rooms.mjs';
import {inspectionSubject} from '../public/game/city-inspection.mjs';
function reachable(room,goal){const q=[room.entry],seen=new Set(["0:0"]);for(let i=0;i<q.length;i++){const p=q[i];if(Math.hypot(p.x-goal.x,p.z-goal.z)<.35)return true;for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){const x=p.x+dx,z=p.z+dz,k=Math.round((x-room.entry.x)/.25)+":"+Math.round((z-room.entry.z)/.25);if(!seen.has(k)&&!insideBlocked(room,x,z)){seen.add(k);q.push({x,z})}}}return false}
test('144 playable rooms, 192 reversible proximity transitions, 432 independent discovery keys',()=>{
 const ids=buildings.map(b=>b.id),seen=new Set(),p=freshProgress();let count=0,edges=0;
 assert.deepEqual(Object.keys(roomNames).sort(),[...ids].sort());
 for(const b of buildings){visit(p,b.id,ids);for(const zone of roomZones){
  const room=roomFor(b,zone);count++;assert(!insideBlocked(room,room.entry.x,room.entry.z));assert(reachable(room,room.terminal));
  assert.equal(!!room.quest,zone==='hall');
  for(const st of stationPoints(room)){assert(!insideBlocked(room,st.x,st.z)&&!nearTerminal(room,st)&&!nearbyRoomPortal(room,st)&&reachable(room,st),st.id);assert(!seen.has(st.id));seen.add(st.id);assert(inspectionSubject(room,st));assert(inspectStation(p,room,st));assert.equal(inspectStation(p,room,st),null)}
  for(const door of room.portals){assert(reachable(room,door)&&!insideBlocked(room,door.x,door.z)&&!nearTerminal(room,door)&&!nearbyStation(room,door));const t=roomTransition(b,room,door);assert.equal(t.room.zone,door.to);assert.equal(roomTransition(b,t.room,t.spawn).room.zone,zone);edges++}
 }}
 assert.equal(count,144);assert.equal(edges,192);assert.equal(seen.size,432);assert.equal(readProgress(JSON.stringify(p),ids).inspected.length,432);
});
test('legacy hall inspection keys and invalid room links remain compatible',()=>{
 const b=buildings.find(b=>b.id==='museum'),hall=roomFor(b,'hall');
 assert.deepEqual(stationPoints(hall),stationPoints(interiorFor(b)));assert.equal(normalizeRoomZone('../../wallet'),'hall');assert.equal(roomFor(b,'unknown').zone,'hall');
 assert.equal(roomTransition(b,hall,hall.entry),null);
 const p=readProgress(JSON.stringify({visited:['museum'],solved:[],inspected:['museum:0','museum:wing:1','museum:upper:2','museum:bad:1','museum:wing:9','unknown:0']}),['museum']);
 assert.deepEqual(p.inspected,['museum:0','museum:wing:1','museum:upper:2']);
 assert.equal(inspectionSubject(roomFor(b,'upper'),{id:'museum:wing:1'}),null);
});
test('eight secret endpoints are accessible, key-gated, reversible and disabled inside embeds',()=>{
 let count=0;
 for(const link of secretLinks)for(const id of [link.a,link.b]){
  const b=buildings.find(b=>b.id===id),room=roomFor(b,'upper'),door=secretPortal(room,[]);
  assert(door&&!door.unlocked);assert(reachable(room,door));assert(!insideBlocked(room,door.x,door.z)&&!nearTerminal(room,door)&&!nearbyStation(room,door)&&!nearbyRoomPortal(room,door));
  assert.equal(secretTransition(buildings,b,room,door,[]),null);
  assert.equal(secretTransition(buildings,b,room,door,['wallet']),null);
  assert.equal(secretPortal(room,[link.a],true),null);
  assert.equal(secretTransition(buildings,b,room,door,[link.a],true),null);
  assert.equal(nearbySecretPortal(room,{x:NaN,z:0},[link.a]),null);
  assert.equal(secretPortal(roomFor(b,'hall'),[link.a]),null);
  const t=secretTransition(buildings,b,room,door,[link.a]);assert(t&&t.building.id===door.to&&t.room.zone==='upper');
  assert(!insideBlocked(t.room,t.spawn.x,t.spawn.z));
  const back=secretTransition(buildings,t.building,t.room,t.spawn,[link.a]);assert.equal(back.building.id,id);
  assert.equal(secretTransition(buildings,b,room,room.entry,[link.a]),null);count++;
 }
 assert.equal(count,8);
});
