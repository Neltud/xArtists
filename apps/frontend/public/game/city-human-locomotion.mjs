// Fixed-step player locomotion in metres. Only the accepted, collision-checked
// displacement advances a step. Grounded ankles have explicit world anchors;
// an obstructed capsule cannot walk in place or slide a planted foot.
// No root motion is applied to gameplay and no skeleton/contact is a collider.
export const HUMAN_WALK_SPEED=2.85,HUMAN_INDOOR_SPEED=2.35,HUMAN_RUN_SPEED=5.1,HUMAN_STAIR_SPEED=1.4,HUMAN_ASSIST_SPEED=2.85,HUMAN_MOTION_EPS=.001;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
const valid=p=>p&&[p.x,p.z,p.facing].every(Number.isFinite);
// Responsive but bounded acceleration: stop/reverse rapidly at platforming precision,
 // retain analogue magnitude and accepted world-space contacts.
export const HUMAN_ACCEL=17,HUMAN_BRAKE=24,HUMAN_AIR_ACCEL=12,HUMAN_AIR_BRAKE=16,HUMAN_TURN_RATE=9;
export function pedestrianVelocity(vx,vz,tx,tz,dt,airborne=false){
 vx=finite(vx);vz=finite(vz);tx=finite(tx);tz=finite(tz);dt=clamp(finite(dt),0,.05);
 const prior=Math.hypot(vx,vz),target=Math.hypot(tx,tz),delta=Math.hypot(tx-vx,tz-vz);
 const braking=target<prior||vx*tx+vz*tz<0,limit=(airborne?(braking?HUMAN_AIR_BRAKE:HUMAN_AIR_ACCEL):(braking?HUMAN_BRAKE:HUMAN_ACCEL))*dt;
 if(delta<=limit||delta<1e-8)return {x:tx,z:tz};
 return {x:vx+(tx-vx)*limit/delta,z:vz+(tz-vz)*limit/delta};
}
// Collision feedback removes phantom momentum; restarting after a stopped
// capsule accelerates from its accepted velocity, not the held input.
export function acceptedPedestrianVelocity(vx,vz,from,to,dt){
 const prior={x:finite(vx),z:finite(vz)};
 if(!from||!to||![from.x,from.z,to.x,to.z,dt].every(Number.isFinite)||dt<=0)return prior;
 const x=(to.x-from.x)/dt,z=(to.z-from.z)/dt,requested=Math.hypot(prior.x,prior.z),actual=Math.hypot(x,z);
 if(actual>requested+.05)return {x:0,z:0}; // forced displacement/recoil is not input momentum
 return Math.hypot(x-prior.x,z-prior.z)>.02?{x,z}:prior;
}
export function pedestrianTurn(angle,target,dt){
 return finite(angle)+clamp(angleDelta(finite(angle),finite(target)), -HUMAN_TURN_RATE*clamp(finite(dt),0,.05),HUMAN_TURN_RATE*clamp(finite(dt),0,.05));
}
const localToWorld=(p,x,z)=>({x:p.x+x*Math.cos(p.facing)+z*Math.sin(p.facing),z:p.z+z*Math.cos(p.facing)-x*Math.sin(p.facing)});
const worldToLocal=(p,x,z)=>({x:(x-p.x)*Math.cos(p.facing)-(z-p.z)*Math.sin(p.facing),z:(x-p.x)*Math.sin(p.facing)+(z-p.z)*Math.cos(p.facing)});
const neutral=(p,i)=>({...localToWorld(p,i===0?-.13:.13,0),yaw:p.facing,lift:0,pitch:0,planted:true});
export function createHumanLocomotion(p,scope='world'){
 const root=valid(p)?{x:p.x,z:p.z,facing:p.facing}:{x:0,z:0,facing:0};
 return {root,scope,feet:[neutral(root,0),neutral(root,1)],swing:null,next:0,speed:0,distance:0,steps:0};
}
function beginSwing(state,i,root,stepLength,settle=false){
 const start={...state.feet[i]},target=neutral(root,i);
 return {index:i,start,target,settle,q:0,length:stepLength,stepDistance:0};
}
const strideLength=speed=>clamp(.24+.23*speed,.25,.83);
// A new step cannot demand more travel than its actual support leg can reach.
// Especially after a bump/restart, the first step is shorter than a steady stride.
function supportTravel(state,index,root,dx,dz,maxReach){
 const support=state.feet[1-index],hip=neutral(root,1-index),d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
 const x=support.x-hip.x,z=support.z-hip.z,along=x*ux+z*uz,lateral=x*uz-z*ux;
 return along+Math.sqrt(Math.max(0,maxReach*maxReach-lateral*lateral));
}
function startMovingSwing(state,root,index,speed,dx,dz){
 const r=clamp(.41+.035*(speed-1.7),.38,.49),limit=supportTravel(state,index,root,dx,dz,r),alternative=supportTravel(state,1-index,root,dx,dz,r);
 if(limit<.18&&alternative>limit+.10)index=1-index;
 const length=clamp(Math.min(strideLength(speed),supportTravel(state,index,root,dx,dz,r)),.12,.83);
 return beginSwing(state,index,root,length);
}

function swingTarget(root,index,speed,step,dx,dz){
 const lateral=localToWorld(root,index===0?-.13:.13,0);
 const d=Math.hypot(dx,dz)||1,forward=dx===0&&dz===0?[Math.sin(root.facing),Math.cos(root.facing)]:[dx/d,dz/d];
 const lead=step.length*(1-step.q+.50);
 // Lateral position follows current body yaw; longitudinal target follows actual motion.
 return {...lateral,x:lateral.x+forward[0]*lead,z:lateral.z+forward[1]*lead,yaw:root.facing,lift:0,pitch:0,planted:true};
}
function stancePitch(q,speed){
 const k=clamp(speed/.75,0,1);
 return (q<.20?-.16*(1-smooth(q/.20)):q>.72?.23*smooth((q-.72)/.28):0)*k;
}
function sampleSwing(s){
 const q=clamp(s.q,0,1),k=smooth(q),a=s.start,b=s.target;
 const swingLift=(s.settle?.055:.085+.055*clamp(s.length/.8,0,1))*Math.sin(Math.PI*q)**1.4;
 const lift=Math.max(0,mix(a.lift,0,k)+swingLift);
 const landingPitch=s.settle?0:-.16;
 return {x:mix(a.x,b.x,k),z:mix(a.z,b.z,k),yaw:a.yaw+angleDelta(a.yaw,b.yaw)*k,lift,
  pitch:mix(a.pitch,landingPitch,k)+(!s.settle?.11*Math.sin(2*Math.PI*q):0),planted:q>=1};
}
export function stepHumanLocomotion(previous,p,dt,scope='world'){
 if(!valid(p))return previous??createHumanLocomotion(null,scope);
 dt=clamp(finite(dt),0,.05);const prior=previous;
 if(!prior||prior.scope!==scope)return createHumanLocomotion(p,scope);
 const dx=p.x-prior.root.x,dz=p.z-prior.root.z,travel=Math.hypot(dx,dz);
 // Room/teleport/reset discontinuities never drag old feet across a map.
 if(travel>.55||dt===0&&travel>.001)return createHumanLocomotion(p,scope);
 const root={x:p.x,z:p.z,facing:p.facing},moving=travel>Math.max(.000035,dt*.025);
 const speed=dt?travel/dt:0;
 const s={...prior,root,feet:prior.feet.map(f=>({...f})),swing:prior.swing?{...prior.swing,start:{...prior.swing.start},target:{...prior.swing.target}}:null,
  speed:mix(prior.speed,speed,1-Math.exp(-9*dt)),distance:prior.distance+travel};
 if(moving){
  if(!s.swing||s.swing.settle){const i=s.swing?.index??s.next;s.swing=startMovingSwing(s,root,i,Math.max(speed,s.speed),dx,dz);}
  const sw=s.swing;sw.stepDistance+=travel;
  // Steering changes the support leg's usable reach mid-stride. Land the
  // free foot earlier if a turn consumes that reach; the planted ankle
  // remains fixed and never slides to disguise an overlong step.
  const reach=clamp(.41+.035*(Math.max(speed,s.speed)-1.7),.38,.49);
  const remaining=Math.max(0,supportTravel(s,sw.index,root,dx,dz,reach));
  sw.length=Math.min(sw.length,Math.max(.12,sw.stepDistance+remaining));
  sw.q=clamp(sw.stepDistance/sw.length,0,1);
  sw.target=swingTarget(root,sw.index,speed,sw,dx,dz);
  s.feet[sw.index]=sampleSwing(sw);
  const stance=s.feet[1-sw.index];stance.planted=true;stance.lift=0;stance.pitch=stancePitch(sw.q,s.speed);
  if(sw.q>=1){s.feet[sw.index].planted=true;s.feet[sw.index].lift=0;s.next=1-sw.index;s.swing=null;s.steps++}
 }else{
  if(s.swing&&!s.swing.settle)s.swing=beginSwing(s,s.swing.index,root,.25,true);
  // Finish a step on deceleration; then bring only one foot at a time
  // under the body. Stance anchors do not move while the other foot settles.
  if(!s.swing){
   const ranked=s.feet.map((f,i)=>{const a=neutral(root,i);return {i,error:Math.hypot(f.x-a.x,f.z-a.z)+Math.abs(angleDelta(f.yaw,a.yaw))*.12}});
   ranked.sort((a,b)=>b.error-a.error||a.i-b.i);
   if(ranked[0].error>.065)s.swing=beginSwing(s,ranked[0].i,root,.25,true);
  }
  if(s.swing){
   const sw=s.swing;sw.q=clamp(sw.q+dt/.22,0,1);sw.target=neutral(root,sw.index);
   s.feet[sw.index]=sampleSwing(sw);
   const other=s.feet[1-sw.index];other.pitch=mix(other.pitch,0,Math.min(1,dt*14));other.lift=0;other.planted=true;
   if(sw.q>=1){s.feet[sw.index]=neutral(root,sw.index);s.next=1-sw.index;s.swing=null}
  }else for(const f of s.feet){f.pitch=mix(f.pitch,0,Math.min(1,dt*14));f.lift=0;f.planted=true}
 }
 return s;
}
// A local-space pose for either detail level of the same 17-joint skin.
// Foot yaw is the planted world yaw relative to the avatar, not camera yaw.
export function humanLocomotionPose(state){
 if(!state)return null;
 const feet=state.feet.map(f=>({...worldToLocal(state.root,f.x,f.z),yaw:angleDelta(state.root.facing,f.yaw),pitch:f.pitch,lift:f.lift,planted:f.planted}));
 const swing=state.swing,q=swing?.q??0,counter=swing?(swing.index===0?-1:1)*Math.cos(Math.PI*q):0;
 return {feet,speed:state.speed,counter,phase:q,steps:state.steps,distance:state.distance};
}
