import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {insideBlocked,insideMove} from '../public/game/city-life.mjs';
import {museumWorld,toMuseum,fromMuseum,connectorHeight,connectorWalkable,connectorMove,connectorLanding,appendMuseumMesh,addMuseumConnectors} from '../public/game/city-museum-world.mjs';
const world=museumWorld(buildings.find(b=>b.id==='museum'));
test('all five museum rooms share one invertible spatial frame',()=>{
 assert.deepEqual(Object.keys(world.rooms).sort(),['cabinet','hall','modern','upper','wing']);
 assert.equal(world.rooms.upper.y,4.8);assert.equal(museumWorld(buildings.find(b=>b.id==='studio')),null);
 for(const frame of Object.values(world.rooms)){
  const p={x:1.3,y:.7,z:-2.1},q=fromMuseum(frame,toMuseum(frame,p));
  for(const k of ['x','y','z'])assert(Math.abs(q[k]-p[k])<1e-8);
 }
 const bounds=Object.values(world.rooms).map(f=>({zone:f.room.zone,y:f.y,x0:f.x-(f.turn?f.room.depth:f.room.width)/2,x1:f.x+(f.turn?f.room.depth:f.room.width)/2,z0:f.z-(f.turn?f.room.width:f.room.depth)/2,z1:f.z+(f.turn?f.room.width:f.room.depth)/2}));
 for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
  const a=bounds[i],b=bounds[j];
  if(a.y!==b.y)continue;
  assert(!(a.x0<b.x1&&a.x1>b.x0&&a.z0<b.z1&&a.z1>b.z0),a.zone+' / '+b.zone);
 }
});
test('four physical connections traverse in both directions without teleportation',()=>{
 let samples=0;
 for(const link of Object.values(world.links)){
  for(const points of [link.points,[...link.points].reverse()]){
   let p={...points[0]},last=connectorHeight(link,p.x);
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.06);
    for(let j=0;j<n;j++){
     const old=p;p=connectorMove(link,p,(b.x-a.x)/n,(b.z-a.z)/n);
     assert(connectorWalkable(link,p.x,p.z));assert(Math.hypot(p.x-old.x,p.z-old.z)<=.060001);
     const y=connectorHeight(link,p.x);assert(Math.abs(y-last)<=4.8/28+1e-8);last=y;samples++;
    }
    assert(Math.hypot(p.x-b.x,p.z-b.z)<1e-7);
   }
   const zone=connectorLanding(world,link,p);assert(zone);
   const frame=world.rooms[zone],local=fromMuseum(frame,p);assert(!insideBlocked(frame.room,local.x,local.z));
   const back=toMuseum(frame,local);assert(Math.hypot(back.x-p.x,back.z-p.z)<1e-8);assert(Math.abs(last-frame.y)<1e-8);
  }
  assert(!connectorWalkable(link,NaN,0));assert(!connectorWalkable(link,999,999));
 }
 assert(samples>1700);
});
test('shared mesh rotates positions and normals; stair geometry is finite',()=>{
 const frame=world.rooms.upper,src={p:[0,0,0,1,0,0,0,1,0],c:Array(9).fill(.5),mat:[2,.2,0],normalOverrides:[{start:0,normals:new Float32Array([1,0,0,1,0,0,1,0,0])}]},dst={p:[],c:[],mat:[]};
 appendMuseumMesh(dst,src,frame);assert.deepEqual(dst.p.slice(0,3),[frame.x,frame.y,frame.z]);assert.equal(dst.mat.length,dst.p.length);assert(Math.abs(dst.normalOverrides[0].normals[2]-1)<1e-6);
 let boxes=0;addMuseumConnectors({box(...a){assert(a.slice(0,6).every(Number.isFinite));assert(a[3]>0&&a[4]>0&&a[5]>0);boxes++}},world);assert(boxes>100&&boxes<200);
});
test('engine retains a single shared museum buffer across room boundaries',()=>{
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 const passage=source.slice(source.indexOf('function beginStair('),source.indexOf('function doorKey('));
 assert(!/upload\(|deleteBuffer\(|rebuildInterior\(/.test(passage));
 assert(source.includes('Object.values(inside.museum.rooms)'));
 // The physical door engine now receives the same collision-adjusted
 // displacement used by the player locomotion solver, not raw input.
 const movement=source.slice(source.indexOf('let dx=walkX*STEP,dz=walkZ*STEP'),source.indexOf('// Remove phantom held-input momentum'));
 assert(movement.startsWith('let dx=walkX*STEP,dz=walkZ*STEP'));
 assert(movement.includes('avoidCitizenBodies(player,{x:player.x+dx,z:player.z+dz},interiorResidents()'));
 assert(movement.includes('dx=target.x-player.x;dz=target.z-player.z'));
 assert(movement.includes('else if(inside?.doors&&gl&&program&&!inside.retail)advanceMuseumRoom(dx,dz)'));
});

test('all museum gates block until fully open and lead to their own traversable vestibule',async()=>{
 const {museumDoorFrame,museumDoorOpening,museumPortalForStep,museumDoorStep}=await import('../public/game/city-museum-doors.mjs');
 for(const [zone,link] of Object.entries(world.links))for(const roomZone of ['hall',zone]){
  const frame=world.rooms[roomZone],room=frame.room,portal=room.portals.find(p=>p.to===(roomZone==='hall'?zone:'hall'));
  const axis=museumDoorFrame(room,portal), point=out=>({x:axis.x+axis.nx*out,z:axis.z+axis.nz*out});
  const edge=portal.side?-.57:-1.19,from=point(edge-.02),to=point(edge+.02);
  assert.equal(museumPortalForStep(room,to),portal);
  const closed=museumDoorStep(room,portal,from,to,0);
  assert(!closed.crosses);assert.notDeepEqual(closed.point,to);
  assert(!museumDoorStep(room,portal,from,to,museumDoorOpening(0,.27,true)).crosses);
  const open=museumDoorStep(room,portal,from,to,museumDoorOpening(0,.55,true));
  assert(open.crosses);assert.deepEqual(open.point,to);
  assert(!museumDoorStep(room,portal,from,from,1).crosses);
  const p=toMuseum(frame,from);assert(connectorWalkable(link,p.x,p.z));
 }
 assert.equal(museumDoorOpening(0,0,true,true),1);
});

test('upper staircase remains walkable from offset positions short of the receiving vestibule',()=>{
 const link=world.links.upper,landing=link.vestibules[1];
 // Both browser failures had already reached the upper floor height but
 // were still short of the receiving vestibule, not blocked in geometry.
 for(const start of [
  {x:17.109768302956503,z:-4.198889234587745},
  {x:20.560805835458222,z:-4.523292895595634},
  {x:20.52706617830474,z:-4.311462718718073}
 ]){
  assert(connectorWalkable(link,start.x,start.z));
  assert.equal(connectorHeight(link,start.x),4.8);
  assert.equal(connectorLanding(world,link,start),null);
  let p=start;
  for(let i=0;i<600&&!connectorLanding(world,link,p);i++){
   const recenter=Math.abs(p.z-landing.z)>.22;
   p=connectorMove(link,p,recenter?0:3.2/120,recenter?Math.sign(landing.z-p.z)*3.2/120:0);
  }
  assert.equal(connectorLanding(world,link,p),'upper');
  assert.equal(connectorHeight(link,p.x),4.8);
  const local=fromMuseum(world.rooms.upper,p);
  assert(!insideBlocked(world.rooms.upper.room,local.x,local.z));
 }
});

test('open side gate gently aligns an off-center real approach without widening or teleporting',async()=>{
 const {museumDoorFrame,museumDoorStep}=await import('../public/game/city-museum-doors.mjs');
 const room=world.rooms.hall.room,portal=room.portals.find(p=>p.to==='upper'),link=world.links.upper;
 const axis=museumDoorFrame(room,portal),start={x:5.7894460482964405,z:-4.985457332941493};
 assert(!connectorWalkable(link,start.x,start.z));
 const closed=museumDoorStep(room,portal,start,{x:start.x+.054,z:start.z},.99);
 assert(!closed.crosses);assert.equal(closed.point.z,start.z);
 let p=start,crossed=false;
 for(let i=0;i<60;i++){
  const to={x:p.x+.054,z:p.z-.0005},a=museumDoorStep(room,portal,p,to,1);
  if(a.crosses){assert(connectorWalkable(link,p.x,p.z));crossed=true;break;}
  const next=insideMove(room,p,a.point.x-p.x,a.point.z-p.z);
  assert(!insideBlocked(room,next.x,next.z));assert(Math.hypot(next.x-p.x,next.z-p.z)<=.07);p=next;
 }
 assert(crossed);
 const outside={x:axis.x-.575,z:axis.z+.95},blocked=museumDoorStep(room,portal,outside,{...outside,x:outside.x+.054},1);
 assert(!blocked.crosses);assert.equal(blocked.point.z,outside.z);
 assert(!museumDoorStep(room,portal,start,start,1).crosses);
});
