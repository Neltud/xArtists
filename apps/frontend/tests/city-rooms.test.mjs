import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {interiorFor,insideBlocked,stationPoints,nearTerminal,nearbyStation,freshProgress,readProgress,visit,inspectStation} from '../public/game/city-life.mjs';
import {roomFor,roomZonesFor,nearbyRoomPortal,roomTransition,normalizeRoomZone,roomNames,museumLocation,nearMuseumExit} from '../public/game/city-rooms.mjs';
import {inspectionSubject} from '../public/game/city-inspection.mjs';
function reachable(room,goal){const q=[room.entry],seen=new Set(["0:0"]);for(let i=0;i<q.length;i++){const p=q[i];if(Math.hypot(p.x-goal.x,p.z-goal.z)<.35)return true;for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){const x=p.x+dx,z=p.z+dz,k=Math.round((x-room.entry.x)/.25)+":"+Math.round((z-room.entry.z)/.25);if(!seen.has(k)&&!insideBlocked(room,x,z)){seen.add(k);q.push({x,z})}}}return false}
test('146 playable rooms, 196 reversible transitions, 438 independent discovery keys',()=>{
 const ids=buildings.map(b=>b.id),seen=new Set(),p=freshProgress();let count=0,edges=0;
 assert.deepEqual(Object.keys(roomNames).sort(),[...ids].sort());
 for(const b of buildings){visit(p,b.id,ids);for(const zone of roomZonesFor(b)){
  const room=roomFor(b,zone);count++;assert(!insideBlocked(room,room.entry.x,room.entry.z));assert(reachable(room,room.terminal));
  assert.equal(!!room.quest,zone==='hall');
  for(const st of stationPoints(room)){assert(!insideBlocked(room,st.x,st.z)&&!nearTerminal(room,st)&&!nearbyRoomPortal(room,st)&&reachable(room,st),st.id);assert(!seen.has(st.id));seen.add(st.id);assert(inspectionSubject(room,st));assert(inspectStation(p,room,st));assert.equal(inspectStation(p,room,st),null)}
  for(const door of room.portals){assert(reachable(room,door)&&!insideBlocked(room,door.x,door.z)&&!nearTerminal(room,door)&&!nearbyStation(room,door));const t=roomTransition(b,room,door);assert.equal(t.room.zone,door.to);assert.equal(roomTransition(b,t.room,t.spawn).room.zone,zone);edges++}
 }}
 assert.equal(count,146);assert.equal(edges,196);assert.equal(seen.size,438);assert.equal(readProgress(JSON.stringify(p),ids).inspected.length,438);
});
test('legacy hall inspection keys and invalid room links remain compatible',()=>{
 const b=buildings.find(b=>b.id==='museum'),hall=roomFor(b,'hall');
 assert.deepEqual(stationPoints(hall).map(({id,label})=>({id,label})),stationPoints(interiorFor(b)).map(({id,label})=>({id,label})));assert.equal(normalizeRoomZone('../../wallet'),'hall');assert.equal(roomFor(b,'unknown').zone,'hall');
 assert.equal(roomTransition(b,hall,hall.entry),null);
 const p=readProgress(JSON.stringify({visited:['museum'],solved:[],inspected:['museum:0','museum:wing:1','museum:upper:2','museum:bad:1','museum:wing:9','unknown:0']}),['museum']);
 assert.deepEqual(p.inspected,['museum:0','museum:wing:1','museum:upper:2']);
 assert.equal(inspectionSubject(roomFor(b,'upper'),{id:'museum:wing:1'}),null);
});

test('museum entry, numbered corridor doors and street exit are reachable and distinct',()=>{
 const b=buildings.find(b=>b.id==='museum'),hall=roomFor(b);
 assert.equal(museumLocation(hall,hall.entry),'Entrée');
 assert.equal(museumLocation(hall,{x:0,z:0}),'Couloir');
 assert.equal(museumLocation(hall,hall.terminal),'Fond du couloir');
 assert.deepEqual(hall.portals.map(p=>p.number),['01','02','03','04']);
 assert.deepEqual(hall.portals.map(p=>p.side),[-1,1,-1,1]);
 assert.equal(new Set(hall.portals.map(p=>p.to)).size,4);
 assert(reachable(hall,hall.exit));
 assert(nearMuseumExit(hall,hall.exit));
 assert(!nearMuseumExit(hall,hall.entry));
 const other=buildings.find(b=>b.id==='market');
 assert.equal(roomFor(other,'cabinet').zone,'hall');
 assert.deepEqual(readProgress(JSON.stringify({visited:['museum','market'],inspected:['museum:cabinet:0','museum:modern:1','market:cabinet:0']}),['museum','market']).inspected,['museum:cabinet:0','museum:modern:1']);
})
