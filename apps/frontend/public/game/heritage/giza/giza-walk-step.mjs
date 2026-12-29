// Existing public Giza centre collision and terrain contract, isolated for
// CPU verification. Original speed and axis tests, no modified geometry,
// no climb / guided camera / education action. The prior .045s step cap
// remains the hard maximum even when multiple steps run during one frame.
export function stepGizaWalk({position,forward=0,right=0,yaw=0,running=false,dt,terrain,ground,blocked}){
 if(!position||![position.x,position.z,forward,right,yaw,dt].every(Number.isFinite)||dt<=0||dt>.045||Math.abs(forward)>1||Math.abs(right)>1||typeof ground!=='function'||typeof blocked!=='function'||!terrain)return null;
 const n=Math.max(1,Math.hypot(forward,right)),f=forward/n,r=right/n,speed=running?9.5:5.2,dx=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed*dt,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed*dt;
 let x=position.x,z=position.z;
 const t=terrain,base=ground(x,z);
 if(!Number.isFinite(base))return null;
 const test=(x,z)=>x>t.xmin+8&&x<t.xmin+(t.nx-1)*t.spacing-8&&z>t.zmin+8&&z<t.zmin+(t.nz-1)*t.spacing-8&&!blocked(x,z)&&Math.abs(ground(x,z)-base)<1.6;
 if(test(x+dx,z))x+=dx;if(test(x,z+dz))z+=dz;
 const h=ground(x,z);if(!Number.isFinite(h))return null;
 return Object.freeze({x,z,y:h+1.72,moved:Math.hypot(x-position.x,z-position.z)});
}
