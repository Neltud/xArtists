import test from 'node:test';import assert from 'node:assert/strict';
import {waterMemoryPoint as P,waterMemorySite,waterMemoryLocal,waterMemoryGround,waterMemoryBlocked,waterMemoryBookNear,appendWaterMemoryModel,waterMemoryInView,waterMemoryHorizon,waterMemoryFraming,waterMemoryBridgeFraming,waterMemoryMapAreas} from '../public/game/city-water-memory.mjs';
import {waterMeshGroups,waterMeshTriangles,waterSourceDigest} from '../public/game/city-water-memory-pack.mjs';
import {blocked,blockedVehicle,buildings,bounds,roads} from '../public/game/city-map.mjs';import {findRoute} from '../public/game/city-motion.mjs';import {materialColor} from '../public/game/city-luxury.mjs';
import {skyWeather} from '../public/game/city-sky-weather.mjs';import {cityLight} from '../public/game/city-life.mjs';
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

 test('bridge view shortens the orbit without affecting normal streets or camera collision limits',()=>{const p=P(1.7,9.43),g=waterMemoryGround(p),eye=[p.x,g+2.7,p.z-5],center=[p.x,g+1.35,p.z],b=waterMemoryBridgeFraming(p,Math.PI,eye,center,1.3);assert(b.blend>.99);assert(Math.hypot(b.eye[0]-p.x,b.eye[2]-p.z)<=2.401);assert(b.eye[1]>=g+3.1);assert.equal(waterMemoryBridgeFraming(P(4.65,-19.7),0,eye,center,1.3),null);const close=waterMemoryBridgeFraming(p,Math.PI,[p.x,g+2.7,p.z-.4],center,.7);assert(Math.abs(close.eye[2]-p.z)<=.401);});

test('minimap accurately depicts water, quays, bridge and book in world coordinates',()=>{const inside=(id,p)=>{const {rect:[x0,z0,x1,z1]}=waterMemoryMapAreas.find(a=>a.id===id);return p.x>=x0&&p.x<=x1&&p.z>=z0&&p.z<=z1};assert(inside('canal',P(0,0)));assert(inside('bridge',P(0,9.43)));assert(!inside('bridge',P(0,0)));assert(inside('quay-north',waterMemorySite.door));assert(inside('quay-south',P(-4.65,0)));assert(inside('book',P(5.8,-13.75)));});

// Regression: the real source mountain vertices were in the north stadium street.
test('original skyline is entirely beyond the playable city boundary',()=>{const groups=waterMeshGroups.filter(g=>g.background);assert(groups.some(g=>g.name==='Mountain stone'));assert(groups.some(g=>g.name==='Full moon'));let nearest=-Infinity,triangles=0;const m={p:[],tri(a,b,c){nearest=Math.max(nearest,a[0],b[0],c[0]);this.p.push(...a,...b,...c);triangles++;}};assert.equal(appendWaterMemoryModel(m,groups,materialColor),triangles);assert(nearest<bounds.minX-10,`skyline vertex ${nearest} intrudes into city`);});

test('stadium north street remains clear for pedestrians and cars while the rear canal stays protected',()=>{for(const z of [-48,-50,-54,-58])for(let x=-242;x>=-340;x-=.5){assert(!blocked(x,z),`pedestrian street blocked ${x},${z}`);assert(!blockedVehicle(x,z),`vehicle street blocked ${x},${z}`);assert.equal(waterMemoryGround({x,z}),0);}assert(blocked(P(0,68).x,P(0,68).z));assert(blocked(P(7,70).x,P(7,70).z));assert(!waterMemoryBlocked(P(18,70).x,P(18,70).z));assert(!waterMemoryBlocked(P(0,85).x,P(0,85).z));assert(waterMemoryInView({x:bounds.minX+2,z:-50}),'skyline must not pop out while walking to the west edge');});
test('only the unchanged authored Full moon group uses the dedicated luminous celestial material',()=>{
 const groups=waterMeshGroups.filter(g=>g.name==='Full moon');assert.equal(groups.length,1);assert.equal(groups[0].triangles,828);
 const tags=new Map();const m={p:[],tri(a,b,c,material){this.p.push(...a,...b,...c);tags.set(material.material[0],(tags.get(material.material[0])||0)+1)}};
 assert.equal(appendWaterMemoryModel(m,waterMeshGroups,materialColor),waterMeshTriangles);
 assert.equal(tags.get(24),828);assert.equal([...tags.values()].reduce((a,b)=>a+b,0),waterMeshTriangles);
});

test('actual canal approach has a collision-free night band with genuinely positive cloud shader input',()=>{
 const p=waterMemorySite.door;
 for(let d=0;d<=11.4;d+=.1)assert(!blocked(p.x+d,p.z,.65),'cloud approach blocked');
 const lunar=waterMemoryHorizon({x:p.x+11.4,z:p.z}),day=cityLight(39).day*(1-lunar)+.24*lunar;
 const weather=skyWeather(4,{mode:'cloud',lunar});
 assert(day<.42&&weather.cloud>.07,'real star/night-cloud overlap absent');
 assert(weather.haze>0);
});
