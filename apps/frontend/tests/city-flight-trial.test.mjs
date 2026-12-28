import test from 'node:test';
import assert from 'node:assert/strict';
import {roads,blockedVehicle} from '../public/game/city-map.mjs';
import {electricGround,electricFlightCorridor,electricFlightToggle,stepElectricFlight} from '../public/game/city-electric-flight.mjs';
import {FLIGHT_TRIAL_START,FLIGHT_TRIAL_GATES,flightTrialIdle,flightTrialActive,flightTrialCanStart,flightTrialCanRemainReady,startFlightTrial,advanceFlightTrial,flightTrialHint,appendFlightTrialMarker} from '../public/game/city-flight-trial.mjs';
const clear=electricFlightCorridor(roads,blockedVehicle),free=()=>true;
const initial={...FLIGHT_TRIAL_START,heading:Math.PI/2+Math.atan(3/28),speed:0};
const ground=electricGround(),cruise={phase:'cruise',height:5},landing={phase:'landing',height:.1};
test('trial is optional, starts only on actual boulevard with all gates clear',()=>{
 assert(FLIGHT_TRIAL_GATES.every(clear));assert(flightTrialCanStart(initial,ground,clear));
 assert(!flightTrialCanStart({...initial,speed:1},ground,clear));assert(!flightTrialCanStart({...initial,x:20},ground,clear));assert(!flightTrialCanStart(initial,cruise,clear));assert(!flightTrialCanStart(initial,ground,()=>false));
 assert.equal(startFlightTrial(initial,ground,clear).phase,'ready');assert(!flightTrialActive(flightTrialIdle()));
});
test('three actual accepted airborne crossings then actual landing complete',()=>{
 let car={...initial},f=ground,s=startFlightTrial(car,f,clear);
 const start=electricFlightToggle(f,car,clear,free);s=advanceFlightTrial(s,car,car,f,start,1/60);f=start;
 const tick=opts=>{const prev=car,old=f,q=stepElectricFlight(f,car,1/60,{clear,landingClear:free,...opts});car=q.car;f=q.state;s=advanceFlightTrial(s,prev,car,old,f,1/60);assert(clear(car));};
 for(let i=0;i<180;i++)tick({});assert.equal(f.phase,'cruise');
 for(let i=0;i<300&&car.x<16.35;i++)tick({throttle:1});
 for(let i=0;i<60;i++)tick({brake:true});assert.equal(s.count,3);assert.equal(car.speed,0);assert(Math.hypot(car.x-18,car.z-18*3/28)<=1.8);
 f=electricFlightToggle(f,car,clear,free);assert.equal(f.phase,'landing');for(let i=0;i<220&&f.phase!=='ground';i++)tick({});assert.equal(f.phase,'ground');assert.equal(s.phase,'complete');assert.match(flightTrialHint(s),/réussi/);
});
test('crossing from wrong side, walking, flying too low, or teleport never counts',()=>{
 const s={phase:'flying',count:0,time:0},g=FLIGHT_TRIAL_GATES[0],a={x:g.x-.2,z:g.z},b={x:g.x+.2,z:g.z};
 for(const [p,q,old,n] of [[b,a,cruise,cruise],[a,b,ground,ground],[a,b,{phase:'climb',height:2},{phase:'climb',height:2.1}],[{x:0,z:g.z},b,cruise,cruise],[{...a,z:g.z+2},{...b,z:g.z+2},cruise,cruise]])assert.equal(advanceFlightTrial(s,p,q,old,n,1/60).count,0);
 const got=advanceFlightTrial(s,a,b,cruise,cruise,1/60);assert.equal(got.count,1);assert.equal(advanceFlightTrial(got,a,b,cruise,cruise,1/60).count,1);
});
test('incomplete touchdown or touchdown away from final gate cannot win; abort climb retains state',()=>{
 const p=FLIGHT_TRIAL_GATES.at(-1),s={phase:'flying',count:2,time:4};assert.equal(advanceFlightTrial(s,p,p,landing,ground,1/60).phase,'cancelled');
 assert.equal(advanceFlightTrial({...s,count:3},initial,initial,landing,ground,1/60).phase,'cancelled');
 assert.equal(advanceFlightTrial({...s,count:3},p,p,landing,{phase:'climb',height:.2},1/60).phase,'flying');
});
test('bounded visible next gate and landing circle; disabled exercise has no mesh',()=>{
 let q=0;const m={quad(...args){assert(args.slice(0,4).flat().every(Number.isFinite));q++}};const material=c=>c;
 assert.equal(appendFlightTrialMarker(m,flightTrialIdle(),material),0);assert.equal(q,0);
 assert.equal(appendFlightTrialMarker(m,{phase:'flying',count:0},material),96);assert.equal(q,48);assert.equal(appendFlightTrialMarker(m,{phase:'flying',count:3},material),96);
});

test('transient traffic nudge preserves armed challenge but never relaxes launch and corridor safety',()=>{
 const s=startFlightTrial(initial,ground,clear);
 const transient={...initial,speed:1.2};
 assert(flightTrialCanRemainReady(transient,ground,clear));
 assert(!flightTrialCanStart(transient,ground,clear));
 const withheld=electricFlightToggle(ground,transient,clear,free);
 assert.equal(withheld.phase,'ground');
 assert.equal(advanceFlightTrial(s,transient,transient,ground,withheld,1/60).phase,'ready');
 const occupied=electricFlightToggle(ground,initial,clear,()=>false);
 assert.equal(occupied.phase,'ground');
 assert.equal(advanceFlightTrial(s,initial,initial,ground,occupied,1/60).phase,'ready');
 assert(!flightTrialCanRemainReady({...initial,x:8},ground,clear));
 assert(!flightTrialCanRemainReady(initial,ground,()=>false));
 assert(!flightTrialCanRemainReady(initial,cruise,clear));
});

test('actual analogue precision correction reaches finish after slow frame samples and coasting',()=>{
 for(const x of [14,16,17.4,18.3,20,21,23]){
  let car={x,z:(x-5)*3/28,heading:Math.PI/2+Math.atan(3/28),speed:0},f=cruise,s={phase:'flying',count:x<18?2:3,time:0},dt=1/120;
  const frame=throttle=>{for(let i=0;i<12;i++){
   const prev=car,old=f,q=stepElectricFlight(f,car,dt,{throttle,steer:0,clear,landingClear:free});car=q.car;f=q.state;s=advanceFlightTrial(s,prev,car,old,f,dt);assert(clear(car));
  }};
  const until=(throttle,predicate)=>{for(let i=0;i<400&&!predicate(car);i++)frame(throttle);assert(predicate(car));for(let i=0;i<50&&Math.abs(car.speed)>.001;i++)frame(0);assert(Math.abs(car.speed)<.001);};
  for(let i=0;i<5&&(s.count!==3||Math.hypot(car.x-18,car.z-18*3/28)>1.8);i++){
   if(s.count<3){if(car.x>=18)until(-.18,v=>v.x<=17.55);else until(.18,v=>v.x>=18.05)}
   else if(car.x>18.3)until(-.18,v=>v.x<=18.3);else if(car.x<17.7)until(.18,v=>v.x>=17.7);else break;
  }
  assert.equal(s.count,3);assert(Math.hypot(car.x-18,car.z-18*3/28)<=1.8);assert(clear(car));
 }
});
