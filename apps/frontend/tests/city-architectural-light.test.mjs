import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {museumWorld,toMuseum} from '../public/game/city-museum-world.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {galleryFixtures,packArchitecturalLights,corridorSconceRows} from '../public/game/city-architectural-light.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
const museum=buildings.find(b=>b.id==='museum');
const plan=museumWorld(museum);
test('museum uses six authored sconces but only four nearby sources per draw',()=>{
 const room=plan.rooms.hall.room;
 const fixtures=galleryFixtures(room);
 assert.equal(fixtures.length,6);
 assert.deepEqual([...new Set(fixtures.map(p=>p.z))],corridorSconceRows);
 const south=packArchitecturalLights(room,{x:0,z:9}),north=packArchitecturalLights(room,{x:0,z:-9});
 assert.equal(south.length,16);
 assert(Math.abs(south[2]-9.1)<.01&&Math.abs(north[2]+8.35)<.01);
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
test('ordinary rooms use two fixtures; invalid positions clear reused GPU slots',()=>{
 const room=roomFor(buildings.find(b=>b.id!=='museum'));
 const out=new Float32Array(16).fill(10);
 assert.equal(galleryFixtures(room).length,2);
 assert.equal(packArchitecturalLights(room,{x:0,z:0},undefined,out),out);
 assert(out[3]>0&&out[7]>0&&out[11]===0&&out[15]===0);
 packArchitecturalLights(room,{x:NaN,z:0},undefined,out);
 assert(out.every(x=>x===0));
 assert.deepEqual(materialColor([.6,.6,.6],'plaster').material,[18,.88,0]);
});
