import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,cityEntrances,parcels,roads,bounds,blocked,blockedVehicle,move} from '../public/game/city-map.mjs';
import {findRoute,readCheckpoint} from '../public/game/city-motion.mjs';
import {insideBlocked,insideMove,stationPoints} from '../public/game/city-life.mjs';
import {hallExitStep} from '../public/game/city-entrances.mjs';
import {enclosedRoomCamera,roomCameraBlocked} from '../public/game/city-camera.mjs';
import {lunarTowers,LUNAR_SEAM,LUNAR_BANK,lunarThreshold,lunarRegion,lunarSurfacePoint,lunarGround,lunarTowerNear,lunarEntryStep,lunarRoute,lunarReturn} from '../public/game/city-lunar-access.mjs';
import {addLunarCauseway} from '../public/game/city-lunar-geometry.mjs';
import {lunarRoom,lunarFloorAction,lunarObject,addLunarInterior,addLunarVault} from '../public/game/city-lunar-room.mjs';
import {addLunarTower,lunarTowerOffsets,silverMoon} from '../public/game/city-silver-moon.mjs';
import {inspectionSubject} from '../public/game/city-inspection.mjs';
import {scaleMaterial} from '../public/game/city-luxury.mjs';
const src=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),section=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const mesh=new Function('mul',section('function mesh(){','// X Dimension:')+'return mesh;')(scaleMaterial);
function walk(path){
 assert(path.length>=2);let p={...path[0]},last=lunarGround(p)??0;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.06)||1;
  for(let j=0;j<n;j++){p=move(p,(b.x-a.x)/n,(b.z-a.z)/n);assert(!blocked(p.x,p.z));const next=lunarGround(p)??0;assert(Math.abs(last-next)<=.15+1e-6,'ground step '+JSON.stringify(p)+' '+last+' '+next);last=next;}
  assert(Math.hypot(p.x-b.x,p.z-b.z)<.03,JSON.stringify({p,b}));
 }return p;
}
test('three original tower positions, 48 canonical modules, 51 parcels, 12 routes and the old z98 bound are preserved',()=>{
 assert.deepEqual(lunarTowerOffsets,[-12,0,12]);assert.deepEqual(lunarTowers.map(t=>[t.x,t.z]),[[97,127],[109,127],[121,127]]);
 assert.equal(LUNAR_BANK,127);assert.equal(bounds.maxZ,98);assert.equal(buildings.length,48);assert.equal(cityEntrances.length,51);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 assert(lunarTowers.every(t=>!buildings.some(b=>b.id===t.id)&&!('path'in t)));
 assert(blocked(114.5,82.55));assert(!blocked(silverMoon.door.x,silverMoon.door.z));
 assert(!blocked(LUNAR_SEAM.x,LUNAR_SEAM.z));assert(blockedVehicle(109,99));
 assert(blocked(100,109));assert(blocked(109,140));assert(blocked(87,127));assert(blocked(109,127));
 assert(!lunarRegion({x:92,z:97.3}));
});
test('all three towers have collision-safe GPS from actual city, physical threshold and return via the bridge',()=>{
 const origin={x:109,z:80},destination=buildings.find(b=>b.id==='editions').door;
 for(const t of lunarTowers){
  const route=lunarRoute(origin,t,false,blocked,findRoute);assert(route.length>=2);assert.deepEqual(route.at(-1),t.door);
  const fromCity=lunarRoute({x:0,z:0},t,false,blocked,findRoute);assert(fromCity.length>=2);assert.deepEqual(fromCity.at(-1),t.door);walk(fromCity);
  const p=walk(route);assert(lunarTowerNear(p)?.id===t.id);assert.equal(lunarSurfacePoint(t.x,p.z),2.8);
  const crossing=move(p,0,.62);assert(crossing.z>=lunarThreshold);assert.equal(lunarEntryStep(p,crossing)?.id,t.id);
  assert(!lunarEntryStep({x:t.x+1.1,z:123},{x:t.x+1.1,z:124}));
  assert(!blocked(lunarReturn(t).x,lunarReturn(t).z));assert(blockedVehicle(t.x,t.door.z));
  const recovered=readCheckpoint(JSON.stringify({player:lunarReturn(t),car:{x:5,z:0},yaw:0}));assert.deepEqual(recovered.player,lunarReturn(t));
  const routeOut=lunarRoute(lunarReturn(t),{id:'editions',door:destination},false,blocked,findRoute);assert.deepEqual(routeOut.at(-1),destination);walk(routeOut);
 }
 const route=lunarRoute(lunarTowers[0].door,lunarTowers[2],false,blocked,findRoute);walk(route);
});
function rayZ(m,x,y,lo,hi){
 for(let i=0;i<m.p.length;i+=9){const [a,b,c]=[0,3,6].map(k=>m.p.slice(i+k,i+k+3));const dx=b[0]-a[0],dy=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],den=dx*cy-dy*cx;if(Math.abs(den)<1e-8)continue;
 const u=((x-a[0])*cy-(y-a[1])*cx)/den,v=(dx*(y-a[1])-dy*(x-a[0]))/den;if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8){const z=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v;if(z>=lo&&z<=hi)return true;}
 }return false;
}
test('actual exterior arch is a real open recess at each original tower front, and the bridge has finite supported mesh',()=>{
 for(const t of lunarTowers){const m=mesh();addLunarTower(m,t.x,t.z);
  for(const x of [t.x-.45,t.x,t.x+.45])for(const y of [3.1,4.2,5.8,6.6])assert(!rayZ(m,x,y,lunarThreshold-.3,lunarThreshold+1.2),'opaque doorway '+t.id+' '+y);
  assert(rayZ(m,t.x,4.2,lunarThreshold+1.55,lunarThreshold+1.9),'actual back of vestibule');
  assert(rayZ(m,t.x+1.6,4.2,lunarThreshold-.3,lunarThreshold+.3),'stone jamb');
 }
 const bridge=mesh();addLunarCauseway(bridge);assert(bridge.p.every(Number.isFinite));assert(bridge.p.length/9>=200&&bridge.p.length/9<=1600);
 const supportY=(m,x,z)=>{
  const hits=[];for(let i=0;i<m.p.length;i+=9){const [a,b,c]=[0,3,6].map(k=>m.p.slice(i+k,i+k+3));const dx=b[0]-a[0],dz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],den=dx*cz-dz*cx;if(Math.abs(den)<1e-10)continue;
   const u=((x-a[0])*cz-(z-a[2])*cx)/den,v=(dx*(z-a[2])-dz*(x-a[0]))/den;if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)hits.push(a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v);}
  return Math.max(...hits);
 };
 for(let z=97.3;z<118.2;z+=.37)assert(Math.abs(supportY(bridge,109,z)-lunarSurfacePoint(109,z))<1e-6,'physical bridge support '+z);
 for(const t of lunarTowers)for(let i=0;i<5;i++){const z=120.8+(i+.5)*.4;assert(Math.abs(supportY(bridge,t.x,z)-lunarSurfacePoint(t.x,z))<1e-6,'physical step '+t.id+' '+i);}
 console.log('actual lunar extension triangle count',bridge.p.length/9);
});
test('each of the six floor rooms has a distinct original sculpture, physical room geometry, paths and safe camera; local floor portals are explicit',()=>{
 const signatures=new Set();
 for(const t of lunarTowers)for(const floor of [0,1]){
  const r=lunarRoom(t,floor),m=mesh(),vm=mesh(),om=mesh();assert(addLunarInterior(m,r));assert(addLunarVault(vm,r));assert(lunarObject(om,r.objects[0],r));assert(m.p.every(Number.isFinite)&&vm.p.every(Number.isFinite)&&om.p.every(Number.isFinite));
  signatures.add(JSON.stringify(om.p));assert(r.width<t.w&&r.depth<t.depth);assert(!insideBlocked(r,r.entry.x,r.entry.z));
  const s=stationPoints(r)[0];assert(inspectionSubject(r,s));assert(!insideBlocked(r,s.x,s.z));assert(!insideBlocked(r,r.portals[0].x,r.portals[0].z));assert(lunarFloorAction(r,r.portals[0]));assert(!lunarFloorAction(r,r.entry));
  const queue=[[0,0]],seen=new Set(['0,0']),P=([i,j])=>({x:r.entry.x+i*.15,z:r.entry.z+j*.15});
  for(let k=0;k<queue.length;k++){const [i,j]=queue[k],p=P([i,j]);for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){const q=[i+dx,j+dz],key=q.join(','),to=P(q);if(seen.has(key)||insideBlocked(r,to.x,to.z))continue;const actual=insideMove(r,p,dx*.15,dz*.15);if(Math.hypot(actual.x-to.x,actual.z-to.z)>.02)continue;seen.add(key);queue.push(q);}}
  for(const p of [s,r.portals[0],...(r.exit?[r.exit]:[])])assert(queue.some(n=>Math.hypot(P(n).x-p.x,P(n).z-p.z)<.30),t.id+' floor '+floor+' reach '+JSON.stringify(p));
  if(!floor)assert(hallExitStep(r,{x:0,z:r.exit.z-.05},{x:0,z:r.exit.z+.05}));
  for(const p of [r.entry,s,r.portals[0]])for(const aspect of [.55,1.6])for(let i=0;i<8;i++){const pose=enclosedRoomCamera({player:p,yaw:i*Math.PI/4,room:r,aspect,zoom:1});assert(pose.eye.every(Number.isFinite));assert(pose.eye[1]<r.height);if(!pose.eyeView)assert(!roomCameraBlocked(r,pose.eye[0],pose.eye[2],aspect));}
 }assert.equal(signatures.size,6);
 assert(src.includes('if(lunar&&enterLunarTower(lunar))return;'));assert(src.includes('if(changeLunarFloor())return;'));assert(src.includes('if(inside.room.lunarScene)walking=false'));
});
test('real tower entry, local floor passage and exit functions use the same return gate with no canonical visit or service',()=>{
 const actual=new Function('lunarRoom','lunarReturn','lunarFloorAction','insideBlocked','mesh','addLunarInterior',`
 return t=>{
  let inside=null,driving=false,flight={},program={},yaw=Math.PI,heading=0,overview=false,lookElevation=null,target=t,interiorBuffer=null,museumDoorBuffer=null,mallNav=[],mallOrigin=null,activeQuest=null;
  const player={...t.door},gl={STATIC_DRAW:1,deleteBuffer(){}},nodes=new Map(),history=[],checkpoints=[];
  const $=id=>{if(!nodes.has(id))nodes.set(id,{setAttribute(){}});return nodes.get(id)};
  const flying=()=>false,clear=()=>{},refreshRoute=()=>{},saveCheckpoint=()=>checkpoints.push({...inside?.returnPos,...(!inside?player:{})}),syncPlace=b=>history.push(b?.id||null),syncRoom=()=>{if(inside.room.zone!=='hall')history.push(inside.room.zone)},updateCameraControls=()=>{},updateHud=()=>{},minimap=()=>{},closeInspection=()=>{},closeWorldScreen=()=>{},updateJournal=()=>{},showDiscovery=()=>{};
  const interiorScene=r=>{const m=mesh();addLunarInterior(m,r);return m},upload=m=>({count:m.p.length/3,p:1,c:2,n:3,mat:4});
  ${section('function enterLunarTower(t){','function enterShopping(site){')}
  ${section('function leaveInterior(walking=false){','const dir=')}
  if(!enterLunarTower(t))throw Error('entry failed');const entered=inside.room.zone,start={...player},count=interiorBuffer.count;
  Object.assign(player,{x:inside.room.portals[0].x,z:inside.room.portals[0].z});if(!changeLunarFloor())throw Error('upper failed');
  const upper=inside.room.zone,upperPos={...player},upperBlocked=insideBlocked(inside.room,player.x,player.z);
  if(!changeLunarFloor())throw Error('descent failed');const down=inside.room.zone;
  leaveInterior(true);return {entered,start,count,upper,upperPos,upperBlocked,down,returnPos:{...player},closed:inside===null,history,checkpoints};
 };
 `)(lunarRoom,lunarReturn,lunarFloorAction,insideBlocked,mesh,addLunarInterior);
 for(const t of lunarTowers){const r=actual(t);assert.equal(r.entered,'hall');assert(r.count>100);assert.equal(r.upper,'upper');assert(!r.upperBlocked);assert.equal(r.down,'hall');assert(r.closed);assert.deepEqual(r.returnPos,lunarReturn(t));assert.deepEqual(r.history,[t.id,t.id,'upper',t.id,null]);assert(r.checkpoints.every(p=>p.x===t.x&&p.z===lunarReturn(t).z));}
});
