// Fixed-step street courtesy for simulated cars. Late encounters still use
// city-impacts' swept oriented capsules; this has no dependency on that caller.
const PED_CAPSULE=1.63,NOSE_AXLE=1.05,DECEL=10,REACTION=.22;
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);

export function anticipateCrossingBrake(before,after,person,dt,{nextPerson=person}={}){
 if(!valid(before)||!valid(after)||!valid(person)||!valid(nextPerson)||!Number.isFinite(dt)||dt<=0||dt>.1)return null;
 const vx=after.x-before.x,vz=after.z-before.z,delta=Math.hypot(vx,vz),speed=delta/dt;
 if(!Number.isFinite(speed)||speed<.65||speed>32)return null;
 const fx=vx/delta,fz=vz/delta;
 const axis=p=>{
  const dx=p.x-before.x,dz=p.z-before.z;
  return {ahead:fx*dx+fz*dz,side:-fz*dx+fx*dz};
 };
 const actual=axis(person),next=axis(nextPerson);
 // A footstep entering the lane within this tick counts, but a static
 // bystander on the pavement and a pedestrian behind the car never do.
 const p=Math.abs(actual.side)<=Math.abs(next.side)?actual:next;
 if(p.ahead<=0||Math.abs(p.side)>PED_CAPSULE)return null;
 const front=NOSE_AXLE+Math.sqrt(PED_CAPSULE**2-p.side**2);
 const distance=p.ahead-front;
 const required=speed*REACTION+speed**2/(2*DECEL);
 const lookout=Math.min(25,required+1.6+speed*.45);
 if(distance<required||distance>lookout)return null;
 return {distance,speed,holdSeconds:Math.min(1.35,.55+speed*.06)};
}
