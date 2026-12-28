import {addWallTerminal} from '../public/game/city-wall-terminal.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,cityEntrances,parcels,roads,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {roomFor,roomTransition,nearMuseumExit} from '../public/game/city-rooms.mjs';
import {insideBlocked,insideMove,stationPoints,nearTerminal} from '../public/game/city-life.mjs';
import {formContains,addRoomForm,addRoomEnclosure,formActive} from '../public/game/city-room-forms.mjs';
import {materialColor,scaleMaterial} from '../public/game/city-luxury.mjs';
import {roomFinish} from '../public/game/city-visuals.mjs';
import {addInteriorFloorFinish,addInteriorCeiling,usesNewFloorFinish,ceilingVisible} from '../public/game/city-interior-finishes.mjs';
import {enclosedRoomCamera,roomCameraBlocked} from '../public/game/city-camera.mjs';
import {artWallFrames} from '../public/game/city-art-wall.mjs';
import {screenVertices} from '../public/game/city-market-screen.mjs';
import {marketplaceHall,marketplaceMountFixtures,marketplaceVaultHeight,marketplaceLightFixtures,addMarketplaceHallObject,addMarketplaceHallTerminal,addMarketplaceHallFloorMarkers} from '../public/game/city-marketplace-hall.mjs';
import {addMuseumPremiumObject,addMuseumPremiumTerminal,addMuseumPremiumFloorMarkers} from '../public/game/city-museum-premium.mjs';
import {addLibraryObject} from '../public/game/city-library.mjs';
import {archiveObject} from '../public/game/city-archives.mjs';
import {addMaterialGalleryObject} from '../public/game/city-material-gallery.mjs';
import {appendCityAsset,cityAssetForKind,cityAssetScale} from '../public/game/city-assets.mjs';
import {addInteriorInformationMount} from '../public/game/city-interior-information.mjs';
import {addInnerDoorFrame} from '../public/game/city-inner-doors.mjs';
import {addMarketEntry,marketEntryPlane,marketEntryStep,marketEntryReturn} from '../public/game/city-market-entry.mjs';
const b=buildings.find(b=>b.id==='market'),r=roomFor(b,'hall');
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
const section=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>=0&&j>i);return source.slice(i,j);};
const bindings={addWallTerminal,mul:scaleMaterial,materialColor,roomFinish,formActive,addRoomForm,addInteriorFloorFinish,usesNewFloorFinish,addMuseumPremiumObject,addMarketplaceHallObject,addLibraryObject,archiveObject,addMaterialGalleryObject,appendCityAsset,cityAssetForKind,cityAssetScale,addInteriorInformationMount,addMarketEntry,addMuseumPremiumTerminal,addMarketplaceHallTerminal,addMuseumPremiumFloorMarkers,addMarketplaceHallFloorMarkers,addInnerDoorFrame};
// Invoke actual production functions with real imported geometry and only the
// runtime mesh builder extracted from the game. No second room implementation.
const f=new Function(...Object.keys(bindings),section('function mesh(){','// X Dimension:')+section('function dimensionRelief(','// A saved draft appears')+'return {mesh,interiorGeometry,appendRoomObject};')(...Object.values(bindings));
const roomMesh=f.interiorGeometry(r,b);
function rayZ(mesh,x,y,z0,z1){
 const hits=[];for(let i=0;i<mesh.p.length;i+=9){
  const [a,d,c]=[0,3,6].map(k=>mesh.p.slice(i+k,i+k+3));
  const dx=d[0]-a[0],dy=d[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],den=dx*cy-dy*cx;
  if(Math.abs(den)<1e-10)continue;
  const u=((x-a[0])*cy-(y-a[1])*cx)/den,v=(dx*(y-a[1])-dy*(x-a[0]))/den;
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8){const z=a[2]+(d[2]-a[2])*u+(c[2]-a[2])*v;if(z>=z0&&z<=z1)hits.push(z)}
 }
 return hits;
}
test('four real Marketplace artwork surfaces fit the actual polygon, are supported & unoccluded, not fake listing media',()=>{
 assert(marketplaceHall(r));assert.equal(b.path,'/explore/market');
 const frames=artWallFrames(r);assert.deepEqual(frames.map(q=>q.slot),[0,1,2,3]);assert.equal(frames.length,4);
 assert.deepEqual(r.fixtures,marketplaceMountFixtures(r));assert.equal(r.fixtures.length,4);
 for(const q of frames){
  for(const s of [-1,1])assert(formContains(r.form,q.x+s*(q.w/2+.13),q.z,.05),q.slot+' rear frame outside polygon');
  const vertices=screenVertices(q);assert.equal(vertices.length,30);
  for(const [u,v] of [[-.35,.20],[-.35,.8],[.35,.20],[.35,.8]]){
   const x=q.x+u*q.w,y=q.y+v*q.h;
   assert(rayZ(roomMesh,x,y,q.z-.25,q.z-.001).length>0,'missing actual backing '+q.slot);
   assert.equal(rayZ(roomMesh,x,y,q.z+.002,q.z+.55).length,0,'occluded live display '+q.slot);
  }
  assert(insideBlocked(r,q.x,q.z),'frame mount collision');
  assert(!insideBlocked(r,q.x,q.z+.9),'approach must remain free');
 }
 assert(!marketplaceHall(roomFor(b,'wing')));assert(!marketplaceHall(roomFor(b,'upper')));
 assert.equal(artWallFrames(roomFor(b,'wing')).length,4);
});
test('existing room dimensions, 3 objects, entry, wall-screen activation, 2 portals and physical auto-door remain unchanged and reachable',()=>{
 assert.deepEqual([r.width,r.depth,r.height],[16,20,5.2]);
 assert.deepEqual(r.entry,{x:0,z:7.7});assert.deepEqual(r.exit,{x:0,z:9,label:'Rue'});
 assert(r.wallScreen);assert.deepEqual(r.terminal,r.wallScreen.stand);assert(!insideBlocked(r,r.terminal.x,r.terminal.z));assert.deepEqual(r.portals.map(q=>[q.to,q.x,q.z]),[['wing',-6.4,7.7],['upper',6.4,7.7]]);
 assert.deepEqual(r.objects.map(o=>[o.kind,o.x,o.z,o.w,o.h,o.d]),[['stall',-5.2,-2.35,2.5,1.1,1.8],['display',5.2,-2.9000000000000004,2,1.7,1],['counter',0,-7.4,2.6,1.15,1.5]]);
 const step=.25,queue=[[0,0]],seen=new Set(['0,0']),P=([i,j])=>({x:r.entry.x+i*step,z:r.entry.z+j*step});
 for(let k=0;k<queue.length;k++){const [i,j]=queue[k],p=P([i,j]);for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
  const n=[i+dx,j+dz],key=n.join(','),to=P(n);if(seen.has(key)||insideBlocked(r,to.x,to.z))continue;
  const actual=insideMove(r,p,dx*step,dz*step);if(Math.hypot(actual.x-to.x,actual.z-to.z)>.02)continue;seen.add(key);queue.push(n);
 }}
 const anchors=[...stationPoints(r),r.terminal,r.exit,...r.portals,...artWallFrames(r).map(q=>({x:q.x,z:q.z+.9}))];
 for(const p of anchors)assert(queue.some(n=>Math.hypot(P(n).x-p.x,P(n).z-p.z)<.30),JSON.stringify(p));
 for(const q of r.portals){const next=roomTransition(b,r,q);assert.equal(next.room.zone,q.to);assert.equal(roomTransition(b,next.room,next.room.portals[0]).room.zone,'hall');}
 assert(nearTerminal(r,r.terminal));assert(nearMuseumExit(r,r.exit));
 const z=marketEntryPlane(b),x=b.door.x;
 assert(!blocked(x,b.door.z));assert(blockedVehicle(x,b.door.z));
 assert(!marketEntryStep(b,{x,z:z+.7},{x,z:z-.15},.6).enters);assert(marketEntryStep(b,{x,z:z+.7},{x,z:z-.15},1).enters);
 assert(!blocked(marketEntryReturn(b).x,marketEntryReturn(b).z,.44));
 assert.deepEqual([buildings.length,cityEntrances.length,parcels.length,roads.length],[48,51,51,12]);
});
test('true hall mesh is bounded; object close inspection matches placement, vault has six actual luminous fixtures and camera-safe reveal',()=>{
 for(const [i,o] of r.objects.entries()){
  const m=f.mesh(),expected=f.mesh();assert(addMarketplaceHallObject(expected,o,r));
  f.appendRoomObject(m,o,i,b.color,roomFinish(b.group).light,r,b);
  for(const k of ['p','c','mat'])assert.deepEqual(m[k],expected[k]);
  assert(m.p.length>=9*50);
  for(let j=0;j<m.p.length;j+=3){assert(Math.abs(m.p[j]-o.x)<=o.w/2+1e-8&&Math.abs(m.p[j+2]-o.z)<=o.d/2+1e-8);assert(m.p[j+1]>=0&&m.p[j+1]<r.height);}
  assert(insideBlocked(r,o.x,o.z));
 }
 const ceiling=f.mesh();addInteriorCeiling(ceiling,r,b);addRoomEnclosure(ceiling,r,materialColor([.7,.7,.7],'plaster'),materialColor([.7,.6,.4],'metal'),materialColor);
 for(const m of [roomMesh,ceiling]){assert.equal(m.p.length,m.c.length);assert.equal(m.p.length,m.mat.length);assert(m.p.every(Number.isFinite)&&m.mat.every(Number.isFinite));}
 console.log('actual Marketplace triangles main',roomMesh.p.length/9,'ceiling/enclosure',ceiling.p.length/9);
 assert(roomMesh.p.length/9<=3500&&ceiling.p.length/9<=900);
 const lights=marketplaceLightFixtures(r);assert.equal(lights.length,6);
 assert(lights.every(q=>q.y<marketplaceVaultHeight(r,q.x)&&q.y>4.5));
 for(const p of [r.entry,r.terminal,...stationPoints(r),...r.portals])for(const a of [.55,1.6])for(const zoom of [.6,1,1.8])for(let i=0;i<8;i++){
  const pose=enclosedRoomCamera({player:p,yaw:i*Math.PI/4,room:r,aspect:a,zoom});
  assert(pose.eye.every(Number.isFinite));assert(pose.eye[1]<r.height);
  if(!pose.eyeView)assert(!roomCameraBlocked(r,pose.eye[0],pose.eye[2],a));
  if(ceilingVisible(r,pose.eye))assert(pose.eye[1]<marketplaceVaultHeight(r,pose.eye[0])-.10);
 }
 assert(!ceilingVisible(r,[7.0,4.9,0]));assert(!ceilingVisible(r,[0,1.72,0],{wide:true}));
});
