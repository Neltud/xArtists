// Route suggestions for the authored virtual scene, not real monument access.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function findVirtualRoute(start,goal,{blocked,ground,bounds,step=10,maxNodes=6000,maxSlope=1.6}={}){
 if(!finite(start)||!finite(goal)||typeof blocked!=='function'||typeof ground!=='function'||!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||!Number.isFinite(step)||step<2||step>20||!Number.isSafeInteger(maxNodes)||maxNodes<1)return null;
 const [xmin,zmin,xmax,zmax]=bounds,inside=p=>p.x>=xmin&&p.x<=xmax&&p.z>=zmin&&p.z<=zmax;
 const clear=p=>inside(p)&&!blocked(p.x,p.z)&&Number.isFinite(ground(p.x,p.z));
 const segment=(a,b)=>{if(!clear(a)||!clear(b))return false;let y=ground(a.x,a.z),n=Math.max(1,Math.ceil(dist(a,b)/1.5));for(let i=1;i<=n;i++){let p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};if(!clear(p))return false;const ny=ground(p.x,p.z);if(Math.abs(ny-y)>maxSlope)return false;y=ny;}return true;};
 if(!clear(start)||!clear(goal))return null;if(segment(start,goal))return [start,goal];
 const key=(i,j)=>i+','+j,at=(i,j)=>({x:xmin+i*step,z:zmin+j*step});
 const ii=Math.round((start.x-xmin)/step),jj=Math.round((start.z-zmin)/step);
 const open=[],seen=new Map(),parents=new Map(),points=new Map();
 function add(i,j,g,parent){const p=at(i,j),k=key(i,j);if(!clear(p)||g>=(seen.get(k)??Infinity))return;seen.set(k,g);parents.set(k,parent);points.set(k,p);open.push({i,j,k,g,f:g+dist(p,goal)});}
 for(let i=ii-1;i<=ii+1;i++)for(let j=jj-1;j<=jj+1;j++){let p=at(i,j);if(segment(start,p))add(i,j,dist(start,p),null)}
 let visited=0;while(open.length&&visited<maxNodes){open.sort((a,b)=>b.f-a.f);const v=open.pop();if(v.g!==seen.get(v.k))continue;visited++;const p=points.get(v.k);if(dist(p,goal)<step*2&&segment(p,goal)){let nodes=[goal],k=v.k;while(k){nodes.push(points.get(k));k=parents.get(k)}nodes.push(start);nodes.reverse();let simplified=[nodes[0]],i=0;while(i<nodes.length-1){let j=nodes.length-1;while(j>i+1&&!segment(nodes[i],nodes[j]))j--;simplified.push(nodes[j]);i=j;}return simplified;}for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const q=at(v.i+di,v.j+dj);if(segment(p,q))add(v.i+di,v.j+dj,v.g+dist(p,q),v.k)}}
 return null;
}
export function routeCue(player,yaw,route){
 if(!finite(player)||!Number.isFinite(yaw)||!Array.isArray(route)||route.length<2||!route.every(finite))return null;
 const last=route.at(-1),meters=dist(player,last),next=route.find((q,i)=>i>0&&dist(player,q)>2)||last;
 const dx=next.x-player.x,dz=next.z-player.z,relative=Math.atan2(-dx,-dz)-yaw;
 return {meters,next,arrived:meters<2,turnDegrees:-Math.atan2(Math.sin(relative),Math.cos(relative))*180/Math.PI};
}
// Compact ground arrows projected onto the accepted virtual route. Sizes in
// metres, with a near-eye clearance budget that includes cached player motion.
export const GROUND_ARROW=Object.freeze({spacing:4.5,maxRange:42,minCenter:5.5,cacheMovement:1,scaleMin:.50,scaleMax:.80});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function groundArrowStyle(distance,maxRange=GROUND_ARROW.maxRange){
 const scale=GROUND_ARROW.scaleMin+(GROUND_ARROW.scaleMax-GROUND_ARROW.scaleMin)*clamp((distance-GROUND_ARROW.minCenter)/24,0,1);
 const nearFade=.35+.33*clamp((distance-GROUND_ARROW.minCenter)/4.5,0,1),farFade=.35+.65*clamp((maxRange-distance)/10,0,1);
 return {scale,alpha:nearFade*farFade};
}
export function makeGroundArrows(route,player,{ground,blocked,maxArrows=9,spacing=GROUND_ARROW.spacing,maxRange=GROUND_ARROW.maxRange}={}){
 const positions=[],colors=[];let count=0;
 if(!Array.isArray(route)||route.length<2||!route.every(finite)||!finite(player)||typeof ground!=='function'||typeof blocked!=='function'||!Number.isFinite(spacing)||spacing<2||!Number.isFinite(maxRange)||maxRange<=GROUND_ARROW.minCenter||!Number.isSafeInteger(maxArrows)||maxArrows<1)return {positions,colors,count};
 for(let i=1;i<route.length&&count<maxArrows;i++){const a=route[i-1],b=route[i],len=dist(a,b);if(len<.1)continue;const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,rx=-dz,rz=dx;
  for(let n=spacing*.5;n<len-1.0&&count<maxArrows;n+=spacing){const x=a.x+dx*n,z=a.z+dz*n,d=dist({x,z},player);if(d>maxRange||d<GROUND_ARROW.minCenter)continue;
   const {scale,alpha}=groundArrowStyle(d,maxRange);
   const local=[[-.20,-.68],[.20,-.68],[.20,.10],[-.20,.10],[-.57,.05],[0,.83],[.57,.05]];
   const pts=local.map(([r,f])=>{let px=x+rx*r*scale+dx*f*scale,pz=z+rz*r*scale+dz*f*scale,y=ground(px,pz);return {x:px,y:y+.055,z:pz,ok:Number.isFinite(y)&&!blocked(px,pz)}});if(blocked(x,z)||pts.some(p=>!p.ok))continue;
   const h=ground(x,z);if(!Number.isFinite(h)||pts.some(p=>Math.abs(p.y-h)>.8))continue;
   const faces=[0,1,2,0,2,3,4,5,6];
   // Reject interior triangle samples as well as vertices; the actual route
   // remains independently collision-certified by findVirtualRoute.
   let clear=true;for(let j=0;j<faces.length&&clear;j+=3){const q=faces.slice(j,j+3).map(k=>pts[k]);for(let a=0;a<=4&&clear;a++)for(let b=0;b<=4-a;b++){const u=a/4,v=b/4,px=q[0].x*(1-u-v)+q[1].x*u+q[2].x*v,pz=q[0].z*(1-u-v)+q[1].z*u+q[2].z*v,y=ground(px,pz);if(blocked(px,pz)||!Number.isFinite(y)||Math.abs(y-h)>.8){clear=false;break}}}
   if(!clear)continue;
   for(const j of faces){let p=pts[j];positions.push(p.x,p.y,p.z);colors.push(1,1,1,alpha)}count++;
  }
 }
 return{positions,colors,count};
}
