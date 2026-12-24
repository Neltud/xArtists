import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,blocked,roads} from '../public/game/city-map.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {addStadiumPlace,stadiumArtPanel} from '../public/game/city-stadium-place.mjs';
import {wallPanel} from '../public/game/city-art.mjs';
import {entrancePlane,entranceDimensions} from '../public/game/city-entrance-layout.mjs';
test('the metropolitan landmark keeps the 48-asset registry and safe approach',()=>{
 const b=buildings.find(b=>b.id==='venues'),g=signatureBuilding(b);
 assert.equal(buildings.length,48);assert.equal(g.parts.reduce((n,p)=>n+p.i.length/3,0),1924);
 assert.equal(b.w,128);assert.equal(b.depth,96);assert.equal(b.height,27);
 assert.deepEqual(b.door,{x:-258,z:58.4});
 assert(roads.some(r=>r.id==='stadium-approach'));
 for(let z=b.door.z;z<=b.door.z+25;z+=.2)assert(!blocked(b.door.x,z,.65));
 assert(entranceDimensions(b).width>2.66);assert(entrancePlane(b)>b.z+b.depth/2);
});
test('new plaza is flush, mounted lettering has a real lintel, and artwork is a small tablet',()=>{
 const b=buildings.find(b=>b.id==='venues'),boxes=[],quads=[],m={box(...a){boxes.push(a)},quad(...a){quads.push(a)}};
 addStadiumPlace(m,b);assert(boxes.length>40&&boxes.length<120);assert(quads.length>80&&quads.length<350);
 const z=b.z+b.depth/2,door=entrancePlane(b);
 for(const [x,y,zz,w,h,d,c] of boxes){
  assert([x,y,zz,w,h,d,...c].every(Number.isFinite));
  if(y<.15)assert(y+h<.145);
  else if(zz>z+.15){assert(y>3.25&&zz+d/2<door+.4);}
 }
 for(const v of quads)assert(v.slice(0,4).flat().every(Number.isFinite));
 assert.deepEqual(wallPanel(b),stadiumArtPanel(b));assert(wallPanel(b).w<4);
});
import {stadiumFraming} from '../public/game/city-stadium-place.mjs';
test('landmark camera frames the roof without taking over other views',()=>{
 const b=buildings.find(b=>b.id==='venues'),p={x:b.x,z:b.door.z+26};
 const desktop=stadiumFraming(b,p,0,1.8),mobile=stadiumFraming(b,p,0,.8);
 assert(desktop.rise>8&&mobile.fov>desktop.fov);
 assert.equal(stadiumFraming(b,p,Math.PI,1.8),null);
 assert.equal(stadiumFraming(b,b.door,0,1.8),null);
 assert.equal(stadiumFraming(b,{x:b.x+40,z:p.z},0,1.8),null);
 assert.equal(stadiumFraming(b,{x:b.x,z:b.door.z+44},0,1.8),null);
});

import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
test('grand concourse is room-scale, accessible and preserves the quick arena entry/exit',()=>{
 const b=buildings.find(b=>b.id==='venues'),r=roomFor(b,'hall');
 assert.deepEqual([r.width,r.depth,r.height],[34,30,9.2]);assert.equal(r.title,'Grand foyer des tribunes');
 assert(!insideBlocked(r,r.entry.x,r.entry.z));assert(!insideBlocked(r,r.exit.x,r.exit.z));assert(!insideBlocked(r,r.terminal.x,r.terminal.z));
 assert(r.portals.every(p=>!insideBlocked(r,p.x,p.z)));
});

import {stadiumFans,stadiumFanDialogue} from '../public/game/city-stadium-place.mjs';
test('stadium plaza hosts 12 stable moving visitors outside the central walking lane',()=>{
 const b=buildings.find(b=>b.id==='venues');
 for(let t=0;t<45;t+=.25){const a=stadiumFans(b,t,blocked),c=stadiumFans(b,t+.25,blocked);assert.equal(a.length,12);assert.deepEqual(a,stadiumFans(b,t,blocked));for(let i=0;i<a.length;i++){assert(Math.abs(a[i].x-b.x)>9);assert(!blocked(a[i].x,a[i].z,.65));assert(Math.hypot(a[i].x-c[i].x,a[i].z-c[i].z)<.12);assert.equal(stadiumFanDialogue(a[i]).destination,'venues');}}
});
