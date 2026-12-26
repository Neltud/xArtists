import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,parcels,roads,cityEntrances,blocked,blockedVehicle,bounds,nearest} from '../public/game/city-map.mjs';
import {findRoute,segmentClear,readCheckpoint} from '../public/game/city-motion.mjs';
import {entrancePlane,entranceReturn,entranceStep,hallExitStep} from '../public/game/city-entrances.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {museumWorld,connectorMove,connectorLanding,connectorHeight} from '../public/game/city-museum-world.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {facadeBayPlan} from '../public/game/city-fenestration.mjs';
const a=buildings.find(b=>b.id==='academy'),old={...a,x:-41,z:-17,w:10,depth:8,height:12},world=museumWorld(a);
const rect=b=>[b.x-b.w/2,b.z-b.depth/2,b.x+b.w/2,b.z+b.depth/2];
const intersects=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
test('Academy enlarges only into northern setback, preserves exact street threshold and every interior room',()=>{
 assert.deepEqual([a.x,a.z,a.w,a.depth,a.height],[-41,-20,12.4,14,17.6]);
 assert.deepEqual(a.door,{x:-41,z:-10.6});assert.equal(a.z+a.depth/2,old.z+old.depth/2);
 assert.equal(entrancePlane(a),entrancePlane(old));assert.deepEqual(entranceReturn(a),entranceReturn(old));
 assert.equal(a.path,'/create/academy');
 const before=museumWorld(old);assert.deepEqual(world,before,'all rooms and continuous stair coordinates unchanged');
 const hall=roomFor(a,'hall'),ratio=hall.width*hall.depth/(a.w*a.depth);
 assert.equal(hall.width*hall.depth,320);assert(ratio<1.85&&ratio>1);
 const mesh=signatureBuilding(a),tri=g=>g.parts.reduce((n,p)=>n+p.i.length/3,0);
 assert(tri(mesh)<=1413);assert.equal(facadeBayPlan(a,'civic').length,24);
 const roof=Math.max(...mesh.parts.flatMap(p=>p.p.filter((_,i)=>i%3===1)));
 const high=Math.max(...Object.values(world.rooms).map(r=>r.y+r.room.height));
 assert(roof>high && roof<=a.height);
 assert.equal(mesh.materials[0].kind,'ashlar');
 assert.equal(buildings.length,48);assert.equal(cityEntrances.length,51);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 const parcel=parcels.find(p=>p.buildingId===a.id).rect;
 assert(!parcels.some(p=>p.buildingId!==a.id&&intersects(parcel,p.rect)));
 assert(!buildings.some(b=>b.id!==a.id&&intersects(rect(a),rect(b))));
 assert(parcel[0]>bounds.minX&&parcel[1]>bounds.minZ&&parcel[2]<bounds.maxX&&parcel[3]<bounds.maxZ);
});
test('all canonical doors remain walkable and every road center can keep its original vehicle clearance from Academy',()=>{
 const q=rect(a),before=rect(old),r=2.2,inside=(x,z,a)=>x>a[0]-r&&x<a[2]+r&&z>a[1]-r&&z<a[3]+r;
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const [x,z]=road.path[i-1],[X,Z]=road.path[i],n=Math.ceil(Math.hypot(X-x,Z-z)/.25);
  for(let j=0;j<=n;j++){const px=x+(X-x)*j/n,pz=z+(Z-z)*j/n;assert(!inside(px,pz,q)||inside(px,pz,before),road.id);}
 }
 for(const b of cityEntrances){assert(!blocked(b.door.x,b.door.z),b.id);assert(blockedVehicle(b.door.x,b.door.z),b.id)}
 const z=entrancePlane(a),x=a.door.x;
 assert.equal(nearest(a.door).building.id,'academy');
 assert(!entranceStep(a,{x,z:z+.9},{x,z:z-.14},0).enters);
 assert(entranceStep(a,{x,z:z+.9},{x,z:z-.14},1).enters);
 const hall=world.rooms.hall.room;assert(hallExitStep(hall,{x:0,z:hall.exit.z-.25},{x:0,z:hall.exit.z+.25}));
 // Former open setback is now solid; its old saved checkpoint is safely relocated.
 assert(blocked(-41,-24));
 const recovered=readCheckpoint(JSON.stringify({player:{x:-41,z:-24},car:{x:5,z:0},yaw:1}));
 assert(!blocked(recovered.player.x,recovered.player.z));assert(!blockedVehicle(recovered.car.x,recovered.car.z));
});
test('Academy retains GPS approach, two-way hallway/stair traversal, stations and return',()=>{
 for(const [id,p] of [['spawn',{x:0,z:0}],...['museum','twin','gallery-builder','studio','simulation','editions'].map(id=>[id,buildings.find(b=>b.id===id).door])]){
  const route=findRoute(p,a.door);assert(route.length>=2,id);assert.deepEqual(route.at(-1),a.door);
  assert(route.slice(1).every((p,i)=>segmentClear(route[i],p,.75)),id);
 }
 const drive=findRoute({x:5,z:0},a.door,true);assert(drive.length>=2);assert(drive.slice(1).every((p,i)=>segmentClear(drive[i],p,2.2,true)));
 for(const room of Object.values(world.rooms).map(r=>r.room))for(const s of stationPoints(room))assert(!insideBlocked(room,s.x,s.z),s.id);
 for(const link of Object.values(world.links))for(const reverse of [false,true]){
  const points=reverse?[...link.points].reverse():link.points;
  let p={...points[0]},height=connectorHeight(link,p.x);
  for(let i=1;i<points.length;i++){
   const from=points[i-1],to=points[i],n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.06));
   for(let j=0;j<n;j++){p=connectorMove(link,p,(to.x-from.x)/n,(to.z-from.z)/n);const h=connectorHeight(link,p.x);assert(Math.abs(h-height)<=.18+1e-6);height=h;}
   assert(Math.hypot(p.x-to.x,p.z-to.z)<.02);
  }
  assert.equal(connectorLanding(world,link,p),reverse?'hall':link.zone);
 }
});
