import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
import {shoppingSites,shoppingRoom} from '../public/game/city-shopping.mjs';
import {museumWorld,connectorWalkable,connectorHeight} from '../public/game/city-museum-world.mjs';
import {enclosedRoomCamera,enclosedCameraBlocked,enclosedConnectorCamera,cameraElevation,roomDoorCameraClearance} from '../public/game/city-camera.mjs';

const building=id=>buildings.find(b=>b.id===id);
const sites=[['museum','hall'],['museum','modern'],['academy','upper'],['lab','wing'],['market','hall'],['dao','wing'],['editions','hall']].map(([id,z])=>roomFor(building(id),z));
const mall=shoppingSites.find(s=>s.id==='stage-hall');sites.push(shoppingRoom(mall,roomFor(building(mall.service),'hall')));
test('eight different actual rooms: requested eyes and follow remain inside the walkable envelope',()=>{
 let samples=0,follow=0,fallback=0;
 for(const room of sites){
  const continuous=!!museumWorld(building(room.id));
  const players=[room.entry];for(let x=-room.width/2+.6;x<room.width/2-.5;x+=1.3)for(let z=-room.depth/2+.6;z<room.depth/2-.5;z+=1.3)if(!insideBlocked(room,x,z))players.push({x,z});
  for(const player of players)for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2])for(const aspect of [.52,1.6,2.4]){
   if(insideBlocked(room,player.x,player.z))continue;
   for(const firstPerson of [false,true]){
    const before={...player},p=enclosedRoomCamera({player,yaw,room,aspect,firstPerson,continuous,elevation:.34,jump:.3});
    assert(p.eye.every(Number.isFinite)&&p.center.every(Number.isFinite));assert(p.eye[1]<room.height-.25);
    assert.deepEqual(player,before);assert(Math.abs(cameraElevation(p.center,p.eye)-.34)<1e-8);
    assert(!enclosedCameraBlocked(room,p.eye[0],p.eye[2],aspect,{continuous,swing:!p.eyeView}),room.id+' '+JSON.stringify({player,aspect,yaw,firstPerson,pose:p}));
    if(firstPerson){assert(p.eyeView&&!p.automatic);assert(Math.hypot(p.eye[0]-player.x,p.eye[2]-player.z)<=.180001);}
    else if(p.eyeView){assert(p.automatic);fallback++}else{assert(!p.automatic);follow++}
    samples++;
   }
  }
 }
 assert(samples>10000);assert(follow>100&&fallback>100);
});
test('physical museum corridors and stairway keep subjective view at tread-relative eye level',()=>{
 let count=0;const world=museumWorld(building('museum'));
 for(const link of Object.values(world.links))for(let i=1;i<link.points.length;i++){
  const a=link.points[i-1],b=link.points[i];
  for(let t=0;t<=1;t+=.05){
   const player={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
   for(const aspect of [.52,1.6,2.4])for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    const walkable=(x,z,r)=>connectorWalkable(link,x,z,r),height=x=>connectorHeight(link,x);
    if(!walkable(player.x,player.z,roomDoorCameraClearance(aspect)))continue;
    const pose=enclosedConnectorCamera({player,yaw,aspect,walkable,height,firstPerson:true,elevation:-.5});
    assert(pose.eyeView&&!pose.automatic);assert.equal(pose.eye[0],player.x);assert.equal(pose.eye[2],player.z);
    assert(Math.abs(pose.eye[1]-height(player.x)-1.68)<1e-8);assert(Math.abs(cameraElevation(pose.center,pose.eye)+.5)<1e-8);
    const follow=enclosedConnectorCamera({player,yaw,aspect,walkable,height});
    assert(walkable(follow.eye[0],follow.eye[2],roomDoorCameraClearance(aspect)));count++;
   }
  }
 }
 assert(count>1000);
});
test('C request, V wide, elevation and compact direct HUD control are wired independently',()=>{
 const js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert.equal((html.match(/id="eyeView"/g)||[]).length,1);assert(html.includes('class="camera-quick"'));
 assert(html.includes('aria-pressed="false"'));assert(js.includes('firstPerson:interiorEye'));assert(js.includes('canvas.dataset.cameraRequested'));
 assert(js.includes('canvas.dataset.cameraFallback'));assert(js.includes('function updateCameraControls'));
 const room=sites[0],player=room.entry;
 const a=enclosedRoomCamera({player,room,yaw:0,firstPerson:true,zoom:.6}),b=enclosedRoomCamera({player,room,yaw:0,firstPerson:true,zoom:1.8});
 assert(a.fov<b.fov);
});
