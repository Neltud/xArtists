import test from 'node:test';
import assert from 'node:assert/strict';
import {roads,blockedVehicle,cityEntrances} from '../public/game/city-map.mjs';
import {CAR_RADIUS} from '../public/game/city-motion.mjs';
import {electricGround,electricInFlight,electricFlightCorridor,electricFlightLandingClear,electricFlightSweep,electricFlightToggle,stepElectricFlight,elevateElectricMesh,ELECTRIC_HOVER_HEIGHT} from '../public/game/city-electric-flight.mjs';
const world=electricFlightCorridor(roads,blockedVehicle);
const car0={x:5,z:0,heading:Math.PI/2,speed:0};
const free=()=>true;
function steps(state,car,seconds,{clear=world,landingClear=free,throttle=0,steer=0,brake=false}={}){
 const ticks=Math.round(seconds*60);
 for(let i=0;i<ticks;i++){
  const q=stepElectricFlight(state,car,1/60,{clear,landingClear,throttle,steer,brake});
  assert(q.state.height>=0&&q.state.height<=ELECTRIC_HOVER_HEIGHT);
  state=q.state;car=q.car;
 }
 return {state,car};
}
test('real avenue launch point, only broad road clearance, no building door or pedestrian shortcut',()=>{
 assert(world(car0));assert(!world({x:0,z:6}));
 for(const b of cityEntrances)assert(!world(b.door),b.id);
 assert(!world({x:-260,z:-95}));assert(!world({x:0,z:32}));assert(!world({x:5,z:Infinity}));
 assert(!electricFlightCorridor(roads,blockedVehicle,()=>NaN)(car0));
 assert(!electricFlightCorridor(roads,blockedVehicle,()=>1)(car0));
});
test('launch refuses movement, obstructed terrain or resident/traffic occupancy',()=>{
 const ground=electricGround();
 assert(!electricInFlight(electricFlightToggle(ground,{...car0,speed:2},world,free)));
 assert(!electricInFlight(electricFlightToggle(ground,{...car0,z:6},world,free)));
 assert(!electricInFlight(electricFlightToggle(ground,car0,world,()=>false)));
 assert(!electricFlightLandingClear(car0,[{x:car0.x+5,z:car0.z}],[]));
 assert(!electricFlightLandingClear(car0,[],[{x:car0.x,z:car0.z+3}]));
 assert(electricFlightLandingClear(car0,[{x:car0.x+6,z:0}],[{x:car0.x,z:3.4}]));
});
test('lift has no horizontal motion, actual real-corridor cruise and brake, then legal touchdown',()=>{
 let s=electricFlightToggle(electricGround(),car0,world,free);
 let q=steps(s,car0,2,{throttle:1});assert.equal(q.state.phase,'climb');assert.equal(q.car.x,car0.x);assert.equal(q.car.z,car0.z);
 q=steps(q.state,q.car,.5);assert.equal(q.state.phase,'cruise');assert.equal(q.state.height,ELECTRIC_HOVER_HEIGHT);
 q=steps(q.state,q.car,1,{throttle:1});assert(q.car.x>car0.x+3);assert(world(q.car));assert.equal(q.state.height,ELECTRIC_HOVER_HEIGHT);
 assert.equal(electricFlightToggle(q.state,q.car,world,free).phase,'cruise');
 q=steps(q.state,q.car,1,{brake:true});assert.equal(q.car.speed,0);
 s=electricFlightToggle(q.state,q.car,world,free);assert.equal(s.phase,'landing');
 q=steps(s,q.car,3.5,{throttle:1,steer:1});assert.equal(q.state.phase,'ground');assert.equal(q.state.height,0);assert.equal(q.car.speed,0);assert(world(q.car));
});
test('landing rechecks occupancy during descent and returns to hover without moving or touching down',()=>{
 const s={phase:'landing',height:1.9,notice:''};
 const q=steps(s,car0,2.1,{landingClear:()=>false,throttle:0});
 assert.equal(q.state.phase,'cruise');assert.equal(q.state.height,ELECTRIC_HOVER_HEIGHT);
 assert.equal(q.car.x,car0.x);assert.equal(q.car.z,car0.z);assert.equal(q.car.speed,0);
 assert.match(q.state.notice,/occupé/);
});
test('no passage through a narrow forbidden interval or out of road bounds; turn in place',()=>{
 const solid=p=>p.x<.61||p.x>.84;
 assert(!electricFlightSweep({x:0,z:0},{x:1.5,z:0},solid));
 let state={phase:'cruise',height:ELECTRIC_HOVER_HEIGHT,notice:''},car={...car0,x:0};
 const q=steps(state,car,2,{clear:p=>p.x<=1,throttle:1});
 assert(q.car.x<=1);assert.equal(q.car.speed,0);
 const t=steps(q.state,q.car,1,{clear:p=>p.x<=1,steer:1});assert(t.car.heading>q.car.heading);assert.equal(t.car.x,q.car.x);
});
test('height mesh translation isolated to local car, x/z and normals unchanged',()=>{
 const mesh={p:[0,1,2,3,4,5,6,7,8],normalOverrides:[{start:3,normals:[0,1,0]}]};
 elevateElectricMesh(mesh,3,5);assert.deepEqual(mesh.p,[0,1,2,3,9,5,6,12,8]);assert.deepEqual(mesh.normalOverrides[0].normals,[0,1,0]);
});
