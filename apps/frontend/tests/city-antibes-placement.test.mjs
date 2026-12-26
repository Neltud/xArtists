import test from 'node:test';
import assert from 'node:assert/strict';
import {ANTIBES_WORLD_PLACEMENT,ANTIBES_WORLD_RECT,ANTIBES_WORLD_SEAM,ANTIBES_WORLD_ENTRY,ANTIBES_RETURN,REJECTED_DIRECT_SCENERY,validateAntibesPlacement,createAntibesSession,antibesCollisionOverride,antibesWorldBlocked,moveAntibesWorld,antibesWorldGround,antibesWorldRoute,createAntibesCheckpoint,restoreAntibesCheckpoint} from '../public/game/city-antibes-placement.mjs';
import {ANTIBES,antibesGroundAt,antibesTransform,antibesUntransform} from '../public/game/city-antibes.mjs';
import {addAntibes} from '../public/game/city-antibes-geometry.mjs';
import {secretPathSite,secretPathDay,secretPathBlocked,secretPathCenter} from '../public/game/city-secret-path.mjs';
import {bounds,buildings,parcels,roads,gardenSites,exhibitionSites,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {territoryProtectedZones} from '../public/game/city-territory-secret-path.mjs';
import {waterMemoryMapAreas,waterMemoryPoint} from '../public/game/city-water-memory.mjs';
import {outdoorArtWalk} from '../public/game/city-outdoor-art.mjs';
import {civicLandmarks} from '../public/game/city-civic-landmarks.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import {streetGatherings} from '../public/game/city-street-gatherings.mjs';
const a=waterMemoryPoint(-12.6,-30),b=waterMemoryPoint(12.6,50);
const extraProtected=territoryProtectedZones({gardens:gardenSites,exhibitions:exhibitionSites,shops:shoppingSites,civic:civicLandmarks,gatherings:streetGatherings,waterAreas:[...waterMemoryMapAreas,{id:'water-memory-active',rect:[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)]}],outdoor:[{id:'outdoor-art-walk',rect:outdoorArtWalk.rect}]});
import {waterMeshGroups} from '../public/game/city-water-memory-pack.mjs';
import {ANTIBES_TRANSITION,appendAntibesTransition,transitionContains,transitionBounds} from '../public/game/city-antibes-transition.mjs';
import {auditAntibesClearance,waterMemorySourceBounds,legacySceneryBounds} from '../public/game/city-antibes-clearance.mjs';
const config={bounds,parcels,roads,extraProtected,baseBlocked:blocked,waterGroups:waterMeshGroups};
const ready={date:'2027-01-02',terrainReady:true,sceneryClear:true};
const complete=secretPathDay(ready.date);
function baseComplete(x,z,r,mode){
 // Source corridor fixture is explicitly evaluated on its *completed*
 // UTC date. The actual current city elsewhere is untouched.
 if(x>=secretPathSite.rect[0]-r&&x<=secretPathSite.rect[2]+r&&z>=secretPathSite.rect[1]-r&&z<=secretPathSite.rect[3]+r){
  if(x<bounds.minX+r||x>bounds.maxX-r||z<bounds.minZ+r||z>bounds.maxZ-r)return true;
  return secretPathBlocked(x,z,r,{state:complete,vehicle:mode==='vehicle'});
 }
 return mode==='vehicle'?blockedVehicle(x,z,r):blocked(x,z,r);
}
const near=(a,b)=>Math.abs(a-b)<1e-6;
test('exact certified source, protected network, actual lane seam and no change to 48/51/12 or historical world bounds',()=>{
 const original={...bounds},v=validateAntibesPlacement(config);
 assert.equal(ANTIBES.nft,'NFTUDURI-2990b6-91');
 assert(near(ANTIBES_WORLD_RECT[0],-476)&&near(ANTIBES_WORLD_RECT[2],-410)&&near(ANTIBES_WORLD_RECT[1],-150)&&near(ANTIBES_WORLD_RECT[3],-128));
 assert(near(v.extent[0],-476)&&near(v.extent[1],-150));assert.equal(v.extent[2],168);assert.equal(v.extent[3],98);
 assert(near(ANTIBES_WORLD_ENTRY.x,-412)&&near(ANTIBES_WORLD_ENTRY.z,-137)&&near(ANTIBES_WORLD_ENTRY.y,.065));
 assert.equal(ANTIBES_WORLD_SEAM.x,-410);assert.equal(ANTIBES_WORLD_SEAM.z,-137);assert.equal(ANTIBES_TRANSITION.points[0].x,secretPathSite.endX);assert(near(ANTIBES_TRANSITION.points[0].z,secretPathCenter(secretPathSite.endX)));assert(v.sceneryAudit.ok);
 assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);assert.deepEqual(bounds,original);
 assert(!blocked(ANTIBES_RETURN.x,ANTIBES_RETURN.z,.65));
 assert.throws(()=>validateAntibesPlacement({...config,extraProtected:[...extraProtected,{id:'collision-fixture',rect:[-465,-145,-455,-139]}]}),/protected overlap/);
});
test('explicit terrain and scenery validation, predecessor completion and locked seam fail closed',()=>{
 const v=validateAntibesPlacement(config);
 for(const opts of [{date:ready.date},{...ready,terrainReady:false},{...ready,sceneryClear:false},{...ready,date:'2027-01-01'},{...ready,date:'bad'}])assert(!createAntibesSession(v,opts).active);
 const disabled=createAntibesSession(v,{date:ready.date});
 assert.equal(antibesCollisionOverride({x:-412,z:-137},.65,disabled),null);
 const locked=createAntibesSession(v,{...ready,sceneryClear:false});
 assert.equal(antibesCollisionOverride({x:-412,z:-137},.65,locked),true);
 assert.throws(()=>createAntibesSession({},{...ready}));
 const live=createAntibesSession(v,ready);assert(live.active);
 assert.equal(antibesCollisionOverride({x:-412,z:-137},2.2,live,'vehicle'),true);
 assert.equal(antibesCollisionOverride({x:-412,z:-137},.65,live,'flight'),true);
 assert.equal(antibesCollisionOverride({x:NaN,z:0},.65,live),true);
 assert.equal(antibesCollisionOverride({x:-412,z:-137},.65,{}),true);
 assert.deepEqual(REJECTED_DIRECT_SCENERY.oldWestGroves,[1,2,3]);
});
test('real union seams cross source & offset destination both directions without teleport; unbuilt side land blocked',()=>{
 const live=createAntibesSession(validateAntibesPlacement(config),ready);
 const p={x:-337.1,z:-97.7},q=moveAntibesWorld(p,-2.8,0,.65,live,baseComplete);
 assert(near(q.x,-339.9)&&near(q.z,p.z));
 const back=moveAntibesWorld(q,2.8,0,.65,live,baseComplete);assert(near(back.x,p.x)&&near(back.z,p.z));
 const far={x:-409.1,z:-137},into=moveAntibesWorld(far,-2.8,0,.65,live,baseComplete);
 assert(near(into.x,-411.9)&&near(into.z,far.z));assert(near(moveAntibesWorld(into,2.8,0,.65,live,baseComplete).x,far.x));
 for(const lateral of [-.8,0,.8])for(let x=-411;x<=-409;x+=.05){
  assert(!antibesWorldBlocked({x,z:-137+lateral},.65,live,'pedestrian',baseComplete));
 }
 assert(antibesWorldBlocked({x:-410.2,z:-134.6},.65,live,'pedestrian',baseComplete));
 assert(antibesWorldBlocked({x:-480,z:-137},.65,live,'pedestrian',baseComplete));
});
test('actual scenic overlap rejected for direct site, alternative and 3.2m physical transition have no protected/mesh bounds intersections',()=>{
 const v=validateAntibesPlacement(config);assert(v.sceneryAudit.ok);assert(v.sceneryAudit.zonesChecked>=91);
 const direct=auditAntibesClearance([-404,-110.7,-338,-88.7],bounds,waterMeshGroups);
 assert(!direct.ok);assert(direct.collisions.some(q=>q.zone==='water-memory:Mountain stone'));assert(direct.collisions.some(q=>q.zone==='west-grove-3'));
 let tris=0;const points=[],m={tri(a,b,c){points.push(a,b,c);tris++;},quad(a,b,c,d){points.push(a,b,c,d);tris+=2;}};
 assert.equal(appendAntibesTransition(m),tris);assert(tris<800&&tris>100);assert(points.every(p=>p.every(Number.isFinite)));
 const box=transitionBounds();assert(points.every(p=>p[0]>=box[0]-1e-8&&p[0]<=box[2]+1e-8&&p[2]>=box[1]-1e-8&&p[2]<=box[3]+1e-8&&p[1]<=ANTIBES_TRANSITION.ground+1e-8));
 assert(ANTIBES_TRANSITION.points.every(p=>transitionContains(p,.65)));
});
test('both real routes, reverse route, authentic stair and ramp heights, camera offset and world collision',()=>{
 const s=createAntibesSession(validateAntibesPlacement(config),ready);
 for(const accessible of [false,true]){
  const route=antibesWorldRoute(s,{accessible});assert(route.length>14);
  assert.deepEqual(antibesWorldRoute(s,{accessible,reverse:true}),[...route].reverse());
  let previous=null,maxDelta=0;
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.05);
   for(let j=0;j<=n;j++){
    const t=j/n,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
    assert(!antibesWorldBlocked(p,.65,s,'pedestrian',baseComplete),JSON.stringify(p));
    const g=antibesWorldGround(p,s);
    if(!g)continue;
    assert(near(g.cameraOffset+.15,g.groundY));
    if(previous!==null)maxDelta=Math.max(maxDelta,Math.abs(g.groundY-previous));
    previous=g.groundY;
   }
  }
  assert(near(previous,3.265));assert(maxDelta<=(accessible?.004:.1601),String(maxDelta));
 }
 for(const z of [0,-13,-13.1,-21,-54]){
  const p=antibesTransform({x:0,z},ANTIBES_WORLD_PLACEMENT),g=antibesWorldGround(p,s);
  assert(near(g.groundY,.065+antibesGroundAt(0,z)));
 }
});
test('separate checkpoint validates source and layout, never trusts saved height or changes car, old client safe return',()=>{
 const v=validateAntibesPlacement(config),s=createAntibesSession(v,ready),p=antibesTransform({x:0,z:-54},ANTIBES_WORLD_PLACEMENT);
 const saved=createAntibesCheckpoint(p,s);assert(saved);assert.deepEqual(saved.legacyReturn,ANTIBES_RETURN);
 const q=restoreAntibesCheckpoint({...saved,local:{...saved.local,y:9999}},s,blocked);assert(q.territory&&near(q.groundY,3.265));
 assert(!('car' in q));
 for(const bad of [{...saved,source:'fake'},{...saved,revision:'old'},{...saved,local:{x:99,z:99}},null])assert.deepEqual(restoreAntibesCheckpoint(bad,s,blocked).player,ANTIBES_RETURN);
 assert.deepEqual(restoreAntibesCheckpoint(saved,createAntibesSession(v,{...ready,date:'2026-12-24'}),blocked).player,ANTIBES_RETURN);
 assert.equal(restoreAntibesCheckpoint(saved,s,()=>true),null);
});

test('actual transformed Antibes near/far geometry and connector remain inside verified alternative footprints',()=>{
 let full,far;
 for(const detail of [true,false]){
  let tris=0;const xyz=[];
  const m={tri(a,b,c){xyz.push(a,b,c);tris++;},quad(a,b,c,d){xyz.push(a,b,c,d);tris+=2;}};
  addAntibes(m,ANTIBES_WORLD_PLACEMENT,{detail});
  assert(tris>0&&xyz.every(p=>p.every(Number.isFinite)));
  assert(xyz.every(p=>p[0]>=ANTIBES_WORLD_RECT[0]-1e-6&&p[0]<=ANTIBES_WORLD_RECT[2]+1e-6&&p[2]>=ANTIBES_WORLD_RECT[1]-1e-6&&p[2]<=ANTIBES_WORLD_RECT[3]+1e-6));
  if(detail)full=tris;else far=tris;
 }
 assert.equal(full,14590);assert.equal(far,1734);
 const audit=auditAntibesClearance(ANTIBES_WORLD_RECT,bounds,waterMeshGroups);
 assert(audit.ok&&audit.zonesChecked===91);
});
