import test from 'node:test';import assert from 'node:assert/strict';
import {waterMemoryPoint as P,waterMemorySite,waterMemoryLocal,waterMemoryGround,waterMemoryBlocked,waterMemoryBookNear,appendWaterMemoryModel,waterMemoryInView,waterMemoryHorizon,waterMemoryFraming} from '../public/game/city-water-memory.mjs';
import {waterMeshGroups,waterMeshTriangles,waterSourceDigest} from '../public/game/city-water-memory-pack.mjs';
import {blocked,blockedVehicle,buildings,bounds,roads} from '../public/game/city-map.mjs';import {findRoute} from '../public/game/city-motion.mjs';import {materialColor} from '../public/game/city-luxury.mjs';
test('original water memory asset is bounded, inert and has a verified source digest',()=>{
 assert.match(waterSourceDigest,/^[a-f0-9]{64}$/);assert(waterMeshTriangles>30000&&waterMeshTriangles<=60000);
 const m={p:[],tri(a,b,c,material){assert(a.concat(b,c).every(Number.isFinite));assert.equal(material.length,3);this.p.push(...a,...b,...c)}};
 assert.equal(appendWaterMemoryModel(m,waterMeshGroups,materialColor),waterMeshTriangles);assert.equal(m.p.length,waterMeshTriangles*9);assert.equal(m.normalOverrides.reduce((n,x)=>n+x.normals.length,0),m.p.length);
 assert(m.normalOverrides.every(o=>o.normals.every(Number.isFinite)));
});
test('landmark keeps all canonical modules and supplies a real pedestrian route',()=>{
 assert.equal(buildings.length,48);assert.equal(roads.length,12);assert(waterMemorySite.door.x>bounds.minX&&waterMemorySite.door.z>bounds.minZ);assert(!blocked(waterMemorySite.door.x,waterMemorySite.door.z));assert(blockedVehicle(waterMemorySite.door.x,waterMemorySite.door.z));assert(findRoute({x:-137,z:0},waterMemorySite.door,false).length>2);
 const u=waterMemoryLocal(waterMemorySite.door);assert(Math.abs(u.x-4.65)<1e-8&&Math.abs(u.y+19.7)<1e-8);assert(waterMemoryInView(waterMemorySite.door));assert(!waterMemoryInView({x:0,z:0}));
 assert(blocked(P(0,0).x,P(0,0).z));assert(!blocked(P(0,9.43).x,P(0,9.43).z));assert(waterMemoryGround(P(0,9.43))>2.5);assert(waterMemoryGround(P(4.65,-19.7))>.3);assert.equal(waterMemoryGround({x:0,z:0}),0);assert(waterMemoryBookNear(P(4.1,-13.75)));
});
test('both quays, raised crossing, reading alcove and far quay remain connected',()=>{
 const step=.1,ij=(x,y)=>[Math.round(x/step),Math.round(y/step)],key=(a,b)=>a+','+b,start=ij(4.65,-19.7),seen=new Set([key(...start)]),q=[start];
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const a=x+dx,b=y+dy;if(Math.abs(a*step)>6||b*step<-21||b*step>49)continue;const k=key(a,b),p=P(a*step,b*step);if(!seen.has(k)&&!blocked(p.x,p.z)){seen.add(k);q.push([a,b]);}}}
 for(const [x,y] of [[4.5,9.43],[-4.5,9.43],[4.5,48],[-4.5,48],[4.1,-13.75]])assert(seen.has(key(...ij(x,y))),`Unreachable ${x}, ${y}`);
});

test('entry camera and twilight fade continuously without affecting other districts',()=>{assert.equal(waterMemoryHorizon({x:0,z:0}),0);assert(waterMemoryHorizon(waterMemorySite.door)>.99);assert(waterMemoryHorizon(P(4.65,-34))>0&&waterMemoryHorizon(P(4.65,-34))<1);assert(waterMemoryFraming(waterMemorySite.door,waterMemorySite.yaw,1.3).blend>.99);assert.equal(waterMemoryFraming(P(4.65,-10),waterMemorySite.yaw,1.3),null);});
