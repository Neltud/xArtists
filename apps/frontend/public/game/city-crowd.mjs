// Fixed-step, presentation-independent local crowd spacing. No new agents, RNG or services.
import {avoidCitizenBodies} from './city-pedestrian-contact.mjs';
const CLEAR=.40,SPACING=.92,MAX_OFFSET=1.30,MAX_SPEED=1.35,CELL=1.4;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const key=(x,z)=>x+':'+z;
function bounded(x,z,max){
 const d=Math.hypot(x,z);
 return d>max?[x*max/d,z*max/d]:[x,z];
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
export function createStreetCrowd(){
 let last=null,state=new Map(),sample=[];
 return {
  sample(time,citizens,{blocked=()=>false,vehicles=[],pedestrian=null,pedestrianOverlaps=()=>true}={}){
   if(time===last)return sample;
   if(!Number.isFinite(time))return citizens;
   const dt=last===null?0:Math.min(.05,Math.max(0,time-last));last=time;
   const prior=state;state=new Map();
   const people=citizens.map((p,i)=>{
    const old=prior.get(p.id??i);
    // Recoil takes precedence over crowd behaviour during a contact animation.
    const reuse=old&&!p.recoiling&&Math.hypot(p.x-old.bx,p.z-old.bz)<.75;
    const x=reuse?p.x+old.dx:p.x,z=reuse?p.z+old.dz:p.z;
    if(!blocked(x,z,CLEAR))return {p,i,x,z};
    return old&&!blocked(old.x,old.z,CLEAR)?{p,i,x:old.x,z:old.z}:{p,i,x:p.x,z:p.z};
   });
   const buckets=new Map();
   for(const a of people){
    const k=key(Math.floor(a.x/CELL),Math.floor(a.z/CELL));
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(a);
   }
   const nearbyVehicles=vehicles.filter(finite);
   sample=people.map(a=>{
    const {p,i,x,z}=a;
    let dx=(p.x-x)*.12,dz=(p.z-z)*.12,yielding=false;
    const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(const b of buckets.get(key(cx+j,cz+k))||[]){
     if(b.i===i||p.partner===b.p.id)continue;
     const sx=x-b.x,sz=z-b.z,d=Math.hypot(sx,sz);
     if(d>=SPACING)continue;
     const f=(SPACING-d)*.75;
     if(d>.001){dx+=sx*f/d;dz+=sz*f/d}
     else dx+=i>b.i?f:-f;
    }
    for(const v of nearbyVehicles){
     if(!Number.isFinite(v.speed)||Math.abs(v.speed)<1.25||!Number.isFinite(v.heading))continue;
     const sign=Math.sign(v.speed),fx=Math.sin(v.heading)*sign,fz=-Math.cos(v.heading)*sign;
     const vx=x-v.x,vz=z-v.z,along=fx*vx+fz*vz,across=-fz*vx+fx*vz;
     const horizon=Math.min(8,3+Math.abs(v.speed)*.49);
     if(along<.25||along>horizon||Math.abs(across)>3.15)continue;
     const force=Math.min(1.05,(3.15-Math.abs(across))*.55)*Math.sign(across||((i%2)?1:-1));
     dx-=fz*force;dz+=fx*force;yielding=true;
    }
    const [sx,sz]=p.recoiling?[0,0]:bounded(dx,dz,MAX_SPEED*dt);
    const [ox,oz]=bounded(x+sx-p.x,z+sz-p.z,p.localResident ? .25 : MAX_OFFSET);
    let nx=p.x+ox,nz=p.z+oz;
    // A previous valid location is safer than projecting through an obstacle.
    if(blocked(nx,nz,CLEAR)||blocked((nx+x)/2,(nz+z)/2,CLEAR)){nx=x;nz=z}
    // Authored paths yield to the local player too: a resident approaching
    // someone standing against a wall is stopped, not pushed through them.
    if(finite(pedestrian)&&pedestrianOverlaps(p)){
     const old=prior.get(p.id??i),from=old&&!p.recoiling&&Math.hypot(p.x-old.bx,p.z-old.bz)<.75?old:{x,z};
     const q=avoidCitizenBodies(from,{x:nx,z:nz},[pedestrian],(x,z)=>blocked(x,z,CLEAR));
     if(Math.hypot(q.x-nx,q.z-nz)>.0001)yielding=true;nx=q.x;nz=q.z;
    }
    state.set(p.id??i,{x:nx,z:nz,bx:p.x,bz:p.z,dx:nx-p.x,dz:nz-p.z});
    const sidestep=Math.hypot(nx-x,nz-z)>.004;
    return nx===p.x&&nz===p.z?p:{...p,x:nx,z:nz,...(sidestep&&!p.recoiling?{
     moving:true,speed:Math.max(p.speed||0,.25),...(yielding?{facing:Math.atan2(nx-x,z-nz)}:{})
    }:{})};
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
