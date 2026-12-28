// Display-only indoor routing using the same collider as actual walking.
// A missing path is explicit: never indicate a straight line through a wall.
import {insideBlocked} from './city-life.mjs';
import {connectorWalkable} from './city-museum-world.mjs';
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const EPS=.08,STEP=.5,MAX_NODES=24000;
const point=(x,z)=>({x,z});
export function interiorSegmentClear(a,b,walkable){
 if(!valid(a)||!valid(b))return false;
 const n=Math.max(1,Math.ceil(dist(a,b)/EPS));
 if(n>2000)return false;
 for(let i=0;i<=n;i++){const t=i/n;if(!walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false}
 return true;
}
const gridCache=new WeakMap();
function grid(model,bounds,walkable){
 if(gridCache.has(model))return gridCache.get(model);
 const [x0,z0,x1,z1]=bounds,cols=Math.floor((x1-x0)/STEP)+1,rows=Math.floor((z1-z0)/STEP)+1,n=cols*rows;
 if(!Number.isSafeInteger(n)||cols<1||rows<1||n>MAX_NODES)return null;
 const nodes=Array.from({length:n},(_,i)=>point(x0+(i%cols)*STEP,z0+Math.floor(i/cols)*STEP)),open=nodes.map(p=>walkable(p.x,p.z));
 const result={nodes,open,cols,rows,edge:new Map()};
 gridCache.set(model,result);return result;
}
function push(heap,item){heap.push(item);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=item[0])break;heap[i]=heap[p];i=p}heap[i]=item}
function pop(heap){const root=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return root}
function solve(model,bounds,start,goal,walkable){
 if(!valid(start)||!valid(goal)||!walkable(start.x,start.z)||!walkable(goal.x,goal.z))return [];
 start=point(start.x,start.z);goal=point(goal.x,goal.z);
 if(interiorSegmentClear(start,goal,walkable))return [start,goal];
 const g=grid(model,bounds,walkable);if(!g)return [];
 const {nodes,open,cols,rows,edge}=g,n=nodes.length;
 const goals=new Set(),cost=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),heap=[];
 for(let i=0;i<n;i++)if(open[i]){
  const p=nodes[i];
  if(dist(p,goal)<=STEP*2.7&&interiorSegmentClear(p,goal,walkable))goals.add(i);
  if(dist(p,start)<=STEP*2.7&&interiorSegmentClear(start,p,walkable)){cost[i]=dist(start,p);push(heap,[cost[i]+dist(p,goal),i,cost[i]]);}
 }
 if(!goals.size||!heap.length)return [];
 while(heap.length){
  const [,i,known]=pop(heap);if(known!==cost[i])continue;
  if(goals.has(i)){
   const raw=[goal];for(let q=i;q>=0;q=prev[q])raw.push(nodes[q]);raw.push(start);raw.reverse();
   // Shorten bends only where the actual collider admits the complete segment.
   const route=[raw[0]];for(let a=0;a<raw.length-1;){let b=raw.length-1;while(b>a+1&&!interiorSegmentClear(raw[a],raw[b],walkable))b--;route.push(raw[b]);a=b}
   return route;
  }
  const x=i%cols,z=Math.floor(i/cols);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=cols||Z>=rows)continue;
   const j=Z*cols+X;if(!open[j])continue;
   const next=cost[i]+dist(nodes[i],nodes[j]);if(next>=cost[j])continue;
   const key=Math.min(i,j)*n+Math.max(i,j);if(!edge.has(key))edge.set(key,interiorSegmentClear(nodes[i],nodes[j],walkable));if(!edge.get(key))continue;
   cost[j]=next;prev[j]=i;push(heap,[next+dist(nodes[j],goal),j,next]);
  }
 }
 return [];
}
function reusePath(previous,player,goal,walkable){
 if(!previous?.path?.length||dist(previous.goal,goal)>.001)return null;
 for(let i=previous.path.length-1;i>0;i--)if(interiorSegmentClear(player,previous.path[i],walkable))
  return [point(player.x,player.z),...previous.path.slice(i)];
 return null;
}
export function roomExitGuide(room,player,previous=null){
 if(!room||!valid(player)||!Number.isFinite(room.width)||!Number.isFinite(room.depth))return null;
 const goal=room.exit||(room.portals||[]).find(p=>p.to==='hall'||room.lunarScene&&room.floor>0);
 if(!valid(goal))return null;
 const kind=room.exit?'street':'hall';
 const walkable=(x,z)=>!insideBlocked(room,x,z);
 const path=reusePath(previous,player,goal,walkable)??solve(room,[-room.width/2,-room.depth/2,room.width/2,room.depth/2],player,goal,walkable);
 return {kind,path,goal:point(goal.x,goal.z),label:kind==='street'?'Sortie vers la rue':room.lunarScene?'Retour au rez-de-chaussée':'Retour au hall'};
}
// A separate routing grid allows extra steering clearance without changing
// the existing exit route's collision grid or the physical activation radius.
const terminalModels=new WeakMap();
export function roomTerminalGuide(room,player,previous=null){
 if(!room||!valid(player)||!valid(room.terminal)||!Number.isFinite(room.width)||!Number.isFinite(room.depth))return null;
 const goal=point(room.terminal.x,room.terminal.z),bounds=[-room.width/2,-room.depth/2,room.width/2,room.depth/2];
 let models=terminalModels.get(room);if(!models){models=[{},{}];terminalModels.set(room,models)}
 let path=[];
 for(const [i,radius] of [.75,.55].entries()){
  const walkable=(x,z)=>!insideBlocked(room,x,z,radius);
  path=reusePath(previous,player,goal,walkable)??solve(models[i],bounds,player,goal,walkable);
  if(path.length)break;
 }
 return {kind:'terminal',path,goal,label:'Écran mural'};
}
export function indoorTerminalCue(guide,player,yaw){
 if(!guide||!valid(player)||!Number.isFinite(yaw))return '';
 if(dist(player,guide.goal)<=2.1)return 'Écran mural · interagir (E)';
 return indoorExitCue(guide,player,yaw);
}
export function connectorExitGuide(plan,player,previous=null){
 const goal=plan?.vestibules?.find(p=>p.zone==='hall');
 if(!valid(goal)||!valid(player)||!plan.rects?.length)return null;
 const b=[Math.min(...plan.rects.map(r=>r[0])),Math.min(...plan.rects.map(r=>r[1])),Math.max(...plan.rects.map(r=>r[2])),Math.max(...plan.rects.map(r=>r[3]))];
 const walkable=(x,z)=>connectorWalkable(plan,x,z);
 const path=reusePath(previous,player,goal,walkable)??solve(plan,b,player,goal,walkable);
 return {kind:'connector',path,goal:point(goal.x,goal.z),label:'Retour au hall'};
}
export function indoorExitCue(guide,player,yaw){
 if(!guide||!valid(player)||!Number.isFinite(yaw))return '';
 const {path,label,goal}=guide;
 if(!path.length)return label+' · itinéraire non calculé';
 const next=path.slice(1).find(p=>dist(player,p)>.15);
 if(!next||dist(player,goal)<.45)return label+' · franchis le passage';
 const dx=next.x-player.x,dz=next.z-player.z,angle=Math.atan2(dx,-dz)+yaw,sector=(Math.round(angle/(Math.PI/4))%8+8)%8;
 const distance=path.slice(1).reduce((sum,p,i)=>sum+dist(path[i],p),0);
 return label+' '+['↑','↗','→','↘','↓','↙','←','↖'][sector]+' · '+Math.max(1,Math.ceil(distance))+' m';
}
