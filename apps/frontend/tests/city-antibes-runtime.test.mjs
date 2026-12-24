import test from 'node:test';
import assert from 'node:assert/strict';
import {baseBlocked,blocked,blockedVehicle,setTerrainOverride,bounds,buildings,parcels,roads} from '../public/game/city-map.mjs';
import {waterMeshGroups} from '../public/game/city-water-memory-pack.mjs';
import {validateAntibesRuntime,readyAntibesRuntime,antibesDateReady,routeAntibes,antibesSite,saveAntibesPosition,recoverAntibesPosition} from '../public/game/city-antibes-runtime.mjs';
import {secretPathSession,secretPathDay,secretPathBlocked,secretPathSite} from '../public/game/city-secret-path.mjs';
import {createAntibesSession,antibesCollisionOverride,antibesWorldGround,ANTIBES_RETURN,ANTIBES_WORLD_ENTRY,ANTIBES_WORLD_PLACEMENT} from '../public/game/city-antibes-placement.mjs';
import {antibesTransform} from '../public/game/city-antibes.mjs';
const validation=validateAntibesRuntime(waterMeshGroups),fixture=createAntibesSession(validation,{date:'2027-01-02',terrainReady:true,sceneryClear:true});
const complete=secretPathDay('2027-01-02');
function fixtureSolid(x,z,r){
 const v=antibesCollisionOverride({x,z},r,fixture);
 if(v!==null)return v;
 if(x>=secretPathSite.rect[0]-r&&x<=secretPathSite.rect[2]+r&&z>=secretPathSite.rect[1]-r&&z<=secretPathSite.rect[3]+r)return secretPathBlocked(x,z,r,{state:complete});
 return baseBlocked(x,z,r);
}
const same=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-6;
test('host opening uses actual session, not fixture date, and requires uploaded mesh',()=>{
 assert.equal(readyAntibesRuntime(validation,false).active,false);
 assert.equal(readyAntibesRuntime(validation,true).active,antibesDateReady());
 assert.equal(antibesDateReady(),secretPathSession.open===10);
});
test('map callback is installed only with verified terrain, no bounds or vehicle override',()=>{
 const original={...bounds},p=ANTIBES_WORLD_ENTRY;
 assert(baseBlocked(p.x,p.z,.65));assert(blocked(p.x,p.z,.65));
 try{
  setTerrainOverride((p,r,mode)=>antibesCollisionOverride(p,r,fixture,mode));
  assert.equal(blocked(p.x,p.z,.65),false);
  assert(blockedVehicle(p.x,p.z));assert(blocked(-480,-137,.65));
  assert.deepEqual(bounds,original);assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 }finally{setTerrainOverride(null);}
 assert(blocked(p.x,p.z,.65));
});
function assertClear(path){
 assert(path.length>1);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.1));
  for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(!fixtureSolid(x,z,.65),JSON.stringify({x,z,a,b}));}
 }
}
test('authored continuation guide reaches real entrance; no global BFS for extension',()=>{
 const start={x:-337.1,z:-97.7},p=routeAntibes(start,antibesSite,fixture,fixtureSolid,()=>{throw Error('unexpected global BFS');});
 assert(same(p[0],start));assert(same(p.at(-1),ANTIBES_WORLD_ENTRY));assertClear(p);
});
test('path back from stairs and ramp chooses actual accessible region, preserves checkpoint height and canonical anchor',()=>{
 for(const local of [{x:0,z:-17},{x:6.8,z:-24},{x:0,z:-54}]){
  const pos=antibesTransform(local,ANTIBES_WORLD_PLACEMENT);
  const route=routeAntibes(pos,antibesSite,fixture,fixtureSolid,()=>{throw Error('unexpected global BFS');});
  assert(same(route.at(-1),ANTIBES_WORLD_ENTRY));assertClear(route);
  const saved=saveAntibesPosition(pos,fixture);
  assert(same(saved.legacy,ANTIBES_RETURN));const recover=recoverAntibesPosition(saved.territory,fixture);
  assert(recover.territory);assert(same(recover.player,pos));assert.equal(recover.groundY,antibesWorldGround(pos,fixture).groundY);
 }
});
