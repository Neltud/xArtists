// Fixed-step, presentation-independent local crowd spacing. No new agents, RNG or services.
import {avoidCitizenBodies,PEDESTRIAN_CLEARANCE} from './city-pedestrian-contact.mjs';
import {personality,socialEngine} from './city-social.mjs';
const CLEAR=.40,SPACING=.92,MAX_OFFSET=1.30,MAX_SPEED=1.35,MAX_WALK_SPEED=1.75,TURN_RATE=5.0,CELL=1.4;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const key=(x,z)=>x+':'+z;
function bounded(x,z,max){
 const d=Math.hypot(x,z);
 return d>max?[x*max/d,z*max/d]:[x,z];
}
// All resident meshes face their local +Z, while the route heading is
// traditionally measured from -Z. Convert legacy route heading at spawn;
// afterwards use the ACTUAL accepted world displacement, not the route goal.
const rawFacing=p=>Number.isFinite(p.facing)?(p.localResident||String(p.id).startsWith('citizen-')?Math.PI-p.facing:p.facing):0;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function turnToward(a,b,dt){return a+Math.max(-TURN_RATE*dt,Math.min(TURN_RATE*dt,angleDelta(a,b)));}
function motionPose(p,old,nx,nz,dt){
 if(!old||!dt)return {facing:rawFacing(p),moving:!!p.moving,speed:Number.isFinite(p.speed)?p.speed:0};
 const dx=nx-old.x,dz=nz-old.z,pace=Math.hypot(dx,dz)/dt;
 const moving=pace>(old.moving?.045:.085);
 const wanted=moving?Math.atan2(dx,dz):p.moving?old.facing:rawFacing(p);
 return {facing:turnToward(old.facing,wanted,dt),moving,speed:moving?Math.min(1,pace/1.95):0};
}
export function nearestCrowdCitizen(player,citizens,radius=2.8){
 if(!finite(player)||!Number.isFinite(radius)||radius<=0)return null;
 let best=null,dist=radius;
 for(const p of citizens){
  const d=Math.hypot(p.x-player.x,p.z-player.z);
  if(d<=dist){dist=d;best=p}
 }
 return best;
}
export function createStreetCrowd(bond){
 const react=socialEngine(bond);
 let last=null,state=new Map(),sample=[];
 return {
  sample(time,citizens,{blocked=()=>false,vehicles=[],pedestrian=null,pedestrianOverlaps=()=>true}={}){
   if(last!==null&&time<=last)return sample;
   if(!Number.isFinite(time))return citizens;
   const dt=last===null?0:Math.min(.05,Math.max(0,time-last));last=time;
   const prior=state;state=new Map();
   const people=citizens.map((p,i)=>{
    const old=prior.get(p.id??i);
    // Keep an existing resident's real accepted location authoritative. A
    // nominal path may advance while a player blocks the resident: it must
    // never snap across the gap when the obstacle clears.
    const reuse=old&&!p.recoiling&&!blocked(old.x,old.z,CLEAR);
    if(!reuse)return {p,i,x:p.x,z:p.z,old:null};
    const [dx,dz]=bounded(p.x-old.bx,p.z-old.bz,MAX_WALK_SPEED*dt);
    const x=old.x+dx,z=old.z+dz;
    if(!blocked(x,z,CLEAR)&&!blocked((x+old.x)/2,(z+old.z)/2,CLEAR))return {p,i,x,z,old};
    return {p,i,x:old.x,z:old.z,old};
   });
   const buckets=new Map();
   for(const a of people){
    const k=key(Math.floor(a.x/CELL),Math.floor(a.z/CELL));
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(a);
   }
   const nearbyVehicles=vehicles.filter(finite),accepted=new Map();
   // One spatial neighborhood serves both mild anticipation and collision
   // reservations. Earlier residents reserve their accepted position; later
   // residents sweep against those plus the other residents' real origins.
   // There is no per-frame random priority swap or all-pairs collision scan.
   sample=people.map(a=>{
    const {p,i,x,z,old}=a;
    let dx=(p.x-x)*.12,dz=(p.z-z)*.12;
    const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL),neighbors=[];
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(const b of buckets.get(key(cx+j,cz+k))||[]){
     if(b.i===i||p.partner===b.p.id||b.p.partner===p.id)continue;
     neighbors.push(b);
     const sx=x-b.x,sz=z-b.z,d=Math.hypot(sx,sz);
     // A small right-hand steering hint when two actual moving intentions
     // converge. Only within a short horizon, and world/crowd sweeps below
     // remain the authority. Idle groups keep their authored conversation.
     if(old&&b.old&&p.moving&&b.p.moving&&d>.01&&d<1.6){
      const vx=p.x-old.bx,vz=p.z-old.bz,bx=b.p.x-b.old.bx,bz=b.p.z-b.old.bz,vm=Math.hypot(vx,vz);
      if(vm>1e-5&&sx*(vx-bx)+sz*(vz-bz)<0){
       const steer=(1.6-d)*.26;dx+=vz/vm*steer;dz-=vx/vm*steer;
      }
     }
     if(d>=SPACING)continue;
     const f=(SPACING-d)*.75;
     if(d>.001){dx+=sx*f/d;dz+=sz*f/d}
     else dx+=i>b.i?f:-f;
    }
    const traits=old?.traits??personality(p.id??i);
    const action=react({...p,x,z,traits},neighbors,time);
    if(action){dx+=action.dx;dz+=action.dz;}
    for(const v of nearbyVehicles){
     if(!Number.isFinite(v.speed)||Math.abs(v.speed)<1.25||!Number.isFinite(v.heading))continue;
     const sign=Math.sign(v.speed),fx=Math.sin(v.heading)*sign,fz=-Math.cos(v.heading)*sign;
     const vx=x-v.x,vz=z-v.z,along=fx*vx+fz*vz,across=-fz*vx+fx*vz;
     const horizon=Math.min(8,3+Math.abs(v.speed)*.49);
     if(along<.25||along>horizon||Math.abs(across)>3.15)continue;
     const force=Math.min(1.05,(3.15-Math.abs(across))*.55)*Math.sign(across||((i%2)?1:-1));
     dx-=fz*force;dz+=fx*force;
    }
    const [sx,sz]=p.recoiling?[0,0]:bounded(dx,dz,MAX_SPEED*dt);
    const [ox,oz]=bounded(x+sx-p.x,z+sz-p.z,p.localResident ? .25 : MAX_OFFSET);
    let nx=p.x+ox,nz=p.z+oz;
    // Limit catch-up to the previous *actual* position even when a scripted
    // target has moved far away. Preserve the existing tighter idle sidestep.
    if(old){const limit=MAX_WALK_SPEED*dt,[dx,dz]=bounded(nx-old.x,nz-old.z,limit);nx=old.x+dx;nz=old.z+dz;}
    const origin=old||{x,z};
    if(blocked(nx,nz,CLEAR)||blocked((nx+origin.x)/2,(nz+origin.z)/2,CLEAR)){nx=origin.x;nz=origin.z;}
    // Resolve the accepted path against actual resident positions, not just
    // their goals. Skip explicit social partners and existing recoil poses.
    // Always retain the fixed-step maximum displacement after recovery.
    if(old&&dt&&!p.recoiling){
     const reach=Math.hypot(nx-origin.x,nz-origin.z)+PEDESTRIAN_CLEARANCE+.07;
     const solid=neighbors.map(b=>accepted.get(b.i)||b.old||b)
      .filter(q=>Math.hypot(q.x-origin.x,q.z-origin.z)<=reach);
     if(solid.length){
      const q=avoidCitizenBodies(origin,{x:nx,z:nz},solid,(x,z)=>blocked(x,z,CLEAR));
      const [rx,rz]=bounded(q.x-origin.x,q.z-origin.z,MAX_WALK_SPEED*dt);
      const safe={x:origin.x+rx,z:origin.z+rz};
      if(!blocked(safe.x,safe.z,CLEAR)&&!blocked((safe.x+origin.x)/2,(safe.z+origin.z)/2,CLEAR)){
       nx=safe.x;nz=safe.z;
      }else{nx=origin.x;nz=origin.z;}
     }
    }
    // Existing player body sweep remains the final authority, including
    // recovery from an initial overlap. No phase/teleport through people.
    if(finite(pedestrian)&&pedestrianOverlaps(p)){
     const q=avoidCitizenBodies(origin,{x:nx,z:nz},[pedestrian],(x,z)=>blocked(x,z,CLEAR));nx=q.x;nz=q.z;
    }
    accepted.set(i,{x:nx,z:nz});
    const pose=p.recoiling?{facing:rawFacing(p),moving:!!p.moving,speed:p.speed||0}:motionPose(p,old,nx,nz,dt);
    state.set(p.id??i,{x:nx,z:nz,traits,bx:p.x,bz:p.z,dx:nx-p.x,dz:nz-p.z,...pose});
    // Minimal stationary callers retain their shape; real resident records
    // publish one coherent position, facing and gait to rendering/contact.
    if(nx===p.x&&nz===p.z&&!Number.isFinite(p.facing)&&p.moving===undefined&&!pose.moving)return p;
    if(action)return {...p,traits,x:nx,z:nz,...pose,gesture:action.gesture,social:action.mode,interlocutor:action.with};
    // A small individual offset breaks synchronized idle gestures without
    // changing authored speech, animation speed or the collision anchor.
    const phase=Number.isFinite(p.phase)?p.phase+.35*(traits.energy-.5):p.phase;
    return {...p,traits,phase,x:nx,z:nz,...pose};
   });
   return sample;
  }
 };
}

// A small, authored audience concentrated on the museum threshold, not a citywide NPC multiplier.
const guests=[
 ['a',-3.05,1.8,[.34,.53,.68]],['b',-3.70,2.4,[.64,.42,.31]],
 ['c',3.09,2.0,[.44,.55,.42]],['d',3.76,2.6,[.54,.38,.55]],
 ['e',-4.25,4.65,[.39,.48,.64]],['f',4.26,4.35,[.69,.55,.45]]
];
export function museumAudience(door,time,blocked){
 if(!door||!Number.isFinite(time))return [];
 return guests.flatMap(([id,dx,dz,color],i)=>{
  const phase=time*.34+i*1.12;
  // Three authored Genesis residents stroll along the threshold, keeping the central aisle free.
  const genesis=[0,2,4].includes(i),patrol=genesis?time*.8+i*1.7:0;
  let x=door.x+dx+.10*Math.sin(phase),z=door.z+dz+.10*Math.cos(phase);
  let speed=0,facing=null;
  if(genesis){const offset=.48*Math.sin(patrol),nextZ=z+offset;if(!blocked(x,nextZ,.44)){z=nextZ;const velocity=.384*Math.cos(patrol);if(Math.abs(velocity)>.075){speed=Math.min(.48,Math.abs(velocity));facing=velocity>0?0:Math.PI}}}
  if(blocked(x,z,.44))return [];
  const partner=i<4?guests[i^1]:null,chatting=partner&&Math.cos(time*.4+Math.floor(i/2))>.12;
  const skin=[[.54,.35,.27],[.73,.54,.42],[.43,.30,.23],[.69,.49,.35],[.62,.42,.31],[.82,.64,.50]][i];
  return [{id:'museum-guest-'+id,x,z,color,skin,style:i===1?'vintage':i===4?'curator':'visitor',
   phase:i*1.1,facing:facing??(chatting?Math.atan2(door.x+partner[1]-x,z-door.z-partner[2]):Math.atan2(door.x-x,z-door.z)),
   moving:speed>0,speed,museumGuest:true,partner:partner?'museum-guest-'+partner[0]:null,
   gesture:chatting?(i%2?'listen':'talk'):'observe',
   activity:chatting?'discute de l’exposition':i%2?'regarde le programme':'attend une visite'}];
 });
}
