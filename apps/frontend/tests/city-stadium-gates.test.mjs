import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,cityEntrances,blocked,blockedVehicle,nearest,move,parcels} from '../public/game/city-map.mjs';
import {stadiumGates,gateDirection,stadiumExitLabel,gateKey,gateLocal,gateWorld,gateVector,gateVectorLocal} from '../public/game/city-stadium-gates.mjs';
import {approachEntrance,nearEntrance,entranceAligned,entranceReturn,entranceAssistPoint,entranceStep,entranceOpening,addEntranceFrame,addEntranceLeaves} from '../public/game/city-entrances.mjs';
import {addStadiumGatePlaces} from '../public/game/city-stadium-place.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
const stage=buildings.find(b=>b.id==='venues'),gates=stadiumGates(stage);
test('four independent cardinal gates preserve canonical stadium and parcels',()=>{
 assert.deepEqual(gates.map(gateDirection),['S','N','E','O']);assert.equal(new Set(gates.map(gateKey)).size,4);
 assert.equal(cityEntrances.length,buildings.length+3);assert.equal(buildings.length,48);assert.equal(parcels.filter(p=>p.buildingId==='venues').length,1);
 for(const b of gates){assert.equal(b.id,'venues');assert.deepEqual(gateWorld(b,gateLocal(b,b.door)),b.door);const v=gateVector(b,.2,1.1);assert.deepEqual(gateVectorLocal(b,v.x,v.z),{x:.2,z:1.1});}
});
test('each gate has a collision protected powered aperture and same-side return',()=>{
 for(const b of gates){
  const a=entranceReturn(b),d=entranceAssistPoint(b),p=move(a,d.x-a.x,d.z-a.z);
  assert(!blocked(a.x,a.z));assert(blockedVehicle(a.x,a.z));assert.equal(nearest(a).building,b);assert.equal(approachEntrance(cityEntrances,a),b);assert.equal(nearEntrance(cityEntrances,a),b);
  assert(entranceAligned(b,a));assert(!entranceStep(b,a,p,0).enters);assert(entranceStep(b,a,p,entranceOpening(b,0,2,true)).enters);
  assert(!entranceStep(b,p,a,1).enters);
  const local=gateLocal(b,a),from=gateWorld(b,{x:local.x+1.24,z:local.z}),to=gateWorld(b,{x:local.x+1.24,z:local.z-1.1});assert(!entranceStep(b,from,to,1).enters);
  const offset=gateVector(b,.55,0);assert(!blocked(a.x+offset.x,a.z+offset.z));
 }
});
test('pedestrian and vehicle navigation reach all four gates or legal parking',()=>{
 for(const b of gates){
  for(const vehicle of [false,true]){const r=findRoute({x:0,z:0},b.door,vehicle);assert(r.length>1,gateDirection(b)+' '+vehicle);assert(r.every((p,i)=>!i||segmentClear(r[i-1],p,vehicle?2.2:.75,vehicle)));const end=r.at(-1);assert(Math.hypot(end.x-b.door.x,end.z-b.door.z)<(vehicle?7:.01));}
 }
});
test('static frames and opening leaves are oriented at the actual four coordinates',()=>{
 const boxes=[],quads=[],m={box(...a){boxes.push(a)},quad(...a){quads.push(a)}};
 addStadiumGatePlaces(m,stage);assert(boxes.length<40&&quads.length<350);
 for(const b of gates){boxes.length=quads.length=0;addEntranceFrame(m,b);assert(boxes.length>8);
  assert(boxes.every(([x,y,z])=>Math.hypot(x-b.door.x,z-b.door.z)<4));boxes.length=0;addEntranceLeaves(m,b,1);assert(boxes.length>4);assert(boxes.every(([x,y,z])=>Math.hypot(x-b.door.x,z-b.door.z)<4));}
});
import {entrySign} from '../public/game/city-entry.mjs';
test('every side has a cardinal-specific exterior sign and selected destination',()=>{
 for(const b of gates){const v=gateVector(b,0,4),p={x:b.door.x+v.x,z:b.door.z+v.z},eye=[p.x,2,p.z];const hit=entrySign(cityEntrances,{...b},p,eye,blocked);assert(hit?.name.includes('Porte'));assert.equal(hit.id,'venues');assert.equal(hit.near,true);}
});
import {walkAroundParkedCar} from '../public/game/city-impacts.mjs';
import {approachVelocity} from '../public/game/city-performance.mjs';
test('the real fixed-step assisted approach completes from 1.3m beyond every door, including West',()=>{
 for(const b of gates){
  const v=gateVector(b,0,1.3);let p={x:b.door.x+v.x,z:b.door.z+v.z},wx=0,wz=0,opening=0,entered=false;
  for(let i=0;i<540;i++){
   opening=entranceOpening(b,opening,1/120,approachEntrance(cityEntrances,p)===b);
   assert(entranceAligned(b,p));const aim=entranceAssistPoint(b),dx=aim.x-p.x,dz=aim.z-p.z,n=Math.hypot(dx,dz)||1;
   wx=approachVelocity(wx,dx/n*2.7,16,1/120);wz=approachVelocity(wz,dz/n*2.7,16,1/120);
   const to=walkAroundParkedCar(p,wx/120,wz/120,{x:5,z:0},(x,z)=>blocked(x,z,.65));
   assert.equal(nearEntrance(cityEntrances,p),b);const step=entranceStep(b,p,to,opening);p=step.point;
   if(step.enters){entered=true;break;}
  }
  assert(entered,gateDirection(b)+' did not enter');
 }
});

test('GPS retains canonical stadium exit labels FR/EN, unknown or copied access never invents a direction',()=>{
 const labels={S:['Sud','South'],N:['Nord','North'],E:['Est','East'],O:['Ouest','West']};
 for(const g of gates){const [fr,en]=labels[gateDirection(g)];assert.equal(stadiumExitLabel(stage,g,'fr'),'Sortie · '+fr);assert.equal(stadiumExitLabel(stage,g,'en'),'Exit · '+en);assert.equal(stadiumExitLabel(stage,{...g},'fr'),'Sortie');assert.equal(stadiumExitLabel(stage,{...g},'en'),'Exit');}
 for(const access of [null,undefined,buildings.find(b=>b.id==='academy'),{id:'venues',gate:{dir:'X'}}]){assert.equal(stadiumExitLabel(stage,access,'fr'),'Sortie');assert.equal(stadiumExitLabel(stage,access,'en'),'Exit');}
});
