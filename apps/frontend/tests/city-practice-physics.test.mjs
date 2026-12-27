import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {avoidCitizenBodies} from '../public/game/city-pedestrian-contact.mjs';
import {STEP} from '../public/game/city-performance.mjs';
import {blocked,blockedVehicle,parcelAt,roads} from '../public/game/city-map.mjs';
import {outdoorArtWalk} from '../public/game/city-outdoor-art.mjs';
import {physicsPractice as P,resetPracticeBall,stepPracticeBall,pushPracticeBall,practiceHint,appendPracticePhysics,practiceTargets,newPracticeChallenge,advancePracticeChallenge,practiceChallengeHint} from '../public/game/city-practice-physics.mjs';
const R=P.ballRadius,FLOOR=P.ground+R,LIMIT=P.radius-R,PERSON=.65;
const open=()=>false;
const repeat=(b,n,options={blocked:open})=>{for(let i=0;i<n;i++)b=stepPracticeBall(b,STEP,options);return b};
const rest=()=>repeat(resetPracticeBall(open),500);
const speed=b=>Math.hypot(b.vx,b.vz);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const close=(a,b,e=1e-8)=>Math.abs(a-b)<e;
test('SI fixed-step gravity, real ground restitution, no penetration and deterministic settling',()=>{
 let b=resetPracticeBall(open),start=b.y;
 const first=stepPracticeBall(b,STEP,{blocked:open});
 assert(close(first.vy,-9.81*STEP));assert(close(first.y,start-9.81*STEP*STEP));
 assert.deepEqual(stepPracticeBall(b,.1,{blocked:open}),b,'wrong step must not advance');
 let highestAfterBounce=FLOOR;
 for(let i=0;i<500;i++){
  b=stepPracticeBall(b,STEP,{blocked:open});
  assert(b.y>=FLOOR-1e-8);assert(Number.isFinite(b.y));
  if(b.bounces)highestAfterBounce=Math.max(highestAfterBounce,b.y);
 }
 assert(b.bounces>=1);assert(highestAfterBounce<start&&highestAfterBounce>FLOOR);
 assert.equal(b.y,FLOOR);assert.equal(b.vy,0);assert.equal(speed(b),0);
 assert.deepEqual(b,repeat(resetPracticeBall(open),500));assert.match(practiceHint(b),/au repos/);
});
test('swept walking capsule transfers a mass-dependent impulse, stops at surface; inertia travels then friction stops it',()=>{
 let b=rest(),from={x:b.x-(R+PERSON+.035),z:b.z},to={x:from.x+.075,z:from.z};
 const hit=pushPracticeBall(b,from,to,STEP);
 assert(hit.contact);assert.equal(hit.ball.contacts,1);assert(hit.ball.lastImpulse>0);
 assert(distance(hit.point,b)>=R+PERSON-1e-6);assert(hit.point.x<to.x);
 assert(close(hit.ball.vx,Math.min(8,hit.ball.lastImpulse/P.mass),1e-6));
 const moving=repeat(hit.ball,45);
 assert(moving.x>b.x+.5);assert(speed(moving)<speed(hit.ball));assert(moving.travel>.5);
 assert.notDeepEqual(moving.q,[0,0,0,1]);assert(close(Math.hypot(...moving.q),1));
 b=repeat(moving,2500);assert.equal(speed(b),0);assert(b.travel>.5);
 assert(distance(b,P)<=LIMIT+1e-8);assert(b.rimHits>=1);
});
test('actual safety rim and arbitrary world obstacle are not bypassed; moving sphere bounces off stationary player',()=>{
 const b={...rest(),vx:7};
 let ring=b;
 for(let i=0;i<500;i++){ring=stepPracticeBall(ring,STEP,{blocked:open});assert(distance(ring,P)<=LIMIT+1e-7);}
 assert(ring.rimHits>0);
 const wall=(x)=>x>P.x+.75;
 let w=b;
 for(let i=0;i<500;i++){w=stepPracticeBall(w,STEP,{blocked:wall});assert(!wall(w.x));}
 const person={x:P.x+1.55,z:P.z,footY:P.ground};
 let p=b;let bounced=false;
 for(let i=0;i<180;i++){
  p=stepPracticeBall(p,STEP,{blocked:open,player:person});
  assert(distance(p,person)>=R+PERSON-1e-6);
  if(p.vx<0)bounced=true;
 }
 assert(bounced);
});
test('reset never materialises into an occupied or blocked spawn; jumping above ball avoids contact',()=>{
 const player={x:P.x,z:P.z,footY:P.ground};
 const other=resetPracticeBall(open,player);assert(distance(other,player)>PERSON+R+.2);assert(other.y>FLOOR);
 assert.equal(resetPracticeBall(()=>true,player),null);
 const b=rest(),from={x:b.x-(R+PERSON+.035),z:b.z},to={x:from.x+.075,z:from.z};
 assert.deepEqual(pushPracticeBall(b,from,to,STEP,b.y+R+.1),{ball:b,point:to,contact:false});
 const invalid={...b,x:P.x+30};const fixed=stepPracticeBall(invalid,STEP,{blocked:open,player});
 assert(fixed&&distance(fixed,player)>PERSON+R&&distance(fixed,P)<=LIMIT);
});
test('practice disk is entirely pedestrian-only, clear of authored roads, parcels and sculpture colliders',()=>{
 const [x0,z0,x1,z1]=outdoorArtWalk.rect;
 assert(P.x-P.radius>x0&&P.x+P.radius<x1&&P.z-P.radius>z0&&P.z+P.radius<z1);
 const segmentDistance=(x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
 };
 for(let i=0;i<48;i++)for(const r of [0,LIMIT*.5,LIMIT]){
  const x=P.x+r*Math.cos(i*Math.PI/24),z=P.z+r*Math.sin(i*Math.PI/24);
  assert(!blocked(x,z,R));assert(blockedVehicle(x,z,2.2));assert.equal(parcelAt(x,z),null);
  for(const road of roads)for(let j=1;j<road.path.length;j++)assert(segmentDistance(x,z,road.path[j-1],road.path[j])>road.width/2+R);
 }
});
test('visual sphere and physical pad use actual position/orientation, small near-only budget',()=>{
 let b=rest();const after=repeat(pushPracticeBall(b,{x:b.x-1.10,z:b.z},{x:b.x-1.02,z:b.z},STEP).ball,20);
 function geometry(state,detail){
  let count=0,min=Infinity,max=-Infinity;const p=[];
  const vertex=a=>{assert(a.every(Number.isFinite));p.push(a);min=Math.min(min,a[1]);max=Math.max(max,a[1])};
  appendPracticePhysics({tri(a,b,c){[a,b,c].forEach(vertex);count++},quad(a,b,c,d){[a,b,c,d].forEach(vertex);count+=2}},state,c=>c,detail);
  return{count,min,max,p};
 }
 const before=geometry(b,true),later=geometry(after,true),mobile=geometry(b,false);
 assert(before.count<=400&&mobile.count<=180);assert.equal(before.max,b.y+R);
 assert.notDeepEqual(before.p,later.p);assert(before.min>=P.ground-1e-8);
});
test('actual street movement integrates the resolved capsule push, no unrelated service unlock',()=>{
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function advanceStreet('),source.indexOf('function advanceHallExit('));
 let b=rest(),player={x:b.x-1.105,z:b.z};
 const run=new Function('player','practiceBall','pushPracticeBall','practiceNear','physicsPractice','STEP','jump','gl','program','isAirborne','walkAroundParkedCar','walkPastVehicles','blocked','shoppingEntry','marketEntry','nearEntrance','cityEntrances','car','avoidCitizenBodies','streetCitizens','elapsed','parkedCarBlocked',body+';advanceStreet(.075,0,0);return practiceBall;');
 const next=run(player,b,pushPracticeBall,()=>true,P,STEP,{height:0},true,true,()=>false,(p,dx,dz)=>({x:p.x+dx,z:p.z+dz}),(_from,to)=>to,open,()=>null,null,()=>null,[],{},avoidCitizenBodies,()=>[{x:player.x+5,z:player.z}],0,open);
 assert(next.contacts===1&&next.vx>0);assert(distance(player,b)>=R+PERSON-1e-6);assert(player.x<b.x-1.03);
 // A resident occupying the intended walking direction prevents the ball push.
 const blockedPlayer={x:b.x-1.105,z:b.z};
 const noContact=run(blockedPlayer,b,pushPracticeBall,()=>true,P,STEP,{height:0},true,true,()=>false,(p,dx,dz)=>({x:p.x+dx,z:p.z+dz}),(_from,to)=>to,open,()=>null,null,()=>null,[],{},avoidCitizenBodies,()=>[{x:blockedPlayer.x+.72,z:blockedPlayer.z}],0,open);
 assert.equal(noContact.contacts,b.contacts);assert(blockedPlayer.x<=b.x-1.105+1e-6);
 assert.match(source,/stepPracticeBall\(practiceBall,STEP,/);assert.match(source,/appendPracticePhysics\(m,practiceBall/);
 assert.match(source,/physicsPracticeRoute/);assert(!/visit\(progress|enterInterior\(physicsPractice/.test(source.slice(source.indexOf('const physicsRouteButton'),source.indexOf("$('outdoorArtClose').onclick"))));
});

test('three distinct targets are clear, in bounds and score only from physical motion after contact',()=>{
 let b=rest(),c=newPracticeChallenge();
 for(const target of practiceTargets){
  assert(distance(target,P)+target.radius<=LIMIT);
  assert(!blocked(target.x,target.z,R));
 }
 assert.deepEqual(advancePracticeChallenge(c,b),c);
 assert.deepEqual(advancePracticeChallenge(c,{...b,...practiceTargets[0],vx:1}),c,'no contact');
 assert.deepEqual(advancePracticeChallenge(c,{...b,...practiceTargets[0],contacts:1,travel:2,vx:1,y:FLOOR+.2}),c,'airborne body');
 // For each target, use the actual capsule collision to transfer momentum
 // and integrate the exact fixed-step body. No scoring by setting the ball.
 for(const goal of practiceTargets){
  b=repeat(b,2500);
  const dx=goal.x-b.x,dz=goal.z-b.z,length=Math.hypot(dx,dz),nx=dx/length,nz=dz/length;
  const from={x:b.x-nx*(R+PERSON+.035),z:b.z-nz*(R+PERSON+.035)};
  const to={x:from.x+nx*.075,z:from.z+nz*.075};
  const hit=pushPracticeBall(b,from,to,STEP);assert(hit.contact);
  b=hit.ball;const before=c.done;
  for(let i=0;i<500&&c.done===before;i++){b=stepPracticeBall(b,STEP,{blocked});c=advancePracticeChallenge(c,b);}
  assert.equal(c.done,before+1);
  assert.equal(advancePracticeChallenge(c,b).done,c.done,'cannot collect twice from same contact');
 }
 assert.match(practiceChallengeHint(c),/3\/3/);
 assert.equal(advancePracticeChallenge(c,resetPracticeBall(open)).done,0);
});
test('challenge stays local, inactive movement cannot award, ring rendering adds bounded geometry',()=>{
 let b=rest(),c=newPracticeChallenge();
 const a={...b,...practiceTargets[0],contacts:1,travel:2,vx:1};
 assert.deepEqual(advancePracticeChallenge(c,a,false),c);
 assert.equal(advancePracticeChallenge(c,a,true).done,1);
 let triangles=0;
 appendPracticePhysics({tri(){triangles++},quad(){triangles+=2}},b,x=>x,false,c);
 assert(triangles<=240);
 const source=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert.match(source,/advancePracticeChallenge\(practiceChallenge,practiceBall,active\)/);
 assert.match(source,/practiceChallenge=newPracticeChallenge\(\);showDiscovery/);
});
