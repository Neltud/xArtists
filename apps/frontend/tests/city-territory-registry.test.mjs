import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerritoryRegistry,territoryLimits} from '../public/game/city-territory-registry.mjs';
import {createSecretPathRegistry,secretPathAuthorizedSource,secretPathTerritory,territoryProtectedZones} from '../public/game/city-territory-secret-path.mjs';
import {secretPathSite,secretPathCenter,secretPathDay,secretPathBlocked} from '../public/game/city-secret-path.mjs';
import {bounds,buildings,parcels,roads,gardenSites,exhibitionSites,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {waterMemoryMapAreas,waterMemoryPoint} from '../public/game/city-water-memory.mjs';
import {outdoorArtWalk} from '../public/game/city-outdoor-art.mjs';
import {civicLandmarks} from '../public/game/city-civic-landmarks.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import {streetGatherings} from '../public/game/city-street-gatherings.mjs';
const a=waterMemoryPoint(-12.6,-30),b=waterMemoryPoint(12.6,50);
const extraProtected=territoryProtectedZones({gardens:gardenSites,exhibitions:exhibitionSites,shops:shoppingSites,civic:civicLandmarks,gatherings:streetGatherings,waterAreas:[...waterMemoryMapAreas,{id:'water-memory-active',rect:[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)]}],outdoor:[{id:'outdoor-art-walk',rect:outdoorArtWalk.rect}]});
const date='2026-12-24';
const config={baseBounds:bounds,protectedRects:[...parcels,...extraProtected],roads,authorizedSources:[secretPathAuthorizedSource],definitions:[secretPathTerritory]};
const make=(overrides={})=>createTerritoryRegistry({...config,...overrides});
test('source-authorized real pilot only, canonical 48 buildings / 51 parcels / 12 roads unchanged',()=>{
 const r=createSecretPathRegistry({bounds,parcels,roads,extraProtected});
 assert.equal(r.records.length,1);assert.equal(r.records[0].source.sha256,secretPathSite.sourceSha256);
 assert.deepEqual(r.extent,[bounds.minX,bounds.minZ,bounds.maxX,bounds.maxZ]);
 assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 assert(!blocked(r.records[0].returnPoint.x,r.records[0].returnPoint.z,.65));
 assert(!blocked(secretPathSite.door.x,secretPathSite.door.z,.65));
 const route=findRoute({x:0,z:0},r.records[0].returnPoint);assert(route.length>1&&route.every((p,i)=>!i||segmentClear(route[i-1],p,.75)));
 assert(segmentClear(r.records[0].returnPoint,secretPathSite.door,.75));
});
test('UTC snapshots match existing Chemin secret opening exactly; all future terrain reserved including side soil',()=>{
 const r=make();
 for(let i=0;i<15;i++){
  const d=new Date(Date.parse(date)+i*86400000),s=r.snapshot(d),actual=secretPathDay(d);
  assert.equal(s.territories[0].open,actual.open);assert.equal(s.territories[0].active[0],actual.endX);
  assert.equal(r.snapshot(new Date(d.getTime()+86399999)).revision,s.revision);
  for(let j=0;j<10;j++){const x=-258-j*8-4,z=secretPathCenter(x);for(const off of [0,4,-4]){
   const c=r.classify({x,z:z+off},.65,'pedestrian',s);assert.equal(c.blocked,j>=actual.open);
  }}
 }
 const j0=r.snapshot(date);assert(secretPathBlocked(-280,secretPathCenter(-280)+4,.65,{state:secretPathDay(date)}));
 assert.equal(r.classify({x:-280,z:secretPathCenter(-280)+4},.65,'pedestrian',j0).kind,'locked');
 assert.equal(r.classify({x:-262,z:-96.1},2.2,'vehicle',j0).blocked,true);
 assert.equal(r.classify({x:-262,z:-96.1},.65,'flight',j0).blocked,true);
 assert.equal(r.snapshot('2026-02-31').territories[0].open,1);
});
test('closed frontier, invalid/forged snapshot, outside-world and recovery fail closed',()=>{
 const r=make(),s=r.snapshot(date);
 assert.equal(r.classify({x:-266.2,z:-96.1},.65,'pedestrian',s).kind,'locked');
 assert.equal(r.classify({x:-265,z:-96.1},.65,'pedestrian',s).blocked,false);
 assert.equal(r.classify({x:NaN,z:0},.65,'pedestrian',s).blocked,true);
 assert.equal(r.classify({x:0,z:0},.65,'pedestrian',{territories:[]}).kind,'invalid');
 assert.equal(r.classify({x:-347,z:-96.1},.65,'pedestrian',s).kind,'outside');
 const ret=r.suggestReturn({x:-280,z:-96.1},.65,s);assert.deepEqual(ret,secretPathTerritory.returnPoint);assert(!blocked(ret.x,ret.z,.65));
 assert.equal(r.suggestReturn({x:NaN,z:0},.65,s),null);
});
test('reject unapproved source hash, bad axis, mismatched span, huge budget and protected overlaps',()=>{
 for(const bad of [{sourceSha256:'0'.repeat(64)},{sourceId:'unknown'},{axis:'diagonal'},{segments:999},{step:999},{maxChunkTriangles:territoryLimits.chunkTriangles+1},{maxChunkBytes:99999999},{rect:[-339,-105.6,-256,-84.4]},{mode:'car'},{returnPoint:{x:9999,z:0}}]){
  assert.throws(()=>make({definitions:[{...secretPathTerritory,...bad}]}));
 }
 assert.throws(()=>make({protectedRects:[...parcels,{id:'reserved',rect:[-280,-100,-275,-90]}]}),/protected reserved/);
 assert.throws(()=>make({roads:[...roads,{id:'crossing',path:[[-280,-108],[-280,-80]],width:3}]}),/protected crossing/);
 assert.throws(()=>make({definitions:[secretPathTerritory,secretPathTerritory]}),/duplicate/);
});
test('synthetic same-source continuation fixture proves safe connected western extent and predecessor gating; not a new artwork',()=>{
 // This is a geometric test fixture only, NOT a registered live territory,
 // no new title/source/purchase/rights. Existing source id is reused solely
 // to exercise a continuation of its axial lane.
 const future={...secretPathTerritory,id:'test-continuation',requires:secretPathTerritory.id,rect:[-426,-105.6,-336,-84.4],start:-338,step:8,segments:11,apron:2,epoch:'2027-01-03',entry:{x:-336,z:-97.7},returnPoint:{x:-337,z:-97.7}};
 const r=make({definitions:[secretPathTerritory,future]});assert.deepEqual(r.extent,[-426,-106,168,98]);
 assert.equal(r.snapshot(date).territories[1].open,0);
 assert.equal(r.snapshot('2027-01-02').territories[1].open,0);
 const s=r.snapshot('2027-01-03');assert.equal(s.territories[1].open,1);
 assert.equal(r.classify({x:-342,z:-97.7},.65,'pedestrian',s).kind,'territory');
 assert.equal(r.classify({x:-347,z:-97.7},.65,'pedestrian',s).kind,'locked');
 assert.equal(r.classify({x:-350,z:0},.65,'pedestrian',s).kind,'outside');
 assert.equal(r.classify({x:-342,z:-97.7},2.2,'vehicle',s).blocked,true);
 assert.equal(r.classify({x:-337,z:-97.7},.65,'pedestrian',r.snapshot(date)).blocked,true);
 assert.throws(()=>make({definitions:[secretPathTerritory,{...future,requires:'missing'}]}),/dependency/);
 assert.throws(()=>make({definitions:[secretPathTerritory,{...future,rect:[-422,-105.6,-332,-84.4],start:-334,entry:{x:-332,z:-97.7}}]}),/overlap outside seam/); // overlap beyond two-metre seam
});
