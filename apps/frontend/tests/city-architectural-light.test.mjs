import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {museumWorld,toMuseum} from '../public/game/city-museum-world.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {galleryFixtures,packArchitecturalLights,corridorSconceRows} from '../public/game/city-architectural-light.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
import {addInteriorCeiling,ceilingLightFixtures} from '../public/game/city-interior-finishes.mjs';
import {roomZonesFor} from '../public/game/city-rooms.mjs';
const museum=buildings.find(b=>b.id==='museum');
const plan=museumWorld(museum);
test('museum uses six authored sconces and actual coffer fixtures but only four nearby sources per draw',()=>{
 const room=plan.rooms.hall.room;
 const fixtures=galleryFixtures(room,{ceiling:false});
 assert.equal(fixtures.length,6);
 assert.deepEqual([...new Set(fixtures.map(p=>p.z))],corridorSconceRows);
 const full=galleryFixtures(room),coffers=ceilingLightFixtures(room,museum);
 assert.equal(full.length,6+coffers.length);assert(coffers.length>0);assert.deepEqual(full.slice(6),coffers);
 const south=packArchitecturalLights(room,{x:0,z:9}),north=packArchitecturalLights(room,{x:0,z:-9});
 assert.equal(south.length,16);
 assert(south[3]>0&&north[3]>0);
 const southFixture=full.find(p=>Math.abs(p.x-south[0])<1e-5&&Math.abs(p.z-south[2])<1e-5);
 const northFixture=full.find(p=>Math.abs(p.x-north[0])<1e-5&&Math.abs(p.z-north[2])<1e-5);
 assert(southFixture&&northFixture&&southFixture.z>5&&northFixture.z< -5);
 assert(south.every(Number.isFinite));
 assert(fixtures.every(p=>Math.abs(p.x)<room.width/2&&p.y>2&&p.y<room.height));
});
test('light world positions follow independently rotated and raised museum wings',()=>{
 const f=plan.rooms.upper;
 const a=packArchitecturalLights(f.room,{x:0,z:0});
 const b=packArchitecturalLights(f.room,{x:0,z:0},p=>toMuseum(f,p));
 for(let i=0;i<16;i+=4){
  const q=toMuseum(f,{x:a[i],y:a[i+1],z:a[i+2]});
  assert(Math.hypot(q.x-b[i],q.y-b[i+1],q.z-b[i+2])<.00001);
  assert.equal(b[i+3],a[i+3]);
 }
});
test('ordinary cutaway rooms retain two legacy fixtures; invalid positions clear reused GPU slots',()=>{
 const room=roomFor(buildings.find(b=>b.id!=='museum'));
 const out=new Float32Array(16).fill(10);
 assert.equal(galleryFixtures(room,{ceiling:false}).length,2);
 assert.equal(packArchitecturalLights(room,{x:0,z:0},undefined,out,{ceiling:false}),out);
 assert(out[3]>0&&out[7]>0&&out[11]===0&&out[15]===0);
 packArchitecturalLights(room,{x:NaN,z:0},undefined,out);
 assert(out.every(x=>x===0));
 assert.deepEqual(materialColor([.6,.6,.6],'plaster').material,[18,.88,0]);
});

test('actual coffer downlights align with the same ceiling geometry and a four-source local lighting budget',()=>{
 let checked=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z);
  if(r.archiveScene||r.materialScene||b.id==='museum')continue;
  const lights=ceilingLightFixtures(r,b),quads=[],tris=[];const m={tri(a,b,c,material){if(material.material?.[0]===6)tris.push([a,b,c])},quad(a,b,c,d,material){if(material.material?.[0]===6)quads.push([a,b,c,d])}};
  addInteriorCeiling(m,r,b);
  if(r.assemblyDome){
   assert.equal(quads.length,0);assert.equal(tris.length,32);assert.equal(lights.length,1);const o=lights[0];
   assert.equal(o.kind,'oculus');assert.equal(o.y,r.height-.21);assert(o.power>=1.4&&o.power<=3);
   assert(tris.every(t=>t.some(v=>v[0]===o.x&&v[1]===o.y&&v[2]===o.z)));
   const sources=galleryFixtures(r),wide=galleryFixtures(r,{ceiling:false});
   assert.equal(sources.filter(x=>x.kind==='oculus').length,1);assert.equal(wide.filter(x=>x.kind==='oculus').length,0);
   assert(sources.filter(x=>x.kind==='chandelier').every(x=>Math.abs(x.y-(r.height-3.70))<1e-8));
   const buffer=packArchitecturalLights(r,r.entry);assert.equal(buffer.length,16);assert(buffer.every(Number.isFinite));checked++;continue;
  }
  if(r.id==='market'&&r.zone==='hall'){
   assert.equal(quads.length,6);assert.equal(lights.length,6);
   for(const light of lights){
    assert.equal(light.kind,'marketplace-vault');assert(light.y>r.height-.8&&light.y<r.height-.3);
    assert(quads.some(q=>q.every(v=>Math.abs(v[1]-light.y)<1e-8)&&Math.abs(q.reduce((sum,v)=>sum+v[0],0)/4-light.x)<1e-8&&Math.abs(q.reduce((sum,v)=>sum+v[2],0)/4-light.z)<1e-8));
    assert(light.power>=1.4&&light.power<=3);
   }
   const sources=galleryFixtures(r),wide=galleryFixtures(r,{ceiling:false});
   assert.equal(sources.filter(x=>x.kind==='marketplace-vault').length,6);
   assert.equal(wide.filter(x=>x.kind==='marketplace-vault').length,0);
   const buffer=packArchitecturalLights(r,r.entry);assert.equal(buffer.length,16);assert(buffer.every(Number.isFinite));checked++;continue;
  }
  assert.equal(quads.length,lights.length,b.id+' '+z);
  for(const light of lights){
   assert(Math.abs(light.y-(r.height-.29))<1e-8);
   assert(quads.some(q=>Math.abs(q.reduce((sum,v)=>sum+v[0],0)/4-light.x)<1e-8&&Math.abs(q.reduce((sum,v)=>sum+v[2],0)/4-light.z)<1e-8));
   assert(Math.abs(light.power)>=1.4&&Math.abs(light.power)<=3.0);
  }
  const sources=galleryFixtures(r),wide=galleryFixtures(r,{ceiling:false});
  assert.equal(sources.filter(x=>x.kind==='coffer').length,lights.length);assert.equal(wide.filter(x=>x.kind==='coffer').length,0);
  const buffer=packArchitecturalLights(r,r.entry);assert.equal(buffer.length,16);assert(buffer.every(Number.isFinite));
  checked++;
 }
 assert(checked>=138);
});
test('Parliament chandeliers provide warm light from their authored centers; studio coffer light is cooler',()=>{
 const dao=roomFor(buildings.find(b=>b.id==='dao')),studio=roomFor(buildings.find(b=>b.id==='studio'));
 const lamps=galleryFixtures(dao).filter(x=>x.kind==='chandelier');assert.equal(lamps.length,3);assert.deepEqual(lamps.map(f=>f.z),[-dao.depth*.30,0,dao.depth*.28]);assert(lamps.every(f=>f.y===dao.height-1.10&&f.power>0));
 assert(ceilingLightFixtures(studio,buildings.find(b=>b.id==='studio')).every(x=>x.power<0));
 const near=packArchitecturalLights(dao,{x:0,z:0});assert(near[3]>0);assert(near.every(Number.isFinite));
});
