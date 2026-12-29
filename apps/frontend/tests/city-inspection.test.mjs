import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspectionSubject,inspectionDescription,inspectionPose,isolatedInspectionPose,projectMarker,layoutMarkers,compactRoomMarkers} from '../public/game/city-inspection.mjs'
import {roomWallDesign,addRoomWallDesign} from '../public/game/city-interior-design.mjs'
import {buildings} from '../public/game/city-map.mjs'
import {interiorFor,stationPoints,insideBlocked} from '../public/game/city-life.mjs'
import {roomFinish} from '../public/game/city-visuals.mjs'
test('all 144 local inspection subjects map to actual room geometry and bounded lens poses',()=>{
 let count=0
 for(const b of buildings){
  const room=interiorFor(b)
  for(const station of stationPoints(room)){
   const subject=inspectionSubject(room,station)
   assert(subject,b.id);assert.equal(subject.id,station.id);assert(inspectionDescription(subject.kind).length>20)
   assert(!insideBlocked(room,station.x,station.z),station.id)
   const player={x:station.x,z:station.z},copy={...player}
   for(const aspect of [.6,1,1.6,2.4]){
    const wide=inspectionPose(player,subject,.7,aspect),close=inspectionPose(player,subject,1.6,aspect)
    assert(wide&&close);assert.deepEqual(wide.eye,[player.x,1.58,player.z]);assert(wide.fov>=close.fov)
    assert(close.fov>=Math.PI/7&&wide.fov<=Math.PI*.53);assert.deepEqual(player,copy)
   }
   count++
  }
  assert.equal(inspectionSubject(room,{id:'wrong:0'}),null)
  assert.equal(inspectionSubject(room,{id:room.id+':99'}),null)
 }
 assert.equal(count,144)
})
test('projected marker rejects off-screen and behind-camera points; active labels win collisions',()=>{
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 assert.deepEqual(projectMarker([0,0,0],identity,identity,320,200),{x:160,y:100,depth:1})
 assert.equal(projectMarker([2,0,0],identity,identity,320,200),null)
 const behind=identity.slice();behind[15]=-1
 assert.equal(projectMarker([0,0,0],identity,behind,320,200),null)
 const raw=[{id:'far',x:160,y:100,width:100,height:20,active:false,depth:8},{id:'active',x:160,y:100,width:110,height:20,active:true,depth:10},{id:'edge',x:319,y:190,width:80,height:20,active:false,depth:1}]
 const placed=layoutMarkers(raw,320,200)
 assert.equal(placed[0].id,'active');assert(!placed.some(p=>p.id==='far'))
 assert(placed.every(p=>p.x>=6&&p.y>=6&&p.x+p.width<=314&&p.y+p.height<=194))
})
test('wall reliefs are deterministic, unique per building, and stay on the existing wall',()=>{
 const signatures=new Set(),styles=new Set()
 for(const b of buildings){
  const room=interiorFor(b),finish=roomFinish(b.group),design=roomWallDesign(room,b,finish)
  assert.equal(design.length,3);assert.deepEqual(design,roomWallDesign(room,b,finish))
  signatures.add(JSON.stringify(design));styles.add(finish.style)
  const geometry=[]
  addRoomWallDesign({box:(...a)=>geometry.push(a),tri:(...a)=>geometry.push(a),quad:(...a)=>geometry.push(a)},room,b,finish)
  assert(geometry.length>8&&geometry.length<=190)
  for(const a of geometry){
   if(a.length===7){const [x,y,z,w,h,d]=a;assert([x,y,z,w,h,d].every(Number.isFinite));assert(Math.abs(x)+w/2<=room.width/2);assert(z-d/2>=-room.depth/2&&z+d/2< -room.depth/2+.5);assert(y>=0&&y+h<room.height)}
   else{for(const pt of a.slice(0,-1)){assert(pt.every(Number.isFinite));assert(Math.abs(pt[0])<room.width/2);assert(pt[2]< -room.depth/2+.5)}}
  }
 }
 assert.equal(signatures.size,48);assert.equal(styles.size,5)
})

test('isolated mesh lens cannot enter its bounding sphere, at all tested aspect ratios',()=>{
 for(const aspect of [.4,.6,1,1.6,2.4])for(const zoom of [.7,1,1.6]){
  const p=isolatedInspectionPose({lo:[-2,0,-1],hi:[2,3,1]},zoom,aspect);assert(p.eye.every(Number.isFinite));assert.deepEqual(p.center,[0,1.5,0]);assert(Math.hypot(...p.eye.map((v,i)=>v-p.center[i]))>Math.hypot(2,1.5,1))
 }
 assert.equal(isolatedInspectionPose({lo:[0,0,0],hi:[NaN,1,1]}),null)
})

 test('room markers prioritize the current interaction and bound distant signs on compact views',()=>{
 const raw=[{text:'Porte active · Bibliothèque des savoirs',worldX:1,worldZ:0,depth:3,active:true},...Array.from({length:8},(_,i)=>({text:'Station de connaissance '+i,worldX:i+2,worldZ:0,depth:i+4}))],measure=t=>Array.from(t).length*8;
 for(const [w,s] of [[320,1],[640,1],[560,.7],[1200,1]]){const chosen=compactRoomMarkers(raw,{x:0,z:0},w,s,measure);assert(chosen[0].active);assert(chosen.length<=(w/s<=900?3:5));for(const m of chosen)assert(m.width<=Math.min(w*.42,(w/s<=900?166:224)*s)+1e-8);assert(chosen[0].text.endsWith('…'));}
 assert.equal(raw[0].text,'Porte active · Bibliothèque des savoirs');
 });

test('mobile Creator Studio keeps easel and workbench labels clear of the projected service screen',()=>{
 const screen=[{x:109,y:208},{x:204,y:209},{x:204,y:253},{x:109,y:255}];
 const labels=[{x:82,y:257,width:150,height:18,depth:4,active:true},{x:272,y:282,width:120,height:18,depth:5,active:false}];
 const placed=layoutMarkers(labels,390,499,screen);
 assert.equal(placed.length,2);
 assert(placed[0].y+placed[0].height<=203||placed[0].y>=260);
 assert.deepEqual(placed[1],layoutMarkers(labels,390,499)[1]);
 assert.equal(layoutMarkers(labels,390,499,[{x:0,y:0},{x:390,y:0},{x:390,y:499},{x:0,y:499}]).length,0);
});
