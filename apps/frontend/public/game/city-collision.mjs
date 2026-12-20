// Fixed-step slide, shared by street and interior movement. Never jump past a collider.
export function slideMove(p,dx,dz,blocked){
 let {x,z}=p;
 if(![x,z,dx,dz].every(Number.isFinite))return{x,z};
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25));
 if(steps>512)return{x,z};
 const sx=dx/steps,sz=dz/steps;
 for(let i=0;i<steps;i++){
  const ox=x,oz=z;
  if(sx&&!blocked(x+sx,z))x+=sx;
  if(sz&&!blocked(x,z+sz))z+=sz;
  if(x===ox&&z===oz)break;
 }
 return{x,z};
}
