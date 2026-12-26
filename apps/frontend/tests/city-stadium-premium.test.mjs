import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,blocked,roads} from '../public/game/city-map.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {addStadiumPlace,stadiumArtPanel} from '../public/game/city-stadium-place.mjs';
import {wallPanel} from '../public/game/city-art.mjs';
import {entrancePlane,entranceDimensions} from '../public/game/city-entrance-layout.mjs';
test('the metropolitan landmark keeps the 48-asset registry and safe approach',()=>{
 const b=buildings.find(b=>b.id==='venues'),g=signatureBuilding(b);
 assert.equal(buildings.length,48);assert.equal(g.parts.reduce((n,p)=>n+p.i.length/3,0),2126);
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

// Intersect the actual exported indexed mesh, not a duplicate map or nominal
// aperture. The short rays sample the visible vestibule beyond the existing
// doorway; walk/transition gates have their own physical regression tests.
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const triangles=g=>g.parts.flatMap(p=>Array.from({length:p.i.length/3},(_,i)=>p.i.slice(i*3,i*3+3).map(j=>p.p.slice(j*3,j*3+3))));
function rayHit(origin,dir,t,limit){
 const [a,b,c]=t,e=minus(b,a),f=minus(c,a),h=cross(dir,f),det=dot(e,h);
 if(Math.abs(det)<1e-8)return false;
 const s=minus(origin,a),u=dot(s,h)/det;if(u< -1e-8||u>1+1e-8)return false;
 const q=cross(s,e),v=dot(dir,q)/det;if(v< -1e-8||u+v>1+1e-8)return false;
 const d=dot(f,q)/det;return d>=0&&d<=limit;
}
test('all four cardinal facade openings are genuinely clear and structurally bounded, with a complete roof fascia',()=>{
 const b=buildings.find(b=>b.id==='venues'),g=signatureBuilding(b),tris=triangles(g);
 let open=0,supported=0;
 for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const R=nx?b.w/2:b.depth/2,dir=[-nx,0,-nz],point=(u,y)=>[u*nz+(R+.2)*nx,y,-u*nx+(R+.2)*nz];
  for(const u of [-1.25,-.6,0,.6,1.25])for(const y of [.5,1.4,2.4,3.3]){
   assert(!tris.some(t=>rayHit(point(u,y),dir,t,1.6)),`cardinal aperture ${nx},${nz},${u},${y}`);open++;
  }
  for(const u of [-3.5,3.5])for(const y of [.5,1.4,2.4,3.3]){
   assert(tris.some(t=>rayHit(point(u,y),dir,t,1.6)),`solid reveal ${nx},${nz},${u},${y}`);supported++;
  }
 }
 assert.equal(open,80);assert.equal(supported,32);
 // The outer canopy has 48 connected quads; before it was only 48
 // triangles, leaving half of every upper cladding panel visually open.
 const fascia=tris.filter(t=>{const y=t.map(p=>p[1]);return Math.abs(Math.min(...y)-20.56)<1e-6&&Math.max(...y)>22.6&&Math.max(...y)<24});
 assert.equal(fascia.length,96);
 const edges=new Map(),key=p=>p.map(v=>v.toFixed(5)).join(',');
 for(const t of fascia){assert(Math.hypot(...cross(minus(t[1],t[0]),minus(t[2],t[0])))>1e-5);for(let i=0;i<3;i++){const id=[key(t[i]),key(t[(i+1)%3])].sort().join('|');edges.set(id,(edges.get(id)||0)+1);}}
 assert.equal([...edges.values()].filter(n=>n===2).length,96);assert.equal([...edges.values()].filter(n=>n===1).length,96);assert([...edges.values()].every(n=>n<=2));
 assert(tris.every(t=>t.flat().every(Number.isFinite)&&t.every(([x,y,z])=>Math.abs(x)<=b.w/2&&Math.abs(z)<=b.depth/2&&y>=0&&y<=b.height)));
 console.log('actual facade rays clear/support, complete fascia triangles',open,supported,fascia.length);
});
