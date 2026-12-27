import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED,HUMAN_RUN_SPEED,HUMAN_STAIR_SPEED,HUMAN_ASSIST_SPEED,HUMAN_MOTION_EPS,HUMAN_ACCEL,HUMAN_BRAKE,HUMAN_TURN_RATE,pedestrianVelocity,acceptedPedestrianVelocity,pedestrianTurn,createHumanLocomotion,stepHumanLocomotion,humanLocomotionPose} from '../public/game/city-human-locomotion.mjs';
import {signatureAvatarGeometry,locomotionRigPose,skinSignatureAvatar,signatureSoleTarget,signatureJoints,appendSignatureAvatar} from '../public/game/city-signature-rig.mjs';
const STEP=1/120,near=(a,b,tol=1e-8)=>Math.abs(a-b)<tol;
const motion=(p,state,v,angle,speed,accepted=true)=>{
 const next=pedestrianVelocity(v.x,v.z,Math.sin(angle)*speed,Math.cos(angle)*speed,STEP);
 const facing=pedestrianTurn(p.facing,Math.atan2(next.x,next.z),STEP);
 const root={x:p.x+(accepted?next.x*STEP:0),z:p.z+(accepted?next.z*STEP:0),facing};
 return [root,stepHumanLocomotion(state,root,STEP),acceptedPedestrianVelocity(next.x,next.z,p,root,STEP)];
};
test('Human walking, brisk sprint and stairs have bounded acceleration, braking and turns independent of input platform',()=>{
 assert.equal(HUMAN_WALK_SPEED,2.85);assert.equal(HUMAN_INDOOR_SPEED,2.35);assert.equal(HUMAN_STAIR_SPEED,1.4);assert(HUMAN_RUN_SPEED>3.5&&HUMAN_RUN_SPEED<=5.2);
 assert(HUMAN_STAIR_SPEED<HUMAN_WALK_SPEED);assert(HUMAN_ASSIST_SPEED>=HUMAN_WALK_SPEED);
 let v={x:0,z:0},distance=0;
 for(let i=0;i<120;i++){const n=pedestrianVelocity(v.x,v.z,0,HUMAN_WALK_SPEED,STEP);assert(Math.hypot(n.x-v.x,n.z-v.z)<=HUMAN_ACCEL*STEP+1e-8);v=n;distance+=v.z*STEP}
 assert(near(v.z,HUMAN_WALK_SPEED));assert(distance>2.55&&distance<HUMAN_WALK_SPEED);
 let steps=0;while(v.z>0&&steps++<120){const n=pedestrianVelocity(v.x,v.z,0,0,STEP);assert(v.z-n.z<=HUMAN_BRAKE*STEP+1e-8);v=n}
 assert.equal(v.z,0);assert(steps<=Math.ceil(HUMAN_WALK_SPEED/(HUMAN_BRAKE*STEP))+1);
 assert(Math.abs(pedestrianTurn(0,Math.PI,STEP))<=HUMAN_TURN_RATE*STEP+1e-8);
 assert.deepEqual(acceptedPedestrianVelocity(0,HUMAN_RUN_SPEED,{x:0,z:0},{x:0,z:0},STEP),{x:0,z:0});
 assert(near(pedestrianVelocity(0,0,0,HUMAN_RUN_SPEED,STEP).z,HUMAN_ACCEL*STEP));
 assert(pedestrianVelocity(0,0,0,HUMAN_WALK_SPEED,STEP).z>HUMAN_MOTION_EPS,'first fixed-step from rest must actually move');
 assert.deepEqual(acceptedPedestrianVelocity(0,1,{x:0,z:0},{x:2,z:3},STEP),{x:0,z:0});

});
test('Accepted displacement maintains exact world stance anchor, even during turns; collision and stopping settle without in-place walking',()=>{
 for(const speed of [HUMAN_WALK_SPEED,HUMAN_RUN_SPEED]){
  let p={x:0,z:0,facing:0},s=createHumanLocomotion(p),v={x:0,z:0},stable=0,stepsBefore=0,blockedDistance=0,maxReach=0;
  for(let i=0;i<1800;i++){
   const angle=i<360?0:i<720?Math.PI/2:i<1080?Math.PI:-Math.PI/2,prior=s;
   const accepting=i<1300||i>1360;
   [p,s,v]=motion(p,s,v,angle,speed,accepting);
   for(let j=0;j<2;j++){const a=prior.feet[j],b=s.feet[j];if(a.planted&&b.planted){assert(near(a.x,b.x));assert(near(a.z,b.z));assert(near(a.yaw,b.yaw));stable++}}
   const pose=locomotionRigPose(humanLocomotionPose(s));
   maxReach=Math.max(maxReach,...pose.errors);
   assert(pose.root[1]>.69&&pose.root[1]<.90,'no persistent crouch or excessive bounce');
   assert(pose.rotation.every(q=>near(Math.hypot(...q),1,1e-6)));
   if(i===1300){stepsBefore=s.steps;blockedDistance=s.distance}
   if(i>=1301&&i<=1360){assert.equal(s.distance,blockedDistance);assert.equal(s.steps,stepsBefore)}
  }
  assert(stable>1200);assert(maxReach<.018,'both legs reach planted ankles without foot sliding');
  const stop=s.distance;for(let i=0;i<120;i++)s=stepHumanLocomotion(s,p,STEP);
  assert.equal(s.distance,stop);assert(!s.swing);assert(s.feet.every(f=>f.planted&&f.lift===0));assert(humanLocomotionPose(s).feet.every(f=>Math.abs(f.z)<.07));
  const reset=stepHumanLocomotion(s,{x:180,z:-50,facing:Math.PI},STEP,'academy:upper');assert.equal(reset.distance,0);assert.equal(reset.steps,0);
 }
});
test('Actual 17-joint high and low skin deforms with unit normals and keeps flat stance sole vertices fixed in world coordinates',()=>{
 assert.equal(signatureJoints.length,17);
 const color=[.82,.64,.98],skin=[.70,.47,.34];
 for(const detail of [true,false]){
  const geo=signatureAvatarGeometry(color,skin,'future',detail);let p={x:0,z:0,facing:0},s=createHumanLocomotion(p),v={x:0,z:0},last=null,checks=0,worst=0;
  const sole=[13,16].map(k=>{for(let i=0;i<geo.p.length/3;i++)if(geo.j[4*i]===k&&geo.w[4*i]>.999&&geo.p[3*i+1]<.031)return i;throw Error('missing sole vertex')});
  for(let i=0;i<240;i++){
   [p,s,v]=motion(p,s,v,0,HUMAN_WALK_SPEED);
   if(i%3!==0)continue; // sample actual mesh at 40 Hz, simulation still fixed at 120 Hz
   const live=humanLocomotionPose(s),pose=locomotionRigPose(live),deformed=skinSignatureAvatar(geo,pose);
   assert(deformed.p.every(Number.isFinite)&&deformed.n.every(Number.isFinite));
   assert(deformed.low>-.03,'boot does not bury itself into ground');
   for(let k=0;k<deformed.n.length;k+=3)assert(near(Math.hypot(...deformed.n.subarray(k,k+3)),1,1e-5));
   const flat=live.feet.map(f=>f.planted&&Math.abs(f.pitch)<1e-8);
   const vertices=sole.map(j=>[deformed.p[j*3]+p.x,deformed.p[j*3+1],deformed.p[j*3+2]+p.z]);
   if(last)for(let k=0;k<2;k++)if(flat[k]&&last.flat[k]){
    const slip=Math.hypot(vertices[k][0]-last.vertices[k][0],vertices[k][2]-last.vertices[k][2]);
    worst=Math.max(worst,slip);checks++;
   }
   last={flat,vertices};
  }
  assert(checks>=30,'40 Hz measured flat-stance contacts: '+checks);assert(worst<.00015,'actual weighted boot not just an abstract anchor remains fixed');
  assert(geo.p.length/9<(detail?2000:650));
  const mesh={p:[],tri(a,b,c){this.p.push(...a,...b,...c)}};
  assert.equal(appendSignatureAvatar(mesh,{x:p.x,z:p.z,color,skin,style:'future',detail,locomotion:humanLocomotionPose(s)}),geo.p.length/9);
  assert(mesh.p.every(Number.isFinite));
 }
});
test('Heel strike and toe-off roll share a fixed chosen contact on the actual shoe axis',()=>{
 for(const style of ['future','eagle','astral'])for(const pitch of [-.16,0,.23])for(const yaw of [0,.5,-1.2]){
  const foot={x:.13,z:-.22,pitch,yaw,lift:0,planted:true};
  const {ankle,contact,rotation}=signatureSoleTarget(foot,style),extended=style==='eagle'||style==='astral',pivot=pitch>0?(extended?.21084:.186):(extended?-.11484:-.09);
  const localY=.027-.13,rotY=localY*Math.cos(pitch)-pivot*Math.sin(pitch),rotZ=localY*Math.sin(pitch)+pivot*Math.cos(pitch);
  assert(near(ankle[1]+rotY,.027));assert(near(ankle[0]+Math.sin(yaw)*rotZ,contact[0]));assert(near(ankle[2]+Math.cos(yaw)*rotZ,contact[2]));
  assert(near(Math.hypot(...rotation),1,1e-6));
 }
});
import {cityEntrances,move,blocked} from '../public/game/city-map.mjs';
import {entranceAligned,entranceOpening,entranceStep,entranceAssistPoint,entranceReturn} from '../public/game/city-entrances.mjs';
import {gateWorld} from '../public/game/city-stadium-gates.mjs';
import {marketEntryAligned,marketEntryOpening,marketEntryStep,marketEntryPlane,marketEntryReturn} from '../public/game/city-market-entry.mjs';
test('All 51 authored exterior entrances still cross within the existing 4.5 second assist window at the new speed',()=>{
 let enteredCount=0,maxSeconds=0;
 for(const b of cityEntrances){
  const market=b.id==='market',local=b.gate?.local||b,start=gateWorld(b,{x:local.door.x,z:local.door.z+2.40});
  let p=blocked(start.x,start.z,.65)?(market?marketEntryReturn(b):entranceReturn(b)):start;
  const aim=market?{x:b.door.x,z:marketEntryPlane(b)-.28}:entranceAssistPoint(b),align=market?marketEntryAligned:entranceAligned;
  assert(align(b,p));let v={x:0,z:0},opening=0,entered=false;
  for(let i=0;i<540;i++){
   const dx=aim.x-p.x,dz=aim.z-p.z,n=Math.hypot(dx,dz)||1;
   v=pedestrianVelocity(v.x,v.z,dx/n*HUMAN_ASSIST_SPEED,dz/n*HUMAN_ASSIST_SPEED,STEP);
   opening=market?marketEntryOpening(opening,STEP,align(b,p)):entranceOpening(b,opening,STEP,align(b,p));
   const to=move(p,v.x*STEP,v.z*STEP,.65),next=market?marketEntryStep(b,p,to,opening):entranceStep(b,p,to,opening);v=acceptedPedestrianVelocity(v.x,v.z,p,next.point,STEP);p=next.point;
   if(next.enters){entered=true;enteredCount++;maxSeconds=Math.max(maxSeconds,(i+1)*STEP);break}
  }
  assert(entered,b.id+' '+(b.gate?.dir||'S'));
 }
 assert.equal(enteredCount,51);assert(maxSeconds<2.1);
});
// Regression against the original per-vertex quaternion skin formula. The
// optimized matrix path must preserve its numerical result for both old GLB
// pose and new live IK poses, including the original clothing/normal data.
import {rigPose} from '../public/game/city-signature-rig.mjs';
const qmul=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b-x*c+y*d+z*a,w*c+x*b-y*a+z*d,w*d-x*a-y*b-z*c];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]);
const rotate=(q,v)=>{const a=cross(q,v).map(x=>2*x),b=cross(q,a);return v.map((x,i)=>x+q[3]*a[i]+b[i])};
test('Precomputed joint matrices reproduce the prior quaternion weighted skin on actual geometry',()=>{
 let s=createHumanLocomotion({x:0,z:0,facing:0});
 for(let i=0;i<80;i++)s=stepHumanLocomotion(s,{x:0,z:(i+1)*HUMAN_WALK_SPEED*STEP,facing:0},STEP);
 const g=signatureAvatarGeometry(undefined,undefined,'future',false);
 for(const pose of [rigPose(.31,.65),locomotionRigPose(humanLocomotionPose(s))]){
  const rotations=[],positions=[];
  for(const [i,b] of signatureJoints.entries()){
   const q=pose.rotation[i],parent=b.parent;rotations[i]=parent<0?q:qmul(rotations[parent],q);
   positions[i]=parent<0?pose.root:add(positions[parent],rotate(rotations[parent],sub(b.bind,signatureJoints[parent].bind)));
  }
  const fast=skinSignatureAvatar(g,pose);
  for(let i=0;i<g.p.length/3;i+=7){
   const k=i*3,base=Array.from(g.p.subarray(k,k+3)),normal=Array.from(g.n.subarray(k,k+3)),point=[0,0,0],n=[0,0,0];
   for(let j=0;j<2;j++){const bone=g.j[i*4+j],w=g.w[i*4+j];if(!w)continue;
    const a=add(positions[bone],rotate(rotations[bone],sub(base,signatureJoints[bone].bind))),b=rotate(rotations[bone],normal);
    for(let d=0;d<3;d++){point[d]+=a[d]*w;n[d]+=b[d]*w}
   }
   const len=Math.hypot(...n)||1;
   for(let d=0;d<3;d++){assert(near(fast.p[k+d],point[d],2e-6));assert(near(fast.n[k+d],n[d]/len,2e-6))}
  }
 }
});
