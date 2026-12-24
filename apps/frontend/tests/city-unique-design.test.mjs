import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildings} from '../public/game/city-map.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {addRoomWallDesign,roomIdentity} from '../public/game/city-interior-design.mjs';
import {roomFinish} from '../public/game/city-visuals.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
test('all 48 architecture models have different geometry even with material color excluded',()=>{
 const seen=new Set();
 for(const b of buildings){const g=signatureBuilding(b);const id=hash(g.parts.map(p=>[p.p.map(x=>Math.round(x*1000)),p.i]));assert(!seen.has(id),'duplicated facade '+b.id);seen.add(id)}
 assert.equal(seen.size,48)
});
test('all 146 floor/room compositions have distinct structural geometry and bounded authored decor',()=>{
 const seen=new Set();
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const r=roomFor(b,z),finish=roomFinish(b.group),geometry=[],m={box:(...a)=>geometry.push(a.slice(0,6)),quad:(...a)=>geometry.push(a.slice(0,4)),tri:(...a)=>geometry.push(a.slice(0,3))};
  addRoomWallDesign(m,r,b,finish);
  const design=hash([r.width,r.depth,r.height,r.objects.map(o=>[o.kind,o.x,o.z,o.w,o.h,o.d]),geometry]);
  assert(!seen.has(design),'duplicate room '+r.id+'/'+z);seen.add(design);
  assert(Number.isFinite(roomIdentity(r).seed));assert(geometry.length>8&&geometry.length<=190);
 }
 assert.equal(seen.size,146)
});
