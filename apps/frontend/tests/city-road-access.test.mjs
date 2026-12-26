import test from 'node:test';
import assert from 'node:assert/strict';
import {roads,buildings,cityEntrances,blocked,blockedVehicle,parcels} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {classifyRoadAccess,protectedRoadPaths} from '../public/game/city-road-access.mjs';
import {addRealRoads} from '../public/game/city-road-detail.mjs';
const sample=(a,b,spacing,fn)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/spacing));for(let i=0;i<=n;i++){const t=i/n;fn(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);}};
test('connector-0 follows the actual safe bend around Parliament, full pedestrian and vehicle centres clear',()=>{
 const r=roads.find(x=>x.id==='connector-0');
 assert.deepEqual(r.path.slice(-4),[[-83,27],[-86,31],[-85.8,41],[-84,49]]);
 for(let i=1;i<r.path.length;i++)sample(r.path[i-1],r.path[i],.10,(x,z)=>{assert(!blocked(x,z,.65));assert(!blockedVehicle(x,z,2.2),JSON.stringify({x,z}));});
 const p=findRoute({x:-84,z:0},{x:-84,z:49},true);assert(p.length>1&&p.slice(1).every((a,i)=>segmentClear(p[i],a,2.2,true)));
 assert.equal(buildings.length,48);assert.equal(cityEntrances.length,51);assert.equal(parcels.length,51);assert.equal(roads.length,12);
});
test('protected road centres remain free for pedestrians and not presented as safe car lanes',()=>{
 const plan=classifyRoadAccess(roads,blocked,blockedVehicle);assert(!plan.some(s=>s.kind==='blocked'));
 const marked=plan.filter(s=>s.kind==='pedestrian-protected');assert.equal(marked.length,13);
 assert.deepEqual([...new Set(marked.map(s=>s.id))],['art-north','south-promenade','parliament-approach']);
 for(const s of marked){let hit=false;sample(s.a,s.b,.05,(x,z)=>{assert(!blocked(x,z,.65));hit||=blockedVehicle(x,z,2.2)});assert(hit);}
 // No clear classification may hide a sampled vehicle collision.
 for(const s of plan.filter(s=>s.kind==='vehicle-clear'))sample(s.a,s.b,.125,(x,z)=>{assert(!blockedVehicle(x,z,2.2),JSON.stringify({id:s.id,x,z}));});
 const map=protectedRoadPaths(roads,blocked,blockedVehicle);assert.equal(map.length,marked.length);
 assert(map.every(p=>p.color==='#e4b575'));
});
test('physical road mesh marks actual sections without extra obstacle geometry',()=>{
 let quads=0,parvis=0,marker=0;
 addRealRoads({quad(...args){const c=args.pop();quads++;if(args.every(a=>a[1]===.101)){assert.deepEqual(c,[.64,.55,.42]);parvis++}if(args.every(a=>a[1]===.104)){assert.deepEqual(c,[.85,.70,.46]);marker++}}},roads,c=>c);
 assert.equal(parvis,13);assert.equal(marker,26);assert(quads<8000);
});
test('all 48 vehicle parking routes still resolve without entering door protection or canal',()=>{
 const start={x:5,z:0};
 for(const b of buildings){
  const path=findRoute(start,b.door,true);assert(path.length>1,b.id);
  assert(path.slice(1).every((p,i)=>segmentClear(path[i],p,2.2,true)),b.id);
  assert(!blockedVehicle(path.at(-1).x,path.at(-1).z,2.2));
  const reverse=[...path].reverse();assert(reverse.slice(1).every((p,i)=>segmentClear(reverse[i],p,2.2,true)),b.id);
 }
});
