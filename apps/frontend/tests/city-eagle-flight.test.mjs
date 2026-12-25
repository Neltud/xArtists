import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restingFlight,toggleFlight,stepFlight,boostFlight,moveFlight,flightBodyOverlaps,flightContactCitizens,residentLandingFloor,RESIDENT_BODY_HEIGHT,FLIGHT_BODY_MARGIN,eagleFlightPose,eagleWingMesh,eagleReserve,forceRestFlight,FLIGHT_HEIGHT} from '../public/game/city-eagle-flight.mjs';
test('flight is deliberate and bounded; gliding and landing respect clearance',()=>{
 let s=restingFlight();assert.deepEqual(toggleFlight(s,false),s);s=toggleFlight(s,true);
 for(let i=0;i<180;i++)s=stepFlight(s,1/60,true,true);
 assert.equal(s.mode,'glide');assert(s.height<=FLIGHT_HEIGHT&&s.height>=1.3);
 s=boostFlight(s);assert.equal(s.mode,'climb');s=toggleFlight(s,true);
 for(let i=0;i<180;i++)s=stepFlight(s,1/60,false,false);
 assert.equal(s.height,1.3);assert.equal(s.mode,'landing');
 assert.deepEqual(boostFlight(s),s);
 for(let i=0;i<90;i++)s=stepFlight(s,1/60,false,true);
 assert.deepEqual(s,restingFlight());
});
test('swept movement cannot jump through a solid wall',()=>{
 const p=moveFlight({x:0,z:0},8,1,(x,z)=>x>1&&x<2);
 assert(p.x<=1);assert(p.z>.9);
});
test('both wing meshes attach to the player and articulate',()=>{
 const mesh=()=>({p:[],tri(a,b,c){this.p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}});
 const render=(state,seconds)=>{const m=mesh();eagleWingMesh(m,{x:10,z:8,ground:2,facing:.4,state,seconds});return m.p};
 const a=render({mode:'climb',height:2},0),b=render({mode:'climb',height:2},.2),c=render(restingFlight(),0);
 assert(a.length>300&&a.every(Number.isFinite));assert.notDeepEqual(a,b);assert.notDeepEqual(a,c);
 assert(c.filter((_,i)=>i%3===1).every(y=>y>2));
});

test('fictional endurance drains on climb, recovers on ground and requests controlled landing at zero',()=>{
 let energy=100,s={mode:'climb',height:2};for(let i=0;i<60;i++)energy=eagleReserve(energy,1/60,s);assert(Math.abs(energy-93)<1e-8);
 for(let i=0;i<1200;i++)energy=eagleReserve(energy,1/60,s);assert.equal(energy,0);assert.equal(forceRestFlight(s,energy).mode,'landing');
 assert.equal(eagleReserve(0,.1,{mode:'landing'}),0);assert(eagleReserve(0,.1,restingFlight())>0);
 assert.equal(eagleReserve(100,.1,restingFlight()),100);
});

import {eagleRigPose,signatureAvatarGeometry,skinSignatureAvatar,signatureJoints,appendSignatureAvatar} from '../public/game/city-signature-rig.mjs';
test('The actual fixed-step harness phase synchronizes both weighted arms and articulated wings',()=>{
 let s=toggleFlight(restingFlight(),true);for(let i=0;i<60;i++)s=stepFlight(s,1/120,false,true);
 const phases=[];for(let i=0;i<120;i++){s=stepFlight(s,1/120,false,true);phases.push(eagleFlightPose(s,999))}
 assert(phases.some(p=>p.beat>.35)&&phases.some(p=>p.beat<-.35));
 const down=phases.reduce((a,b)=>a.beat>b.beat?a:b),up=phases.reduce((a,b)=>a.beat<b.beat?a:b);
 assert(up.armElevation>down.armElevation+.7);
 for(const detail of [false,true]){
  const geo=signatureAvatarGeometry(undefined,undefined,'eagle',detail),a=skinSignatureAvatar(geo,eagleRigPose(up)),b=skinSignatureAvatar(geo,eagleRigPose(down));
  assert.equal(signatureJoints.length,17);
  for(const hand of [7,10]){
   const indices=[];for(let i=0;i<geo.p.length/3;i++)if(geo.j[4*i]===hand&&geo.w[4*i]>.85)indices.push(i);
   assert(indices.length>0);const height=p=>indices.reduce((sum,i)=>sum+p.p[i*3+1],0)/indices.length;
   assert(height(a)>height(b)+.20,'each actual skinned hand follows the upstroke');
  }
  for(const pose of [a,b]){assert(pose.p.every(Number.isFinite));for(let i=0;i<pose.n.length;i+=3)assert(Math.abs(Math.hypot(...pose.n.subarray(i,i+3))-1)<1e-5)}
  const m={p:[],tri(a,b,c){this.p.push(...a,...b,...c)}};appendSignatureAvatar(m,{x:0,z:0,style:'eagle',detail,flightPose:up});assert(m.p.length===geo.p.length);
 }
 const mesh=()=>({p:[],tri(a,b,c){this.p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}});
 const render=p=>{const m=mesh();eagleWingMesh(m,{x:0,z:0,ground:0,facing:0,seconds:0,state:{mode:'climb',height:3,phase:p.phase,stroke:.46}});return Math.max(...m.p.filter((v,i)=>i%3===1))};
 assert(render(up)>render(down)+.25,'actual wing geometry rises with both arms');
 const before=s.phase;s=boostFlight(s);assert.equal(s.phase,before);s=forceRestFlight(s,0);assert.equal(s.phase,before);assert.equal(s.mode,'landing');
 assert.equal(eagleFlightPose(s,100,true).beat,0);
 for(let i=0;i<600;i++)s=stepFlight(s,1/120,false,true);
 assert.deepEqual(s,restingFlight());assert.equal(eagleFlightPose(s).deploy,0);
});

import {avoidCitizenBodies,PEDESTRIAN_CLEARANCE} from '../public/game/city-pedestrian-contact.mjs';
import {createStreetCrowd} from '../public/game/city-crowd.mjs';
test('Low flight respects actual resident body height; above-body clearance permits horizontal flight',()=>{
 const resident={x:0,z:0,bodyScale:[1,1.12,1]},a={x:-1,z:0},b={x:1,z:0};
 const floor=RESIDENT_BODY_HEIGHT*1.12+FLIGHT_BODY_MARGIN;
 assert(flightBodyOverlaps(a,1.5,resident));assert(!flightBodyOverlaps(a,floor+.01,resident));
 const low=avoidCitizenBodies(a,b,flightContactCitizens(a,b,1.5,[resident]));assert(low.x<0&&Math.hypot(low.x,low.z)>=PEDESTRIAN_CLEARANCE-2e-6);
 assert.deepEqual(avoidCitizenBodies(a,b,flightContactCitizens(a,b,floor+.01,[resident])),b);
 assert.equal(residentLandingFloor(resident,[resident]),floor);assert.equal(residentLandingFloor(a,[resident]),0);
 // World-ground differences participate in both overlap and landing height.
 const ground=p=>p.x===0?.8:0;
 assert(flightBodyOverlaps(a,floor+.2,resident,ground));
 const elevated=residentLandingFloor({x:.1,z:0},[resident],ground);assert(Math.abs(elevated-floor-.8)<1e-8);
});
test('Energy-forced landing and gliding hold above actual resident top, then descend on a clear path',()=>{
 let s={mode:'glide',height:4,phase:0,stroke:.16};
 const floor=residentLandingFloor({x:0,z:0},[{x:0,z:0}]);
 for(let i=0;i<1000;i++)s=stepFlight(s,1/120,true,false,floor);
 assert.equal(s.height,floor);s=forceRestFlight(s,0);
 for(let i=0;i<1000;i++)s=stepFlight(s,1/120,false,false,floor);
 assert.equal(s.mode,'landing');assert.equal(s.height,floor);
 // If a resident appears below an already low flyer, no synthetic lift.
 const lower=stepFlight({mode:'landing',height:.5},1/120,false,false,floor);assert.equal(lower.height,.5);
 for(let i=0;i<300;i++)s=stepFlight(s,1/120,false,true,0);
 assert.deepEqual(s,restingFlight());
});
test('Street crowd only yields to an actual vertically overlapping flyer',()=>{
 const p={x:0,z:0},resident={id:'a',x:-2,z:0},at=(i)=>({...resident,x:-2+i*.025});
 for(const height of [.25,3]){
  const crowd=createStreetCrowd();let q;
  for(let i=0;i<160;i++)q=crowd.sample(i/60,[at(i)],{pedestrian:p,pedestrianOverlaps:c=>flightBodyOverlaps(p,height,c)})[0];
  if(height<1)assert(q.x<0);else assert(q.x>1);
 }
});
test('Authored costume mesh height is inside the conservative game-body bound at both LODs',()=>{
 for(const style of ['nocturne','solar','eagle','astral','future','vintage','explorer','curator','visitor','mystery','architect'])for(const detail of [false,true]){
  const geo=signatureAvatarGeometry(undefined,undefined,style,detail);
  const maxY=Math.max(...geo.p.filter((v,i)=>i%3===1));assert(maxY<=RESIDENT_BODY_HEIGHT,style+': '+maxY);
 }
});
