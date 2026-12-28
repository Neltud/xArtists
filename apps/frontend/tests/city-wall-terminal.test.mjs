import {artWallFrames} from '../public/game/city-art-wall.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {shoppingSites,shoppingRoom} from '../public/game/city-shopping.mjs';
import {insideBlocked,nearTerminal,stationPoints} from '../public/game/city-life.mjs';
import {formContains,formActive} from '../public/game/city-room-forms.mjs';
import {screenCorners,projectScreen,screenTransform,canUseScreen} from '../public/game/spatial-screen.mjs';
import {addWallTerminal,terminalCameraPose,wallTerminalBlocked} from '../public/game/city-wall-terminal.mjs';
import {enclosedCameraBlocked} from '../public/game/city-camera.mjs';
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
const cameraFns=new Function(source.slice(source.indexOf('const norm=v=>'),source.indexOf('function shader('))+';return {camera,perspective}')();
const meshFns=()=>new Function('mul',source.slice(source.indexOf('function mesh(){'),source.indexOf('// X Dimension: static'))+';return mesh()')((c,k)=>c.map(x=>x*k));
const rooms=buildings.flatMap(b=>roomZonesFor(b).map(z=>roomFor(b,z)));
const retail=shoppingSites.map(s=>shoppingRoom(s,roomFor(buildings.find(b=>b.id===s.service))));
test('all canonical 146 rooms and four separate retail rooms have reachable wall-mounted service panels',()=>{
 assert.equal(rooms.length,146);assert.equal(retail.length,4);let samples=0;
 for(const r of [...rooms,...retail]){
  const label=r.id+':'+r.zone,s=r.wallScreen;assert(s,label);assert.deepEqual(r.terminal,s.stand);
  assert(!insideBlocked(r,r.terminal.x,r.terminal.z),label);assert(nearTerminal(r,r.terminal));assert(canUseScreen(r,r.terminal));
  assert(Math.abs(Math.hypot(s.face.x-s.mount.x,s.face.z-s.mount.z)-.245)<1e-8);
  assert(!wallTerminalBlocked(r,r.terminal.x,r.terminal.z));
  const corners=screenCorners(r);assert.equal(corners.length,4);
  for(const a of artWallFrames(r))for(let u=-s.width/2;u<=s.width/2+.01;u+=.12){const x=s.face.x+s.tangent[0]*u,z=s.face.z+s.tangent[1]*u;assert(Math.abs(z-a.z)>=.55||Math.abs(x-a.x)>=a.w/2+.1,label+' art wall');}
  for(const [x,y,z] of corners){assert(formContains(formActive(r),x,z,0),label+' physical form');assert(y>0&&y<r.height);}
  for(const q of [r.entry,r.exit,...(r.portals||[]),...stationPoints(r)].filter(Boolean))assert(!insideBlocked(r,q.x,q.z),label+' '+JSON.stringify(q));
  // Independent navigation flood from the actual entry using actual collision.
  const h=.55,key=(x,z)=>x+','+z,ix=Math.round(r.entry.x/h),iz=Math.round(r.entry.z/h),seen=new Set([key(ix,iz)]),queue=[[ix,iz]];
  assert(!insideBlocked(r,ix*h,iz*h),label);let reached=false;
  for(let i=0;i<queue.length;i++){
   const [x,z]=queue[i];if(Math.hypot(x*h-r.terminal.x,z*h-r.terminal.z)<.65){reached=true;break;}
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,k=key(xx,zz);if(seen.has(k))continue;seen.add(k);if(!insideBlocked(r,xx*h,zz*h)&&!insideBlocked(r,(x+xx)*h/2,(z+zz)*h/2))queue.push([xx,zz]);}
  }
  assert(reached,label+' inaccessible');samples+=queue.length;
 }
 assert(samples>10000);console.log('Verified room count',rooms.length+retail.length,'navigation grid visits',samples);
});
test('real screen mesh and native projection face the same wall in each room, no middle stand',()=>{
 for(const r of [...rooms,...retail]){
  const s=r.wallScreen,m=meshFns();m.p.length=0;m.c.length=0;m.mat.length=0;
  assert(addWallTerminal(m,r,[1,1,1],[.3,.3,.3],[.1,.1,.1]));assert(m.p.length>0&&m.p.every(Number.isFinite));
  for(let i=0;i<m.p.length;i+=3){const dx=m.p[i]-s.mount.x,dz=m.p[i+2]-s.mount.z,v=dx*s.normal[0]+dz*s.normal[1];assert(v>=-.0001&&v<=.27,r.id+' central protrusion');}
  const q=terminalCameraPose(r,1.6);assert(q.safe,r.id+':'+r.zone);
  const pts=projectScreen(screenCorners(r),cameraFns.camera(q.eye,q.center),cameraFns.perspective(1.6),960,600);
  assert(pts&&screenTransform(pts,960,480),r.id+':'+r.zone+' projection');
 }
 assert(source.includes('addWallTerminal(m,room'));assert(source.includes('terminalCameraPose(inside.room,w/h)'));assert(source.includes('q.safe===false||!projectScreen'));
});
