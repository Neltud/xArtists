// Explicitly virtual 3D guidance signs. Placed only beside an accepted route,
// not at a claimed ancient street or actual heritage-site access point.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function planDirectionalSigns(route,player,{ground,blocked,maxSigns=3,clearance=1.6}={}){
 if(!Array.isArray(route)||route.length<2||!route.every(finite)||!finite(player)||typeof ground!=='function'||typeof blocked!=='function')return [];
 let signs=[];
 for(let i=1;i<route.length&&signs.length<maxSigns;i++){
  const a=route[i-1],b=route[i],len=dist(a,b);if(len<3)continue;
  const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,rx=-dz,rz=dx;
  // 6m from current approach where possible, or near the next bend.
  const along=Math.min(len-1.6,Math.max(4,8-dist(a,player)*.3));const cx=a.x+dx*along,cz=a.z+dz*along;
  if(dist({x:cx,z:cz},player)>55)continue;
  for(const side of [1,-1]){const x=cx+rx*clearance*side,z=cz+rz*clearance*side,y=ground(x,z);if(!Number.isFinite(y))continue;
   if([[-.65,-.3],[-.65,.3],[.65,-.3],[.65,.3],[0,0]].some(([u,v])=>blocked(x+rx*u+dx*v,z+rz*u+dz*v)))continue;
   const next=route[i+1],turn=next?Math.atan2(dx*(next.z-b.z)-dz*(next.x-b.x),dx*(next.x-b.x)+dz*(next.z-b.z)):0;
   // Board normal faces approaching player; arrow follows outgoing route.
   signs.push({x,y,z,yaw:Math.atan2(-dx,-dz),arrow:Math.abs(turn)<.45?'↑':turn>0?'→':'←',meters:Math.round(route.slice(i).reduce((sum,p,j,arr)=>j?sum+dist(p,arr[j-1]):sum,dist({x:cx,z:cz},b))),virtualOnly:true});break
  }
 }
 return signs
}
