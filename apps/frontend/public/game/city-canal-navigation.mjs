// Local canal route graph follows the actual pedestrian collider and the
// authored Water Memory geometry. No water crossing except the real bridge;
// no global radius change, terrain unlock, external map or player relocation.
import {waterMemoryPoint,waterMemoryLocal,waterMemorySite} from './city-water-memory.mjs';
export const CANAL_RADIUS=.65,CANAL_GRID=.25;
const X0=-251,Z0=-91,X1=-166,Z1=-61;
const NX=Math.round((X1-X0)/CANAL_GRID)+1,NZ=Math.round((Z1-Z0)/CANAL_GRID)+1,N=NX*NZ;
const p2=p=>({x:p.x,z:p.z}),finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inDomain=p=>finite(p)&&p.x>=X0&&p.x<=X1&&p.z>=Z0&&p.z<=Z1;
const coords=i=>({x:X0+(i%NX)*CANAL_GRID,z:Z0+Math.floor(i/NX)*CANAL_GRID});
const stop=(id,name,u,v)=>Object.freeze({id,name,openAir:true,door:Object.freeze(p2(waterMemoryPoint(u,v)))});
export const canalStops=Object.freeze([
 waterMemorySite,
 stop('canal-book','La mémoire des eaux · livre des eaux',4.12,-15.68),
 stop('canal-bridge','La mémoire des eaux · pont',0,9.43),
 stop('canal-north','La mémoire des eaux · bout du quai nord',4.75,49),
 stop('canal-south','La mémoire des eaux · bout du quai sud',-4.75,49)
]);
export const canalRouteTarget=id=>canalStops.find(s=>s.id===id)||null;
export function isCanalNavigationPoint(p){
 if(!inDomain(p))return false;
 const q=waterMemoryLocal(p);
 // Include the real ramps, quay, and bridge. Do not treat all scenery in
 // the broad map rectangle as a canal destination.
 return q.y>=-33&&q.y<=50.2&&((Math.abs(q.x)>=3.1&&Math.abs(q.x)<=6.4)||Math.abs(q.y-9.43)<1.3&&Math.abs(q.x)<5.2);
}
export function createCanalNavigator(blocked){
 if(typeof blocked!=='function')throw Error('canal collision callback required');
 let free=null,adj=null,anchorTree=null;
 const solid=p=>!finite(p)||blocked(p.x,p.z,CANAL_RADIUS);
 // Dense segment verification at the true player radius, including the
 // same tiny x/z slide order used by movement. No diagonal corner cut.
 function clear(a,b){
  if(!finite(a)||!finite(b))return false;
  const n=Math.max(1,Math.ceil(distance(a,b)/.10));let old=a;
  if(solid(a))return false;
  for(let i=1;i<=n;i++){const t=i/n,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
   if(solid({x:p.x,z:old.z})||solid(p))return false;old=p;
  }
  return true;
 }
 function init(){
  if(free)return;
  free=Uint8Array.from({length:N},(_,i)=>+!solid(coords(i)));
  adj=new Uint8Array(N);
  // Cached static canal grid is bounded to 41,261 cells; edges use the
  // exact collider. Recheck every emitted segment against live collision.
  for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){
   const i=z*NX+x;if(!free[i])continue;
   if(x+1<NX&&free[i+1]&&clear(coords(i),coords(i+1))){adj[i]|=1;adj[i+1]|=2;}
   if(z+1<NZ&&free[i+NX]&&clear(coords(i),coords(i+NX))){adj[i]|=4;adj[i+NX]|=8;}
  }
 }
 function snap(p,tree=null){
  if(!inDomain(p)||solid(p))return -1;init();
  const x=Math.round((p.x-X0)/CANAL_GRID),z=Math.round((p.z-Z0)/CANAL_GRID);let best=-1,dist=Infinity;
  for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
   const a=x+dx,b=z+dz,i=b*NX+a;
   if(a<0||b<0||a>=NX||b>=NZ||!free[i]||(tree&&tree[i]<0))continue;
   const q=coords(i),d=distance(p,q);if(d<dist&&clear(p,q)){best=i;dist=d;}
  }
  return best;
 }
 function treeFrom(start){
  const seed=snap(start);if(seed<0)return null;
  const prev=new Int32Array(N).fill(-1),q=new Int32Array(N);let head=0,tail=0;
  q[tail++]=seed;prev[seed]=seed;
  while(head<tail){
   const i=q[head++],bits=adj[i];
   for(const [mask,j] of [[1,i+1],[2,i-1],[4,i+NX],[8,i-NX]])if((bits&mask)&&prev[j]<0){prev[j]=i;q[tail++]=j;}
  }
  return {seed,prev};
 }
 function local(start,goal){
  if(!inDomain(start)||!inDomain(goal)||solid(start)||solid(goal))return [];
  if(clear(start,goal))return [p2(start),p2(goal)];
  const anchor=p2(waterMemorySite.door),atAnchor=distance(start,anchor)<1e-8,atGoalAnchor=distance(goal,anchor)<1e-8;
  if(atGoalAnchor&&!atAnchor){const back=local(goal,start).reverse();if(back.length&&back.slice(1).every((p,i)=>clear(back[i],p)))return back;}
  const tree=atAnchor?(anchorTree??=treeFrom(anchor)):treeFrom(start);if(!tree)return [];
  const t=snap(goal,tree.prev);if(t<0)return [];
  const path=[p2(goal)];for(let i=t;i!==tree.seed;i=tree.prev[i])path.push(coords(i));
  path.push(coords(tree.seed),p2(start));path.reverse();
  const out=[path[0]];let i=0;
  while(i<path.length-1){let j=Math.min(i+32,path.length-1);while(j>i+1&&!clear(path[i],path[j]))j--;if(!clear(path[i],path[j]))return [];out.push(path[j]);i=j;}
  return out;
 }
 function route(start,goal,urbanRoute){
  if(!finite(start)||!finite(goal)||typeof urbanRoute!=='function')return null;
  const a=isCanalNavigationPoint(start),b=isCanalNavigationPoint(goal);
  if(!a&&!b)return null; // ordinary map solver owns all other routes
  if(solid(start)||solid(goal))return [];
  const anchor=p2(waterMemorySite.door);
  if(inDomain(start)&&inDomain(goal))return local(start,goal);
  if(a){
   const own=local(start,anchor),urban=urbanRoute(anchor,goal,false);
   return own.length&&urban.length?[...own,...urban.slice(1)]:[];
  }
  const urban=urbanRoute(start,anchor,false),own=local(anchor,goal);
  return urban.length&&own.length?[...urban,...own.slice(1)]:[];
 }
 // Locate the nearest actual segment and advance to its next clear waypoint
 // instead of skipping a tight corner to chase a waypoint >1.3m away.
 function cueTarget(player,path){
  if(!isCanalNavigationPoint(player)||!Array.isArray(path)||path.length<2)return null;
  let best=null;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];if(!finite(a)||!finite(b))continue;
   const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;if(l<1e-10)continue;
   const t=Math.max(0,Math.min(1,((player.x-a.x)*dx+(player.z-a.z)*dz)/l)),q={x:a.x+t*dx,z:a.z+t*dz},d=distance(player,q);
   if(d<=2.5&&(!best||d<best.d-1e-6||Math.abs(d-best.d)<1e-6&&i>best.i)&&clear(player,q))best={i,q,d};
  }
  if(!best)return null;
  let next=null;
  for(let i=best.i;i<path.length&&i<best.i+6;i++){
   const p=path[i],d=distance(player,p);
   if(d<.12)continue;if(!clear(player,p))break;
   next=p;if(d>3.5)break;
  }
  return next|| (distance(player,best.q)>.12&&clear(player,best.q)?best.q:null);
 }
 return Object.freeze({route,local,clear,cueTarget});
}
