import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,insideMove} from '../public/game/city-life.mjs';
import {innerDoorFrame,innerDoorStep,addInnerDoorFrame,addInnerDoorLeaves} from '../public/game/city-inner-doors.mjs';
import {roomDoorCameraClearance,roomDoorCameraBlocked,roomCameraBlocked,followCamera,immersiveRoomCamera} from '../public/game/city-camera.mjs';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
// Capture the actual emitted door geometry, not an invented opaque wall.
function doorTriangles(room,portal,opening){
 const triangles=[],quad=(a,b,c,d)=>triangles.push([a,b,c],[a,c,d]),box=(x,y,z,w,h,d)=>{
  const X=x-w/2,Z=z-d/2,W=x+w/2,D=z+d/2,Y=y+h,a=[X,y,Z],b=[W,y,Z],c=[W,y,D],e=[X,y,D],A=[X,Y,Z],B=[W,Y,Z],C=[W,Y,D],E=[X,Y,D];
  quad(a,b,B,A);quad(b,c,C,B);quad(c,e,E,C);quad(e,a,A,E);quad(A,B,C,E);quad(a,b,c,e);
 };
 const m={quad,box};addInnerDoorFrame(m,room,portal,Boolean(room.architecture));addInnerDoorLeaves(m,room,portal,opening,Boolean(room.architecture));return triangles;
}
function rayHit(origin,dir,triangles,near=.10){
 let closest=Infinity;
 for(const [a,b,c] of triangles){
  // Entire triangle behind a forward ray can never intersect.
  if(dir[2]<0&&a[2]>origin[2]&&b[2]>origin[2]&&c[2]>origin[2])continue;
  const u=sub(b,a),v=sub(c,a),h=cross(dir,v),det=dot(u,h);
  if(Math.abs(det)<1e-8)continue;
  const f=1/det,s=sub(origin,a),j=f*dot(s,h);if(j<0||j>1)continue;
  const q=cross(s,u),k=f*dot(dir,q);if(k<0||j+k>1)continue;
  const t=f*dot(v,q);if(t>=near)closest=Math.min(closest,t);
 }
 return closest;
}
const archive=roomFor(buildings.find(b=>b.id==='academy'),'upper');
const archivePose=(player,aspect,legacy=false)=>{
 const yaw=.01,room=legacy?{...archive,portals:[]}:archive,p=followCamera({player,yaw,room,aspect,isBlocked:(x,z)=>roomCameraBlocked(room,x,z,aspect)});
 return {...p,eye:[p.eye[0],Math.max(2.5,p.eye[1]),p.eye[2]],center:[player.x-Math.sin(yaw)*3.4,3.25,player.z-Math.cos(yaw)*3.4]};
};
test('Archives trailer regression: the old orbit actually clips the emitted door lintel; corrected orbit clears it',()=>{
 // This is the walkable position immediately after the user-reported
 // occlusion in the reproducible 960x540 game capture, canvas 960x286.
 const player={x:-.0482,z:4.88},aspect=960/286,old=archivePose(player,aspect,true),now=archivePose(player,aspect);
 assert(!insideBlocked(archive,player.x,player.z));
 assert(old.eye[2]>11.70&&old.eye[1]>3.12);
 const frame=doorTriangles(archive,archive.portals[0],0);
 const oldHit=rayHit(old.eye,unit(sub(old.center,old.eye)),frame);
 assert(oldHit<.3,'actual old centre ray hits the rendered lintel at near clip');
 assert(now.eye[2]<11.35&&now.eye[2]>10.9,'retract before the real door, no forced first-person');
 assert.equal(rayHit(now.eye,unit(sub(now.center,now.eye)),frame),Infinity);
 assert(old.distance-now.distance<1,'only small retraction, preserve composition');
});
test('Walkable archive route stays clear of actual portal geometry for opening transitions and wide/mobile view',()=>{
 const portal=archive.portals[0],aspectList=[.6,1.6,960/286],meshes=[0,.25,.5,.75,1].map(n=>doorTriangles(archive,portal,n));
 for(const aspect of aspectList)for(let z=9.7;z>=4.76;z-=.12){
  const player={x:(z-9.7)*.01,z};if(insideBlocked(archive,player.x,player.z))continue;
  const p=archivePose(player,aspect),direction=unit(sub(p.center,p.eye)),right=unit(cross(direction,[0,1,0])),up=cross(right,direction),f=Math.tan(Math.PI/5);
  for(const a of [-1,0,1])for(const b of [-1,0,1]){
   const ray=unit(direction.map((v,i)=>v+a*aspect*f*right[i]+b*f*up[i]));
   for(const triangles of meshes)assert.equal(rayHit(p.eye,ray,triangles),Infinity,'door must remain behind the camera');
  }
  assert(!roomDoorCameraBlocked(archive,p.eye[0],p.eye[2],aspect));
 }
});
test('All authored front and side portal frames share the camera envelope, without modifying walking or opening',()=>{
 let front=0,side=0;
 for(const building of buildings)for(const zone of roomZonesFor(building)){
  const room=roomFor(building,zone);
  for(const portal of room.portals||[]){
   const frame=innerDoorFrame(room,portal,Boolean(room.architecture));if(portal.side)side++;else front++;
   for(const aspect of [.6,1.6,3.36]){
    const r=roomDoorCameraClearance(aspect);assert(r>=.18);
    const at=(out,across=0)=>({x:frame.x+frame.nx*out+frame.tx*across,z:frame.z+frame.nz*out+frame.tz*across});
    for(const q of [at(0),at(-.21),at(.8),at(0,1.35)])assert(roomDoorCameraBlocked({...room,portals:[portal]},q.x,q.z,aspect),room.id+' '+zone);
    const clear=at(-.21-r-.025),outside=at(0,1.40+r+.025);
    assert(!roomDoorCameraBlocked({...room,portals:[portal]},clear.x,clear.z,aspect));
    assert(!roomDoorCameraBlocked({...room,portals:[portal]},outside.x,outside.z,aspect));
    const yaw=Math.atan2(frame.nx,frame.nz);
    const anchor=at(-1.28);if(insideBlocked(room,anchor.x,anchor.z))continue;
    const orbit=followCamera({player:anchor,yaw,room,aspect,isBlocked:(x,z)=>roomCameraBlocked(room,x,z,aspect)});
    assert(orbit.eye.every(Number.isFinite)&&orbit.center.every(Number.isFinite));
    assert(!roomDoorCameraBlocked(room,orbit.eye[0],orbit.eye[2],aspect),room.id+' '+zone);
    const pose=immersiveRoomCamera({player:anchor,yaw,room,aspect});
    assert(pose.eye.every(Number.isFinite));assert(!roomDoorCameraBlocked(room,pose.eye[0],pose.eye[2],aspect));
   }
  }
 }
 assert(front>100&&side>0);
 const portal=archive.portals[0],from={x:0,z:10.45},to={x:0,z:10.8};
 assert(!innerDoorStep(archive,portal,from,to,0,true).crosses);
 assert(innerDoorStep(archive,portal,from,to,1,true).crosses);
 assert(insideMove(archive,{x:0,z:6},0,-.4).z<6,'player walking collision is unchanged');
});
test('Zero clearance at a portal uses the walkable camera anchor without backward penetration',()=>{
 const near={x:0,z:11.41},room=archive,yaw=.01,aspect=3.36;
 const p=followCamera({player:near,yaw,room,aspect,isBlocked:(x,z)=>roomCameraBlocked(room,x,z,aspect)});
 assert.equal(p.distance,0);assert.equal(p.eye[0],near.x);assert.equal(p.eye[2],near.z);
 assert(p.center[2]<near.z);assert(p.eye.every(Number.isFinite));
});
