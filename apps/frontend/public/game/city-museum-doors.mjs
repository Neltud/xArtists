// The same door axes drive the visible hinge, approach and crossing.
export const museumDoorWidth=2.24;
export const museumDoorHeight=3.12;
export const museumDoorSeconds=.55;
export function museumDoorFrame(room,portal){
 if(!room?.architecture||!portal)return null;
 return portal.side
  ? {x:portal.side*(room.width/2-.14),z:portal.z,nx:portal.side,nz:0,tx:0,tz:portal.side}
  : {x:portal.x,z:room.depth/2-.16,nx:0,nz:1,tx:-1,tz:0};
}
export function museumDoorCoordinates(frame,p){
 const dx=p.x-frame.x,dz=p.z-frame.z;
 return {out:dx*frame.nx+dz*frame.nz,across:dx*frame.tx+dz*frame.tz};
}
export function museumDoorOpening(before,dt,target,reducedMotion=false){
 if(reducedMotion)return target?1:0;
 const step=Math.max(0,dt)/museumDoorSeconds;
 return Math.min(1,Math.max(0,before+(target?step:-step)));
}
// Opposite corridor doors share a z-coordinate; resolve the correct wall
// before evaluating its hinge and the linked vestibule.
export function museumPortalForStep(room,p){
 return room.portals.find(portal=>(portal.side?portal.side*p.x>0:true)
  && Math.abs(portal.side?portal.z-p.z:portal.x-p.x)<=museumDoorWidth/2);
}
// The player capsule reaches the portal from the current room. Sideways
// movement stays free; a closed or opening door never starts a connector.
export function museumDoorStep(room,portal,from,to,opening){
 const frame=museumDoorFrame(room,portal);
 if(!frame)return {point:to,crosses:false};
 const a=museumDoorCoordinates(frame,from),b=museumDoorCoordinates(frame,to);
 const edge=portal.side?-.57:-1.19;
 if(b.out<=a.out||b.out<edge||Math.abs(b.across)>museumDoorWidth/2)return {point:to,crosses:false};
 if(opening===1&&Math.abs(b.across)<=.58)return {point:to,crosses:true};
 const correction=b.out-Math.max(a.out,edge-.005);
 // Slide gently along a fully open jamb when the player pushes forward
 // just outside the clear capsule lane. Centering is bounded by the
 // attempted forward distance, never widens the portal, and stops if
 // the player stops pushing. Collision and connector checks remain next.
 const across=Math.abs(b.across),glide=opening===1&&across>.58&&across<=.90
  ?-Math.sign(b.across)*Math.min(across-.52,(b.out-a.out)*.65):0;
 return {point:{x:to.x-frame.nx*correction+frame.tx*glide,z:to.z-frame.nz*correction+frame.tz*glide},crosses:false};
}
export function addMuseumDoorLeaves(m,frame,opening,tint,profile=null){
 const half=museumDoorWidth/2-.12, angle=(opening*opening*(3-2*opening))*Math.PI*.50;
 const point=(x,y,z)=>[frame.x+frame.nx*x+frame.tx*z,y,frame.z+frame.nz*x+frame.tz*z];
 for(const hinge of [-1,1]){
  const pivot=hinge*(museumDoorWidth/2-.105);
  const rotate=(d,y,u)=>point(Math.sin(angle)*u+Math.cos(angle)*d,y,pivot-hinge*(Math.cos(angle)*u-Math.sin(angle)*d));
  const panel=(near,far,y,h,u,w,color)=>{
   const a=rotate(near,y,u),b=rotate(far,y,u),c=rotate(far,y,u+w),d=rotate(near,y,u+w);
   const top=v=>[v[0],v[1]+h,v[2]];
   m.quad(a,b,top(b),top(a),color);m.quad(b,c,top(c),top(b),color);
   m.quad(c,d,top(d),top(c),color);m.quad(d,a,top(a),top(d),color);m.quad(top(a),top(b),top(c),top(d),color);
  };
  panel(-.048,.048,.045,museumDoorHeight-.16,0,half,profile?profile.tint.map(c=>c*.43):[.26,.19,.32]);
  panel(-.069,-.051,.34,2.38,.13,half-.26,tint.map(c=>c*.58));
  panel(-.078,-.055,2.78,.11,.14,half-.28,tint);
  panel(-.16,-.059,1.29,.061,half-.29,.20,profile?.trim||[.96,.79,.53]);
  if(profile){
   const n=2+profile.style;for(let i=0;i<n;i++){
    const slats=profile.style===2||profile.style===4;
    if(slats)panel(-.085,-.073,.50,2.1,.16+i*(half-.30)/n,.035,profile.trim);
    else panel(-.085,-.073,.54+i*(1.9/n),profile.style===3?.07:.035,.18,half-.34,profile.trim);
   }
   if(profile.style===1||profile.style===4)panel(-.087,-.073,.78,1.42,.24,half-.48,profile.tint.map(c=>c*.81));
   else if(profile.style===3||profile.style===5){panel(-.087,-.073,1.1,.27,.25,half-.50,profile.trim);panel(-.089,-.077,1.15,.17,.29,half-.58,profile.tint);}
   else panel(-.086,-.073,.40,.12,.18,half-.34,profile.tint);
  }

 }
}
