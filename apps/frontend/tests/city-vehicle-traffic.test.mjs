import * as locomotion from '../public/game/city-human-locomotion.mjs';
import {avatarFacing} from '../public/game/city-camera.mjs';
import {restingFlight,flying,controlledEagleReserve,forceRestFlight} from '../public/game/city-eagle-flight.mjs';
import {electricGround,electricInFlight} from '../public/game/city-electric-flight.mjs';
import * as flightTrialHelpers from '../public/game/city-flight-trial.mjs';
import {groundJump,stepControlledJump,isAirborne} from '../public/game/city-exploration.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,blocked,blockedVehicle,moveVehicle,vehicleDoorRadius} from '../public/game/city-map.mjs';
import {CAR_RADIUS,drive,findRoute,readCheckpoint,segmentClear} from '../public/game/city-motion.mjs';
import {NPC_RADIUS,carPersonContact,carTrafficContact,firstTrafficContact,trafficFeedbackReady,stopAt,impactLoss,damageCondition,impactSpeedFactor,impactParticles} from '../public/game/city-impacts.mjs';
import {trafficAt} from '../public/game/city-visuals.mjs';
import {STEP} from '../public/game/city-performance.mjs';

const p=(x,z=0)=>({x,z}),car=(x,z=0,heading=Math.PI/2,speed=10)=>({x,z,heading,speed});
const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');

test('vehicle sweeps catch relative head-on and crossing contacts, not separated motion',()=>{
 const hit=carTrafficContact(p(-8),p(0),p(8),p(0),1);
 assert(hit.time>0&&hit.time<1);
 assert.equal(hit.relativeSpeed,16);
 assert(hit.speedFactor>=.2&&hit.speedFactor<=.5);
 assert(hit.yieldSeconds>=.8&&hit.yieldSeconds<=1.5);
 assert(carTrafficContact(p(-10),p(10),p(0,-10),p(0,10),1));
 assert.equal(carTrafficContact(p(-3),p(-4),p(0),p(0),1),null);
 assert.equal(carTrafficContact(p(-8),p(-3),p(0),p(5),1),null);
 assert.equal(carTrafficContact(p(-8),p(0),p(0),p(0),0),null);
 const first=firstTrafficContact(p(-10),p(10),[p(9),p(6)],[p(9),p(6)],1);
 assert.equal(first.index,1);
 assert(stopAt(p(-10),p(10),first).x<6-CAR_RADIUS-NPC_RADIUS);
});

test('vehicle-only exclusion protects all entrances, preserving pedestrian paths and vehicle GPS',()=>{
 assert.equal(buildings.length,48);
 for(const b of buildings){
  assert(!blocked(b.door.x,b.door.z),b.id);
  assert(blockedVehicle(b.door.x,b.door.z,CAR_RADIUS),b.id);
  assert(blockedVehicle(b.door.x,b.door.z+3.1,CAR_RADIUS),b.id);
  const route=findRoute(p(5),b.door,true);
  assert(route.length>1,b.id);
  const end=route.at(-1),distance=Math.hypot(end.x-b.door.x,end.z-b.door.z);
  assert(distance>=vehicleDoorRadius(CAR_RADIUS)&&distance<4,b.id);
  assert(route.every((q,i)=>!blockedVehicle(q.x,q.z,CAR_RADIUS)&&(!i||segmentClear(route[i-1],q,CAR_RADIUS,true))),b.id);
 }
 const door=buildings.find(b=>b.id==='museum').door;
 const restored=readCheckpoint(JSON.stringify({player:door,car:{...door,speed:5},yaw:0}));
 assert.deepEqual(restored.player,door);
 assert(!blockedVehicle(restored.car.x,restored.car.z,CAR_RADIUS));
 assert.equal(restored.car.speed,0);
});

test('actual drive cannot cross a building or protected door and loses speed on contact',()=>{
 const b=buildings.find(b=>b.id==='maison');
 const start=car(b.x-b.w/2-CAR_RADIUS-.02,b.z);
 assert(!blockedVehicle(start.x,start.z,CAR_RADIUS));
 const result=drive(start,1,0,false,.05);
 assert(!blockedVehicle(result.x,result.z,CAR_RADIUS));
 assert(result.speed<start.speed);
 const door=b.door,front=car(door.x,door.z+vehicleDoorRadius(CAR_RADIUS)+.02,0);
 const stopped=drive(front,1,0,false,.05);
 assert(!blockedVehicle(stopped.x,stopped.z,CAR_RADIUS));
 assert(stopped.speed<front.speed);
 assert(Math.hypot(stopped.x-door.x,stopped.z-door.z)>=vehicleDoorRadius(CAR_RADIUS));
});

test('fast pedestrian contact still stops before the contact point',()=>{
 const a=car(-8),b=car(2),person=p(0);
 const hit=carPersonContact(a,b,person,person);
 assert(hit.time>0&&hit.time<1);
 assert(stopAt(a,b,hit).x<a.x+(b.x-a.x)*hit.time);
});

test('the authored NPC loop remains clear at both vehicle radii, including delayed phases',()=>{
 const delays=Array.from({length:12},(_,i)=>i*.9);
 for(let t=0;t<=120;t+=.1){
  for(const npc of trafficAt(t,delays)){
   assert(!blockedVehicle(npc.x,npc.z,NPC_RADIUS));
   assert(!blockedVehicle(npc.x,npc.z,CAR_RADIUS));
  }
 }
});

test('driveStreet resolves repeat contacts, with one damage event in 0.2s',()=>{
 const body=source.slice(source.indexOf('function driveStreet('),source.indexOf('function walkPastVehicles('));
 let events=[],condition=100;
 const vehicle=car(-3.9),holds=[];
 const npc=p(0);
 const helpers={STEP,NPC_RADIUS,CAR_RADIUS,carPersonContact,carTrafficContact,firstTrafficContact,trafficFeedbackReady,stopAt,impactLoss,impactSpeedFactor,
  car:vehicle,roadCondition:{car:100},
  trafficStep:()=>({before:[npc],now:[npc]}),streetTraffic:{hold:(index,duration)=>holds.push({index,duration})},
  streetCitizens:()=>[],drive:a=>({...a,x:a.x+.2,speed:24}),moveVehicle:(_a,dx,dz)=>p(_a.x+dx,_a.z+dz),
  roadFeedback:(kind,loss,at,time)=>{events.push({kind,loss,at,time});condition=damageCondition(condition,loss)}
 };
 const make=new Function(...Object.keys(helpers),'let carHitAt=-10;\n'+body+'\nreturn driveStreet;');
 const driveStreet=make(...Object.values(helpers));
 const startTime=1;
 const contact=time=>{
  Object.assign(vehicle,car(npc.x-CAR_RADIUS-NPC_RADIUS-.04));
  const startX=vehicle.x;
  driveStreet(1,0,false,time);
  assert(vehicle.x-startX<.2);
  assert(vehicle.speed<24);
  assert(Math.hypot(vehicle.x-npc.x,vehicle.z-npc.z)>=CAR_RADIUS+NPC_RADIUS-1e-8);
 };
 contact(startTime);
 assert.equal(events.length,1);
 assert.equal(holds.length,1);assert(holds[0].duration>=.8);
 contact(startTime+.2);
 assert.equal(events.length,1);
 assert.equal(holds.length,2);
 assert(!trafficFeedbackReady(startTime+.2,startTime));
 assert(trafficFeedbackReady(startTime+.4,startTime));
 contact(startTime+.4);
 assert.equal(events.length,2);
 assert(condition>=0&&condition<100);
});

test('frame routes vehicle collisions to the street only, never to an interior',()=>{
 const body=source.slice(source.indexOf('function frame(now)'),source.indexOf("window.addEventListener('keydown'"));
 let drives=0,streets=0,phases=0,mobileTicks=0;
 const helpers={...flightTrialHelpers,...locomotion,avatarFacing,isAirborne,STEP,groundJump,stepControlledJump,restingFlight,flying,electricGround,electricInFlight,controlledEagleReserve,forceRestFlight,jumpCeiling:()=>0,advanceClock:()=>({dt:STEP,carry:0,steps:1}),gameplayPaused:()=>false,mobileControls:{tick:paused=>{assert.equal(paused,false);mobileTicks++}},tickMuseumDoors:()=>{},
  keys:new Set(),brakePointers:new Set(),jumpHoldPointers:new Set(),roadCondition:{person:100},stumbleUntil:0,overview:false,joystick:{x:0,z:0},driveStreet:()=>drives++,advanceStreet:()=>streets++,trafficStep:()=>phases++,
  car:p(0),player:p(0),approachVelocity:()=>0,refreshRoute:()=>{},saveCheckpoint:()=>{},
  document:{hidden:true},syncMusic:()=>{},requestAnimationFrame:()=>{}};
 const engine=new Function(...Object.keys(helpers),
  'let jump=groundJump(),jumpBuffer=0,flight=restingFlight(),electricFlight=electricGround(),flightTrial=flightTrialIdle(),eagleEnergy=100,last=0,carry=0,cameraDt=0,ambience=null,film=null,intro=null,inside=null,recovery=null,elapsed=0,gl=null,driving=true,heading=0,walkX=0,walkZ=0,lastSave=0,yaw=0,wideView=false,entryAssist=null,playerLocomotion=null;const footScope=()=>inside?inside.b.id+\':\'+inside.room.zone:\'world\';\n'+body+'\nreturn room=>{inside=room;frame(16)}')(...Object.values(helpers));
 engine({b:{id:'museum'},room:{zone:'upper'}});assert.equal(drives,0);assert.equal(streets,0);assert.equal(phases,1);assert.equal(mobileTicks,1);
 engine(null);assert.equal(drives,1);assert.equal(streets,0);assert.equal(mobileTicks,2);
});

test('car signals and brake lights are driven by simulation, not rendering',()=>{
 const start=car(5,0,Math.PI/2,10);
 const turn=drive(start,1,.7,false,STEP);
 assert.equal(turn.signal,1);
 assert.equal(turn.braking,false);
 const brake=drive(start,0,0,true,STEP);
 assert.equal(brake.braking,true);
 assert.equal(brake.signal,0);
 assert.equal(drive(start,1,-1,false,STEP).signal,-1);
});
test('impact effect budget is bounded and proportional without modifying damage',()=>{
 const light=impactParticles(.2,9,.2),strong=impactParticles(.2,9,1);
 assert(light.length<strong.length);
 assert(Math.hypot(light[0].x,light[0].z)<Math.hypot(strong[0].x,strong[0].z));
 assert(impactParticles(.2,10000,1).length<=12);
 assert.deepEqual(impactParticles(1,9,1),[]);
});
