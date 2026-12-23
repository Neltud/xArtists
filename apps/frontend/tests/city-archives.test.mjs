import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {moduleWorld} from '../public/game/city-museum-world.mjs';
import {insideBlocked,stationPoints,nearTerminal} from '../public/game/city-life.mjs';
import {archiveMeshGroups,archiveMeshCounts} from '../public/game/city-archives-pack.mjs';
import {archiveArchitecture,archiveObject} from '../public/game/city-archives.mjs';
import {inspectionDescription,inspectionSubject} from '../public/game/city-inspection.mjs';
import {galleryFixtures} from '../public/game/city-architectural-light.mjs';
const a=buildings.find(b=>b.id==='academy'),room=roomFor(a,'upper');
test('original scene is the actual Academy upper room, not a screenshot or separate menu',()=>{
 assert.equal(room.archiveScene,'academy-archives-of-civilizations');assert.equal(room.width,16);assert.equal(room.depth,24);assert(room.height>10);
 assert.equal(roomFor(a,'hall').archiveScene,undefined);assert.equal(moduleWorld(a).rooms.upper.room.archiveScene,room.archiveScene);
 assert.equal(room.portals[0].to,'hall');assert(!insideBlocked(room,room.entry.x,room.entry.z));
 assert.equal(room.objects.length,3);assert.equal(room.fixtures.filter(o=>o.kind==='column').length,8);
 for(const o of [...room.objects,...room.fixtures])assert(insideBlocked(room,o.x,o.z),o.kind);
 for(const s of stationPoints(room)){assert(!insideBlocked(room,s.x,s.z),s.label);assert(inspectionSubject(room,s));assert(inspectionDescription(room.objects[Number(s.id.at(-1))].kind).length>65)}
 assert(nearTerminal(room,room.terminal));assert(!insideBlocked(room,room.terminal.x,room.terminal.z));
 // A 0.3 m grid must find a continuous walkable path past the manuscript and into the terminal.
 const cell=.25,key=(x,z)=>x+','+z,xy=p=>[Math.round(p.x/cell),Math.round(p.z/cell)],start=xy(room.entry),goals=[room.terminal,...stationPoints(room)].map(xy),visited=new Set([key(...start)]),q=[start];
 for(let k=0;k<q.length;k++){const [x,z]=q[k];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,K=key(X,Z);if(!visited.has(K)&&!insideBlocked(room,X*cell,Z*cell)){visited.add(K);q.push([X,Z])}}}
 for(const g of goals)assert(visited.has(key(...g)),'unreachable '+g);
 assert.equal(galleryFixtures(room).length,4);
});
test('authored mesh pack has bounded geometry, correct indices, normals and material groups',()=>{
 assert(Object.values(archiveMeshCounts).reduce((a,b)=>a+b,0)<45000);
 assert(archiveMeshGroups.some(g=>g.material.includes('Gilt brass')));
 for(const g of archiveMeshGroups){
  const pos=Buffer.from(g.positions,'base64'),norm=Buffer.from(g.normals,'base64'),idx=Buffer.from(g.indices,'base64');
  assert.equal(pos.length,g.vertices*6);assert.equal(norm.length,g.vertices*3);assert.equal(idx.length,g.triangles*6);
  for(let i=0;i<idx.length;i+=2)assert(idx.readUInt16LE(i)<g.vertices);
  for(let i=0;i<pos.length;i+=6){assert(Math.abs(pos.readInt16LE(i))<=8000);assert(pos.readInt16LE(i+2)>=-250&&pos.readInt16LE(i+2)<10600);assert(Math.abs(pos.readInt16LE(i+4))<=12000)}
 }
 const m={p:[],tri(a,b,c){this.p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)},box(){for(let i=0;i<12;i++)this.tri([0,0,0],[0,0,0],[0,0,0])}};
 archiveArchitecture(m,room);const before=m.p.length/9;assert(before>archiveMeshCounts.architecture);
 for(const o of room.objects)assert(archiveObject(m,o));
 assert.equal(m.p.length/9-before,archiveMeshCounts.manuscript+archiveMeshCounts.armillary+archiveMeshCounts.ceramic);
 assert(m.normalOverrides.every(o=>o.start+o.normals.length<=m.p.length));
});
