// Neutral pedestrian connection, not a new artwork/title. Local original
// Chemin and Antibes geometry remain unchanged; this bridges their terrain.
import {materialColor} from './city-luxury.mjs';
import {secretPathSite,secretPathCenter} from './city-secret-path.mjs';
const ground=.065,halfWidth=1.6,walkWidth=halfWidth*Math.cos(Math.PI/12);
const start={x:secretPathSite.endX,z:secretPathCenter(secretPathSite.endX)};
export const ANTIBES_OFFSET_SEAM=Object.freeze({x:-410,z:-137});
const joints=[start,{x:-342,z:start.z},{x:-342,z:-116},{x:-350,z:-128},{x:-377,z:-128},{x:-382,z:-137},ANTIBES_OFFSET_SEAM];
const norm=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z);return {x:(b.x-a.x)/d,z:(b.z-a.z)/d,d};};
function roundCorners(points){
 const out=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const p=points[i],a=norm(points[i-1],p),b=norm(p,points[i+1]),cut=Math.min(2.5,a.d*.32,b.d*.32);
  const from={x:p.x-a.x*cut,z:p.z-a.z*cut},to={x:p.x+b.x*cut,z:p.z+b.z*cut};
  out.push(from);
  for(let j=1;j<=6;j++){const t=j/6,u=1-t;out.push({x:u*u*from.x+2*u*t*p.x+t*t*to.x,z:u*u*from.z+2*u*t*p.z+t*t*to.z});}
 }
 out.push(points.at(-1));return out.map(p=>Object.freeze({x:p.x,z:p.z}));
}
export const ANTIBES_TRANSITION=Object.freeze({ground,halfWidth,walkWidth,points:Object.freeze(roundCorners(joints))});
const transitionAABB=transitionBounds();
export function distanceToTransition(p){
 if(!p||![p.x,p.z].every(Number.isFinite))return Infinity;
 if(p.x<transitionAABB[0]-16||p.x>transitionAABB[2]+16||p.z<transitionAABB[1]-16||p.z>transitionAABB[3]+16)return Infinity;
 let best=Infinity;
 for(let i=1;i<ANTIBES_TRANSITION.points.length;i++){
  const a=ANTIBES_TRANSITION.points[i-1],b=ANTIBES_TRANSITION.points[i],dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
  best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz));
 }
 return best;
}
export function transitionContains(p,r=.65){return Number.isFinite(r)&&r>=0&&distanceToTransition(p)<=walkWidth-r+1e-8;}
export function transitionTouches(p,r=0){return Number.isFinite(r)&&r>=0&&distanceToTransition(p)<=halfWidth+r;}
export function transitionBounds(){
 const pts=ANTIBES_TRANSITION.points;
 return [Math.min(...pts.map(p=>p.x))-halfWidth,Math.min(...pts.map(p=>p.z))-halfWidth,Math.max(...pts.map(p=>p.x))+halfWidth,Math.max(...pts.map(p=>p.z))+halfWidth];
}
// Actual low-cost solid ribbon and curved joint surfaces. Its conservative
// collision uses the inscribed 12-sided joint radius, not an imaginary disc.
// No public-road identity, no extra canonical display or title.
export function appendAntibesTransition(mesh){
 const {points,ground,halfWidth:w}=ANTIBES_TRANSITION,stone=materialColor([.58,.53,.45],'paving'),side=materialColor([.39,.36,.31],'stone'),base=-.39,N=12;
 let triangles=0;
 const Q=(a,b,c,d,mat)=>{mesh.quad(a,b,c,d,mat);triangles+=2;};
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],u=norm(a,b),nx=-u.z*w,nz=u.x*w;
  const A=[a.x+nx,ground,a.z+nz],B=[b.x+nx,ground,b.z+nz],C=[b.x-nx,ground,b.z-nz],D=[a.x-nx,ground,a.z-nz];
  Q(A,B,C,D,stone);for(const [p,q] of [[A,B],[C,D]])Q(p,[p[0],base,p[2]],[q[0],base,q[2]],q,side);
 }
 for(const p of points)for(let i=0;i<N;i++){
  const a=i*Math.PI*2/N,b=(i+1)*Math.PI*2/N,v=[p.x+Math.cos(a)*w,ground,p.z+Math.sin(a)*w],q=[p.x+Math.cos(b)*w,ground,p.z+Math.sin(b)*w];
  mesh.tri([p.x,ground,p.z],q,v,stone);triangles++;
 }
 return triangles;
}
