import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {secretPathSite,secretPathSession,secretPathDay,secretPathCenter,secretPathFixtures,secretPathClosedRect,secretPathBlocked,secretPathNear,secretPathCartelNear,secretPathFraming,SECRET_PATH_SEGMENTS,SECRET_PATH_STEP} from '../public/game/city-secret-path.mjs';
import {addSecretPath} from '../public/game/city-secret-path-geometry.mjs';
import {bounds,buildings,parcels,roads,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {waterMemoryBlocked} from '../public/game/city-water-memory.mjs';
test('UTC daily construction is stable, monotonic, exactly one segment each new day and bounded',()=>{
 const start=Date.parse('2026-12-24T00:00:00Z');
 for(let i=0;i<15;i++){const d=new Date(start+i*86400000),a=secretPathDay(d),b=secretPathDay(new Date(d.getTime()+86399999));
  assert.deepEqual(a,b);assert.equal(a.open,Math.min(i+1,SECRET_PATH_SEGMENTS));assert.equal(a.endX,secretPathSite.startX-a.open*SECRET_PATH_STEP);
 }
 assert.equal(secretPathDay('2026-12-23').open,1);assert.equal(secretPathDay('2026-12-25').open,2);
 assert.equal(secretPathDay('2026-02-31').open,1);assert.equal(secretPathDay('2035-01-01').open,10);
 assert.equal(secretPathDay('incorrect').open,1);
});
test('opened lane centres are actually walkable while future segments and cars cannot enter',()=>{
 for(let i=1;i<=SECRET_PATH_SEGMENTS;i++){
  const state={open:i,endX:secretPathSite.startX-i*SECRET_PATH_STEP};
  for(let j=0;j<SECRET_PATH_SEGMENTS;j++){
   const x=secretPathSite.startX-j*SECRET_PATH_STEP-SECRET_PATH_STEP*.5,z=secretPathCenter(x);
   // Independent samples on both fields; a closed road cannot be bypassed
   // along either side within the reserved territory.
   for(const Z of [z,z-4,z+4,secretPathSite.rect[1]+1,secretPathSite.rect[3]-1]){
    assert.equal(secretPathBlocked(x,Z,.65,{state}),j>=i,[i,j,x,Z].join(','));
    assert(secretPathBlocked(x,Z,2.2,{state,vehicle:true}));
   }
  }
  for(const p of secretPathFixtures(state))assert(secretPathBlocked(p.x,p.z,.65,{state}),p.kind);
  // Old public land outside the authored terrain remains untouched.
  const [x0,z0,x1,z1]=secretPathSite.rect,x=secretPathSite.endX+2;
  for(const [X,Z] of [[x,z0-1.6],[x,z1+1.6],[x0-1.6,secretPathCenter(x)],[x1+1.6,secretPathCenter(x)]])
   assert(!secretPathBlocked(X,Z,.65,{state}));
  assert.deepEqual(secretPathClosedRect(state),i===10?null:[x0,z0,state.endX,z1]);
  // Explicit audit repro: x=-280 is future on J0/J1, both lateral lanes blocked.
  if(i<=2)for(const Z of [-92.221,-100.221,secretPathCenter(-280)])assert(secretPathBlocked(-280,Z,.65,{state}));
 }
 const first=secretPathDay('2026-12-24'),second=secretPathDay('2026-12-25'),X=secretPathSite.startX-12;
 for(const Z of [secretPathCenter(X),secretPathCenter(X)-4,secretPathCenter(X)+4]){
  assert(secretPathBlocked(X,Z,.65,{state:first}));assert(!secretPathBlocked(X,Z,.65,{state:second}));assert(secretPathBlocked(X,Z,2.2,{state:second,vehicle:true}));
 }
 const route=findRoute({x:0,z:0},secretPathSite.door);assert(route.length>1);assert(route.every((p,i)=>!i||segmentClear(route[i-1],p,.75)));
 assert(!blocked(secretPathSite.door.x,secretPathSite.door.z));assert(secretPathCartelNear(secretPathSite.door));
 for(let x=secretPathSite.startX-.4;x>=secretPathSession.endX+.8;x-=.35){assert(!blocked(x,secretPathCenter(x),.65),String(x));assert(secretPathNear({x,z:secretPathCenter(x)}))}
 assert(blockedVehicle(secretPathSite.startX-2,secretPathCenter(secretPathSite.startX-2)));
 // Verify the actual city-map integration uses the same session reservation
 // (not merely the custom-date helper above).
 if(secretPathSession.open<10){
  const x=secretPathSession.endX-3,z=secretPathCenter(x);
  for(const Z of [z,z-4,z+4])assert(blocked(x,Z,.65),['actual map',x,Z].join(','));
  // The old water-memory retaining terrain still has its own collision
  // near x=-269. Preserve it; also verify genuinely free ground farther west.
  const outside=secretPathSite.rect[3]+1.6;
  assert(!secretPathBlocked(x,outside,.65));assert.equal(blocked(x,outside,.65),waterMemoryBlocked(x,outside,.65));
  assert(!blocked(-300,outside,.65));
 }

});
test('new rural terrain is separate from all existing building parcels and road ribbons',()=>{
 assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 const [x0,z0,x1,z1]=secretPathSite.rect;assert(x0>bounds.minX&&x1<bounds.maxX&&z0>bounds.minZ&&z1<bounds.maxZ);
 for(const p of parcels){const q=p.rect;assert(x1<=q[0]||x0>=q[2]||z1<=q[1]||z0>=q[3],p.id)}
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const [a,b]=road.path[i-1],[c,d]=road.path[i],n=Math.ceil(Math.hypot(c-a,d-b)/.4);
  for(let j=0;j<=n;j++)assert(!secretPathBlocked(a+(c-a)*j/n,b+(d-b)*j/n,road.width/2,{vehicle:true}),road.id);
 }
});
test('real procedural road, poles and sag cables grow each day within static mobile budget',()=>{
 let last=0;
 for(let i=1;i<=10;i++){
  const state={open:i,endX:secretPathSite.startX-i*SECRET_PATH_STEP};let tris=0;const points=[];
  const boxes=[];const m={quad(a,b,c,d){points.push(a,b,c,d);tris+=2},tri(a,b,c){points.push(a,b,c);tris++},box(x,y,z,w,h,d){assert(w>0&&h>0&&d>0);boxes.push({x,y,z,w,h,d});points.push([x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2]);tris+=10},prism(x,y,z,r,h,c,n=12,topR=r){assert(r>0&&h>0&&topR>0);points.push([x-r,y,z-r],[x+r,y+h,z+r]);tris+=3*n}};
  addSecretPath(m,state);assert(tris>last&&tris<9500,String(tris));last=tris;
  for(const p of points)assert(p.every(Number.isFinite));
  assert(points.some(p=>p[0]<bounds.minX&&p[1]>5),'decorative moon');
  assert(points.some(p=>p[1]>3&&p[2]>secretPathCenter(p[0])+2.5),'left cable poles');
  const closed=secretPathClosedRect(state);if(closed){
   const [x0,z0,x1,z1]=closed,rails=boxes.filter(b=>b.y===.62||b.y===.88);
   // All four sides of reserved land visibly delimited by rails, not a lane-only marker.
   assert(rails.some(b=>Math.abs(b.x-x1)<.1&&b.d>3));
   assert(rails.some(b=>Math.abs(b.x-x0)<.1&&b.d>15));
   for(const z of [z0,z1])assert(rails.some(b=>Math.abs(b.z-z)<.1&&b.w>=SECRET_PATH_STEP-.2));
   assert(rails.every(b=>b.x-b.w/2>=x0&&b.x+b.w/2<=x1&&b.z-b.d/2>=z0&&b.z+b.d/2<=z1));
  }
 }
});
test('source remains byte-identical with horizontal non-cropped presentation and optional framing',()=>{
 const img=readFileSync(new URL('../public/game/art/secret-path-2019.jpg',import.meta.url)),meta=JSON.parse(readFileSync(new URL('../public/game/art/secret-path-2019.json',import.meta.url),'utf8'));
 assert.equal(createHash('sha256').update(img).digest('hex'),secretPathSite.sourceSha256);assert.equal(meta.sha256,secretPathSite.sourceSha256);assert.equal(meta.sourceDate,'2019-05-03');
 const f=secretPathFraming(secretPathSite.door,Math.PI/2);assert(f&&f.blend===1);assert(f.center[0]<f.eye[0]);const wide=secretPathFraming(secretPathSite.door,Math.PI/2,secretPathSession,4.1);assert(2*Math.atan(Math.tan(wide.fov/2)*4.1)<=Math.PI*88/180+1e-8);
 assert.equal(secretPathFraming({x:0,z:0},Math.PI/2),null);assert.equal(secretPathFraming(secretPathSite.door,-Math.PI/2).blend,0);
 const js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../public/game/city-interface.css',import.meta.url),'utf8');
 for(const id of ['secretPathDialog','secretPathContinue','secretPathProgress','secretPathRoute','secretPathFade'])assert(html.includes('id="'+id+'"'));
 assert(js.includes('addSecretPath(m)'));assert(js.includes('secretPathCartelNear(player)'));assert(js.includes("locationParams.get('place')===secretPathSite.id"));assert(css.includes('object-fit:contain'));
 assert(!js.slice(js.indexOf('function openSecretPathDialog'),js.indexOf('for(const site of civicLandmarks){const go=document.createElement')).includes('fetch('));
});
