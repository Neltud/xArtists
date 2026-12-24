import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {museumWorld} from '../public/game/city-museum-world.mjs';
import {insideBlocked,stationPoints,nearTerminal,nearbyStation,inspectStation,freshProgress,visit} from '../public/game/city-life.mjs';
import {artWallFrames} from '../public/game/city-art-wall.mjs';
import {inspectionDescription,inspectionSubject} from '../public/game/city-inspection.mjs';
import {galleryFixtures} from '../public/game/city-architectural-light.mjs';
import {addMaterialGalleryArchitecture,addMaterialGalleryObject,materialGalleryId} from '../public/game/city-material-gallery.mjs';
const museum=buildings.find(b=>b.id==='museum'),r=roomFor(museum,'modern');
test('the original gallery preserves its real door, room dimensions, independent art wall and terminal',()=>{
 assert.equal(r.materialScene,materialGalleryId);assert.equal(r.width,14);assert.equal(r.depth,16);assert.equal(r.height,4.55);assert(r.height<museumWorld(museum).rooms.upper.y-.15);
 assert.equal(museumWorld(museum).rooms.modern.room.materialScene,materialGalleryId);
 assert.equal(r.portals[0].to,'hall');assert(!insideBlocked(r,r.entry.x,r.entry.z));
 assert.equal(artWallFrames(r).length,4);assert(!insideBlocked(r,r.terminal.x,r.terminal.z));assert(nearTerminal(r,r.terminal));
 assert.equal(roomFor(museum,'wing').materialScene,undefined);assert.equal(roomFor(museum,'upper').materialScene,undefined);
 assert.equal(galleryFixtures(r).length,4);
 const p=freshProgress();visit(p,'museum',buildings.map(b=>b.id));
 for(const [i,s] of stationPoints(r).entries()){
  const o=r.objects[i];assert(!insideBlocked(r,s.x,s.z));assert(insideBlocked(r,o.x,o.z));assert.equal(nearbyStation(r,s).id,s.id);assert(inspectionSubject(r,s));assert(inspectionDescription(o.kind).length>65);
  assert(inspectStation(p,r,s));assert.equal(inspectStation(p,r,s),null);
 }
 const unit=.25,key=(x,z)=>x+','+z,xy=p=>[Math.round(p.x/unit),Math.round(p.z/unit)],start=xy(r.entry),goals=[r.terminal,...stationPoints(r)].map(xy),visited=new Set([key(...start)]),q=[start];
 for(let k=0;k<q.length;k++){const [x,z]=q[k];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz,K=key(X,Z);if(!visited.has(K)&&!insideBlocked(r,X*unit,Z*unit)){visited.add(K);q.push([X,Z])}}}
 for(const g of goals)assert(visited.has(key(...g)),'unreachable '+g);
});
function mock(){let tris=0;const xyz=[];return {xyz,get triangles(){return tris},tri(a,b,c,color){for(const p of [a,b,c]){assert.equal(p.length,3);assert(p.every(Number.isFinite));xyz.push(...p)}assert(color.every(v=>Number.isFinite(v)&&v>=0&&v<=1));tris++},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)},box(x,y,z,w,h,d,c){assert([x,y,z,w,h,d].every(Number.isFinite));for(const X of [-w/2,w/2])for(const Y of [0,h])for(const Z of [-d/2,d/2])xyz.push(x+X,y+Y,z+Z);tris+=12;assert(c.every(v=>Number.isFinite(v)))},prism(x,y,z,r,h,c,n=12,topR=r){assert([x,y,z,r,h,n,topR].every(Number.isFinite));assert(Number.isInteger(n)&&n>=3);xyz.push(x-r,y,z-r,x+r,y+h,z+r);tris+=n*3;assert(c.every(v=>Number.isFinite(v)))}}}
test('real gallery meshes are finite, bounded and three genuinely different original sculptures',()=>{
 const a=mock();addMaterialGalleryArchitecture(a,r);assert(a.triangles>750&&a.triangles<8000);
 assert(a.xyz.every((v,i)=>i%3===0?Math.abs(v)<7.2:i%3===1?v>=-.3&&v<=r.height+.1:Math.abs(v)<=8.2));
 const counts=[];
 for(const o of r.objects){const m=mock();assert(addMaterialGalleryObject(m,o));counts.push(m.triangles);assert(m.triangles>100&&m.triangles<5000);assert(m.xyz.every((v,i)=>i%3===0?Math.abs(v-o.x)<=o.w/2+.03:i%3===1?v>=0&&v<=o.h+.05:Math.abs(v-o.z)<=o.d/2+.03));}
 assert.equal(new Set(counts).size,3);
});
