import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {indoorServiceRoute,indoorServiceResident} from '../public/game/city-indoor-resident.mjs';
import {addActivityFurniture,activityFurnitureControl,activityFurnitureMotion} from '../public/game/city-activity-furniture.mjs';
import {roomSoundscape} from '../public/game/city-room-sound.mjs';
import {createLuxuryAmbience} from '../public/game/city-luxury.mjs';
test('patrols reuse safe collision corridors between service points, never enter station or portal clearances',()=>{
 let movingRooms=0,anchors=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const room=roomFor(b,z),route=indoorServiceRoute(room);
  if(!route)continue;anchors++;
  const noGo=[room.entry,room.exit,room.terminal,...(room.portals||[]),...stationPoints(room)].filter(Boolean);
  if(route.length===2){
   movingRooms++;
   assert(Math.hypot(route[0].x-route[1].x,route[0].z-route[1].z)>=1.7);
   for(let i=0;i<=100;i++){
    const t=i/100,x=route[0].x+(route[1].x-route[0].x)*t,z=route[0].z+(route[1].z-route[0].z)*t;
    assert(!insideBlocked(room,x,z,.8));
    assert(noGo.every(q=>Math.hypot(q.x-x,q.z-z)>2.25));
   }
  }
 }
 console.log({anchors,movingRooms});assert(anchors>=138);assert(movingRooms>=80);
});
test('service resident walks at bounded pace, pauses for player, avoids duplicate advance and reduced motion',()=>{
 const room=buildings.flatMap(b=>roomZonesFor(b).map(z=>roomFor(b,z))).find(r=>indoorServiceRoute(r)?.length===2);
 assert(room);const far={x:99,z:99};let prior=indoorServiceResident(room,far,0),walks=0;
 for(let i=1;i<=180;i++){
  const t=i/20,p=indoorServiceResident(room,far,t);
  assert.equal(indoorServiceResident(room,far,t),p);
  assert(!insideBlocked(room,p.x,p.z,.8));assert(Math.hypot(p.x-prior.x,p.z-prior.z)<=.85*.05+1e-8);
  if(p.walking)walks++;prior=p;
 }
 assert(walks>20);
 const near={x:prior.x+.8,z:prior.z},listen=indoorServiceResident(room,near,9.1);
 assert.equal(listen.walking,false);assert.equal(listen.gesture,'listen');assert.equal(listen.x,prior.x);
 const reduced=indoorServiceResident(room,far,10,true);assert.equal(reduced.x,listen.x);assert.equal(reduced.z,listen.z);assert.equal(reduced.gesture,'none');
});
test('five inspection mechanisms interpolate reversible geometry; closed object footprint remains unchanged',()=>{
 const covered=new Set();let count=0;
 for(const b of buildings)for(const z of roomZonesFor(b)){
  const room=roomFor(b,z);
  for(const o of room.objects){
   if(!activityFurnitureControl(o.kind))continue;
   const shape=t=>{const boxes=[];return addActivityFurniture({box(...a){boxes.push(a)}},o,room,b,t)?boxes:null};
   const a=shape(0);if(!a)continue;covered.add(o.kind);count++;
   const middle=shape(activityFurnitureMotion(0,1,210)),end=shape(1);
   assert.notDeepEqual(a,middle);assert.notDeepEqual(middle,end);assert.deepEqual(a,shape(activityFurnitureMotion(1,0,420)));
   assert(end.every(b=>b.slice(0,6).every(Number.isFinite)));
   for(const [x,y,z,w,h,d] of a){assert(Math.abs(x-o.x)+w/2<=o.w/2+1e-8);assert(Math.abs(z-o.z)+d/2<=o.d/2+1e-8);assert(y>=0&&y+h<=o.h+1e-8);}
  }
 }
 console.log({mechanisms:count,types:[...covered]});assert.equal(covered.size,5);assert(count>100);assert.equal(activityFurnitureMotion(0,1,0,true),1);
});
test('all 48 places have bounded positional ambience, independent of wallet or network data',()=>{
 const profiles=new Set();
 for(const b of buildings){
  const r=roomFor(b),p=r.entry,s=roomSoundscape(r,p,12),night=roomSoundscape(r,p,23);
  assert(s);profiles.add(s.frequency);assert(s.frequency>=150&&s.frequency<=1000);
  assert(s.gain>=0&&s.gain<=.25);assert(night.gain<=s.gain);
  assert(r.objects.some(o=>o.x===s.x&&o.z===s.z));
 }
 assert(profiles.size>=45);assert.equal(roomSoundscape(null,{x:0,z:0}),null);
});
test('room audio reuses the opt-in context and outdoor fountain channel, mutes on pause and restores outdoor filter',async()=>{
 const created=[],param=(value=0)=>({value,setTargetAtTime(v){this.value=v}});
 const node=type=>({type,connect(){},disconnect(){},frequency:param(),Q:param(),gain:param(),positionX:param(),positionY:param(),positionZ:param(),forwardX:param(),forwardY:param(),forwardZ:param(),upX:param(),upY:param(),upZ:param(),start(){},stop(){}});
 class Context{
  constructor(){this.sampleRate=8000;this.currentTime=1;this.state='suspended';this.listener=node('listener');this.destination=node('out');this.nodes=[];created.push(this)}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}} 
  createBufferSource(){return this.add('source')}
  createBiquadFilter(){return this.add('filter')}
  createGain(){return this.add('gain')}
  createPanner(){return this.add('panner')}
  add(type){const n=node(type);this.nodes.push(n);return n}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
 }
 const sound=createLuxuryAmbience(Context),room=roomFor(buildings.find(b=>b.id==='studio')),player={x:room.objects[0].x,z:room.objects[0].z};
 sound.update({player,inside:true,room});assert.equal(created.length,0);assert(await sound.toggle());
 const ctx=created[0],source=ctx.nodes[0],filter=ctx.nodes[1],master=ctx.nodes[2],water=ctx.nodes[3],gain=ctx.nodes[4],panner=ctx.nodes[5];
 sound.update({player,inside:true,room,yaw:Math.PI/2});assert.equal(ctx.listener.forwardX.value,-1);assert(gain.gain.value>0);assert.notEqual(water.frequency.value,1150);assert.equal(panner.positionX.value,room.objects[0].x);
 sound.update({player,inside:true,room,paused:true});assert.equal(master.gain.value,0);assert.equal(gain.gain.value,0);
 sound.update({player,inside:false,landmarks:[{...player,fountain:true}]});assert.equal(water.frequency.value,1150);assert.equal(panner.refDistance,5);assert.equal(gain.gain.value,.32);assert.equal(ctx.nodes.filter(n=>n===source).length,1);assert.equal(created.length,1);
 await sound.stop();assert.equal(ctx.state,'closed');
});
