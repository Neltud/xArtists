import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {buildings,parcels,roads,bounds,gardenSites,exhibitionSites,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {roomFor,roomTransition,nearMuseumExit} from '../public/game/city-rooms.mjs';
import {insideBlocked,insideMove,stationPoints,nearTerminal} from '../public/game/city-life.mjs';
import {enclosedRoomCamera,roomCameraBlocked} from '../public/game/city-camera.mjs';
import {ceilingVisible} from '../public/game/city-interior-finishes.mjs';
import {packArchitecturalLights} from '../public/game/city-architectural-light.mjs';
import {addLibraryArchitecture,addLibraryVault,addLibraryFixture,addLibraryObject,addLibraryExterior,libraryLightFixtures} from '../public/game/city-library.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import {civicLandmarks} from '../public/game/city-civic-landmarks.mjs';
import {outdoorArtWalk} from '../public/game/city-outdoor-art.mjs';
import {waterMemoryMapAreas} from '../public/game/city-water-memory.mjs';
import {silverMoon,addSilverMoon} from '../public/game/city-silver-moon.mjs';
const b=buildings.find(b=>b.id==='editions'),r=roomFor(b,'hall');
const digest=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const rect=q=>[q.x-q.w/2,q.z-q.depth/2,q.x+q.w/2,q.z+q.depth/2];
const code=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
// Execute exactly the game's original mesh builder (no browser or external asset).
const meshCode=code.slice(code.indexOf('function mesh(){'),code.indexOf('// X Dimension: static'));
const mesh=new Function('mul',meshCode+';return mesh()');
const M=()=>mesh((c,k)=>c.map(x=>x*k));
function extent(m){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<m.p.length;i++){assert(Number.isFinite(m.p[i]));const a=i%3;lo[a]=Math.min(lo[a],m.p[i]);hi[a]=Math.max(hi[a],m.p[i]);}return{lo,hi};}
test('relocation of editions and isolated Academy survey: actual library footprint, 48 buildings, 51 parcels, 12 routes',()=>{
 assert.equal(b.id,'editions');assert.equal(b.path,'/explore/editions');
 assert.deepEqual([b.x,b.z,b.w,b.depth,b.height],[83,71,30,36,13.5]);
 assert.deepEqual([r.width,r.depth,r.height],[28,34,12]);assert.equal(r.width*r.depth,952);
 assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 // The separate Academy expansion changes only its own surveyed plot.
 const a=buildings.find(q=>q.id==='academy'),ap=parcels.find(q=>q.buildingId==='academy');
 assert.deepEqual([a.x,a.z,a.w,a.depth,a.height,a.door],[-41,-20,12.4,14,17.6,{x:-41,z:-10.6}]);
 assert.deepEqual(ap.rect,[a.x-a.w/2-.65,a.z-a.depth/2-.65,a.x+a.w/2+.65,a.z+a.depth/2+2.4]);
 const predecessorBuildings=buildings.map(q=>q.id==='academy'?{...q,z:-17,w:10,depth:8,height:12}:q);
 const predecessorParcels=parcels.map(q=>q.buildingId==='academy'?{...q,rect:[-41-10/2-.65,-17-8/2-.65,-41+10/2+.65,-17+8/2+2.4]}:q);
 // Separate P0 road correction: only the surveyed connector-0 path bends
 // around the Parliament vehicle collider. All other road fields/IDs and
 // all other paths must still match the exact predecessor digest.
 assert.deepEqual(roads.find(q=>q.id==='connector-0').path,[[-84,-51],[-85,-26],[-84,0],[-83,27],[-86,31],[-85.8,41],[-84,49]]);
 const predecessorRoads=roads.map(q=>q.id==='connector-0'?{...q,path:[[-84,-51],[-85,-26],[-84,0],[-83,27],[-84,49]]}:q);
 assert.equal(digest(predecessorBuildings.filter(q=>q.id!=='editions')),'c2dc4c5b5cc1b4ce061143ebac2dd2390c8dd9fafdafd4f10cb1c0a5906ec323');
 assert.equal(digest(predecessorParcels.filter(q=>q.buildingId!=='editions')),'fc032c4228dfacaa2880f918f1f7af8b6581d2c522e5d4e2a6d99738fb80de24');
 assert.equal(digest(predecessorRoads),'fd61dab19181ca37225f4ab636272675fa94e250feda0715bfacc1e6562440c0');
 assert.equal(digest(bounds),'98166515f8e9ca8c04313ccf0b354b0ab69865c11de545342ea7eec680d816c1');
 const lot=parcels.find(q=>q.buildingId===b.id).rect;
 for(const p of parcels.filter(q=>q.buildingId!==b.id))assert(!overlap(lot,p.rect),p.id);
 for(const p of [...shoppingSites,...gardenSites,...civicLandmarks])assert(!overlap(lot,rect(p)),p.id);
 for(const p of waterMemoryMapAreas)assert(!overlap(lot,p.rect),p.id);
 assert(!overlap(lot,outdoorArtWalk.rect));
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const a=road.path[i-1],z=road.path[i],h=road.width/2+.75;
  assert(!overlap(lot,[Math.min(a[0],z[0])-h,Math.min(a[1],z[1])-h,Math.max(a[0],z[0])+h,Math.max(a[1],z[1])+h]),road.id);
 }
 for(const p of exhibitionSites)assert(!overlap(lot,[p.x-2,p.z-2,p.x+2,p.z+2]),p.id);
});
test('preserve actual Lune d’argent terrace/central aisle, check encoded source geometry not just doorway',()=>{
 const m=M();addSilverMoon(m);const [x0,z0,x1,z1]=rect(b);
 for(let i=0;i<m.p.length;i+=9){
  const vs=[0,3,6].map(q=>m.p.slice(i+q,i+q+3));const xs=vs.map(q=>q[0]),ys=vs.map(q=>q[1]),zs=vs.map(q=>q[2]);
  if(Math.max(...ys)>.08)assert(!overlap([x0,z0,x1,z1],[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]),'lunar authored scenery');
 }
 const {x,z}=silverMoon.door;for(let dz=-5;dz<=7;dz++)for(let dx=-2;dx<=2;dx++)assert(!blocked(x+dx,z+dz,.28));
});
test('real GPS paths pedestrian and vehicle reach the relocated door and actual old services still have clear approaches',()=>{
 for(const mode of [false,true]){
  const p=findRoute({x:0,z:0},b.door,mode);assert(p.length>1);
  assert(p.every((q,i)=>!i||segmentClear(p[i-1],q,mode?2.2:.75,mode)));
  const dest=p.at(-1);assert(mode?!blockedVehicle(dest.x,dest.z):Math.hypot(dest.x-b.door.x,dest.z-b.door.z)<.01);
 }
 for(const site of buildings)assert(!blocked(site.door.x,site.door.z,.65),site.id);
 for(const site of shoppingSites)assert(!blocked(site.door.x,site.door.z,.65),site.id);
});
test('whole library traversable physically: central aisles, stations, terminal, street exit, reversible wing/upper',()=>{
 assert.equal(r.fixtures.length,30);
 const reachable=new Set(),h=.25,queue=[r.entry],key=(p)=>Math.round(p.x/h)+':'+Math.round((p.z-r.entry.z)/h);
 reachable.add(key(r.entry));
 for(let k=0;k<queue.length;k++)for(const [dx,dz] of [[h,0],[-h,0],[0,h],[0,-h]]){
  const from=queue[k],p=insideMove(r,from,dx,dz);if(Math.hypot(p.x-from.x-dx,p.z-from.z-dz)>.001)continue;
  const id=key(p);if(!reachable.has(id)){reachable.add(id);queue.push(p);}
 }
 for(const p of [r.terminal,r.exit,...stationPoints(r),...r.portals,{x:-11.8,z:5},{x:11.8,z:-10}]){
  assert(!insideBlocked(r,p.x,p.z,.55),JSON.stringify(p));assert(queue.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<.3),JSON.stringify(p));
 }
 for(const p of r.portals){const t=roomTransition(b,r,p);assert(t);assert.equal(roomTransition(b,t.room,t.spawn).room.zone,'hall');}
 assert(nearTerminal(r,r.terminal));assert(nearMuseumExit(r,r.exit));
 for(const q of r.fixtures){assert(insideBlocked(r,q.x,q.z));assert(roomCameraBlocked(r,q.x,q.z));}
});
test('geometry from game mesh actual vertices: exterior, 30 fixture solids, stone nave, vault and door apertures',()=>{
 const exterior=M();assert(addLibraryExterior(exterior,b));const e=extent(exterior),box=rect(b);
 assert(e.lo[0]>=box[0]-1e-6&&e.hi[0]<=box[2]+1e-6&&e.lo[2]>=box[1]-1e-6&&e.hi[2]<=box[3]+1e-6);
 assert(e.hi[1]<=b.height+.025&&e.hi[1]>13);
 for(const o of r.fixtures){const m=M();assert(addLibraryFixture(m,o));const e=extent(m);assert(e.lo[0]>=o.x-o.w/2-.0001&&e.hi[0]<=o.x+o.w/2+.0001,o.kind);assert(e.lo[2]>=o.z-o.d/2-.0001&&e.hi[2]<=o.z+o.d/2+.0001,o.kind);}
 for(const o of r.objects){const m=M();assert(addLibraryObject(m,o));extent(m);}
 const a=M(),v=M();assert(addLibraryArchitecture(a,r));assert(addLibraryVault(v,r));
 assert(extent(a).hi[1]>=8.35);assert(extent(v).hi[1]>11.5);
 const count=a.p.length/9+v.p.length/9;console.log('Library actual triangles (shell/fixtures/ceiling, excluding terminals)',count,'street exterior',exterior.p.length/9);
 assert(count>15000&&count<=35000);
 for(const p of [r.exit,...r.portals])for(let i=0;i<v.p.length;i+=9){
  const vs=[0,3,6].map(k=>v.p.slice(i+k,i+k+3));if(vs.some(q=>q[2]<r.depth/2-.2))continue;
  const xs=vs.map(q=>q[0]),ys=vs.map(q=>q[1]);
  assert(!(Math.min(...xs)<p.x-.05&&Math.max(...xs)>p.x+.05&&Math.min(...ys)<2.95),'front door blocked by vault wall');
 }
});
test('room cameras remain on clear surfaces / vault visible only inside; four actual local light slots',()=>{
 for(const p of [r.entry,r.exit,r.terminal,...stationPoints(r),...r.portals,{x:11.8,z:-10}])for(const aspect of [.72,1.8])for(let i=0;i<8;i++){
  const q=enclosedRoomCamera({player:p,yaw:i*Math.PI/4,room:r,aspect,zoom:1});
  assert(q.eye.every(Number.isFinite));assert(!roomCameraBlocked(r,q.eye[0],q.eye[2],aspect));assert(ceilingVisible(r,q.eye));
 }
 assert(!ceilingVisible(r,[0,3,0],{wide:true}));assert.equal(libraryLightFixtures(r).length,10);
 const packed=packArchitecturalLights(r,r.entry);assert.equal(packed.length,16);assert.equal(packed.filter((n,i)=>i%4===3&&n>0).length,4);
});
