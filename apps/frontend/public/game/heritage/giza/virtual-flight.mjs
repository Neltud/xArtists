// Fictional free-camera gameplay only; not a real-world flight/drone controller.
export const FLIGHT_LIMITS=Object.freeze({minAGL:3,maxAGL:220,entryAGL:5,clearance:1.6,maxStep:.045,range:650,margin:4});
const MODES=Object.freeze({harness:{horizontal:14,vertical:7},drone:{horizontal:22,vertical:9}});
const inside=(p,b,m)=>p.x>=b.x-b.w-m&&p.x<=b.x+b.w+m&&p.z>=b.z-b.d-m&&p.z<=b.z+b.d+m;
// Closed segment / expanded AABB intersection, including a tangential corner.
export function segmentEntersFootprint(a,b,box,margin){
 let t0=0,t1=1;
 for(const [axis,half] of [['x','w'],['z','d']]){
  const lo=box[axis]-box[half]-margin,hi=box[axis]+box[half]+margin,d=b[axis]-a[axis];
  if(Math.abs(d)<1e-12){if(a[axis]<lo||a[axis]>hi)return false;continue;}
  let near=(lo-a[axis])/d,far=(hi-a[axis])/d;if(near>far)[near,far]=[far,near];t0=Math.max(t0,near);t1=Math.min(t1,far);if(t0>t1)return false;
 }
 return true;
}
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const clone=p=>({x:p.x,y:p.y,z:p.z});
export function createVirtualFlight({mode,anchor,ground,terrain,obstacles}={}){
 // Only explicitly declared primitive mode names are accepted; never read inherited properties or coerce a caller object.
 if(typeof mode!=='string'||!Object.hasOwn(MODES,mode))return null;
 const limits=FLIGHT_LIMITS,control=MODES[mode];
 if(!control||!finite(anchor)||typeof ground!=='function'||!terrain||![terrain.xmin,terrain.zmin,terrain.spacing,terrain.nx,terrain.nz].every(Number.isFinite)||terrain.spacing<=0||terrain.nx<2||terrain.nz<2||!Array.isArray(obstacles))return null;
 const fixed=Object.freeze(clone(anchor)),xmax=terrain.xmin+terrain.spacing*(terrain.nx-1),zmax=terrain.zmin+terrain.spacing*(terrain.nz-1);
 function valid(p){if(!finite(p)||p.x<terrain.xmin+limits.margin||p.x>xmax-limits.margin||p.z<terrain.zmin+limits.margin||p.z>zmax-limits.margin||Math.hypot(p.x-fixed.x,p.z-fixed.z)>limits.range)return false;
  return !obstacles.some(b=>!b||![b.x,b.z,b.w,b.d].every(Number.isFinite)||b.w<=0||b.d<=0||inside(p,b,limits.clearance));}
 const base=ground(fixed.x,fixed.z);if(!Number.isFinite(base)||!valid(fixed)||Math.abs(fixed.y-base-1.72)>.05)return null;
 let pos={...fixed,y:base+limits.entryAGL},closed=false;
 function snapshot(){return Object.freeze({mode,position:Object.freeze(clone(pos)),anchor:fixed,heightAGL:pos.y-ground(pos.x,pos.z),closed,virtualOnly:true});}
 function step({forward=0,right=0,vertical=0,yaw=0,dt=0}={}){
  if(closed||![forward,right,vertical,yaw,dt].every(Number.isFinite)||dt<=0||dt>limits.maxStep+1e-8)return{changed:false,snapshot:snapshot()};
  const f=Math.max(-1,Math.min(1,forward)),r=Math.max(-1,Math.min(1,right)),v=Math.max(-1,Math.min(1,vertical)),scale=Math.max(1,Math.hypot(f,r));
  const dx=control.horizontal*dt*(r*Math.cos(yaw)-f*Math.sin(yaw))/scale,dz=control.horizontal*dt*(-f*Math.cos(yaw)-r*Math.sin(yaw))/scale;
  const before=pos;let next={x:pos.x+dx,y:pos.y,z:pos.z+dz};
  // Every monument/stand footprint is conservatively an inaccessible vertical column.
  // Exact swept segment / expanded footprint, not point sampling.
  const allowed=(a,b)=>valid(a)&&valid(b)&&!obstacles.some(box=>segmentEntersFootprint(a,b,box,limits.clearance));
  if(!allowed(pos,next)){next={x:pos.x+dx,y:pos.y,z:pos.z};if(!allowed(pos,next)){next={x:pos.x,y:pos.y,z:pos.z+dz};if(!allowed(pos,next))next=clone(pos);}}
  const floor=ground(next.x,next.z);if(!Number.isFinite(floor))return{changed:false,snapshot:snapshot()};
  next.y=Math.max(floor+limits.minAGL,Math.min(floor+limits.maxAGL,pos.y+v*control.vertical*dt));
  pos=next;
  return{changed:Math.hypot(pos.x-before.x,pos.y-before.y,pos.z-before.z)>1e-8,snapshot:snapshot()};
 }
 return Object.freeze({snapshot,step,returnToGround(){closed=true;return clone(fixed)}});
}
