// Canonical spatial traversal audit. This uses the shipped navigation and
// collision functions; the interior flood fill is a conservative test instrument,
// not a new game routing implementation. No network or wallet calls.
import {pathToFileURL} from 'node:url';
import {buildings,roads,blocked,move} from '../public/game/city-map.mjs';
import {findRoute,segmentClear,routeLength} from '../public/game/city-motion.mjs';
import {insideBlocked,stationPoints,nearTerminal,nearbyStation,journeys} from '../public/game/city-life.mjs';
import {roomFor,roomZonesFor,roomTransition,nearbyRoomPortal} from '../public/game/city-rooms.mjs';
import {museumWorld,connectorMove,connectorLanding,connectorHeight} from '../public/game/city-museum-world.mjs';
import {entrancePlane,entranceOpening,entranceStep,hallExitStep} from '../public/game/city-entrances.mjs';
import {marketEntryPlane,marketEntryOpening,marketEntryStep} from '../public/game/city-market-entry.mjs';

const round=n=>Math.round(n*100)/100;
function roadSamples(){
 const result=[];
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const p=road.path[i-1],q=road.path[i],n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1]));
  for(let j=0;j<=n;j++){
   const t=j/n,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
   if(!blocked(x,z,.75))result.push({x,z,road:road.id});
  }
 }
 return result;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clearPath=path=>path.length>=2&&path.slice(1).every((p,i)=>segmentClear(path[i],p));
export function reachableRoomPoints(room){
 const points=[],seen=new Set(),step=.4,start=room.entry;
 const solid=(x,z)=>insideBlocked(room,x,z);
 const add=(i,j)=>{
  const key=i+':'+j,x=start.x+i*step,z=start.z+j*step;
  if(seen.has(key)||solid(x,z))return;
  seen.add(key);points.push({x,z,i,j});
 };
 add(0,0);
 for(let c=0;c<points.length;c++){
  const {x,z,i,j}=points[c];
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]])if(!solid(x+di*step/2,z+dj*step/2))add(i+di,j+dj);
 }
 return points;
}
function threshold(b){
 const market=b.id==='market',z=market?marketEntryPlane(b):entrancePlane(b),x=b.door.x;
 const a={x,z:z+.9},p=move(a,0,-1.05);
 const opening=market?marketEntryOpening(0,2,true):entranceOpening(b,0,2,true);
 const cross=(value)=>market?marketEntryStep(b,a,p,value):entranceStep(b,a,p,value);
 return p.z<z&&opening===1&&!cross(0).enters&&cross(opening).enters;
}
function traceLink(world,link){
 const trace=reverse=>{
  const targets=reverse?[...link.points].reverse():link.points;
  let p={...targets[0]},last=connectorHeight(link,p.x);
  for(const target of targets.slice(1)){
   for(let i=0;i<5000&&distance(target,p)>.02;i++){
    const d=distance(target,p),s=Math.min(.05,d);p=connectorMove(link,p,(target.x-p.x)*s/d,(target.z-p.z)*s/d);
    const y=connectorHeight(link,p.x);if(Math.abs(y-last)>.18+1e-8)return false;last=y;
   }
   if(distance(target,p)>.02)return false;
  }
  return connectorLanding(world,link,p)===(reverse?'hall':link.zone)&&Math.abs(last-(reverse?0:link.rise))<.01;
 };
 return trace(false)&&trace(true);
}
function volumes(world){
 const overlaps=[];
 const extents=f=>{
  const swapped=Math.abs(Math.sin(f.turn))>.5,w=swapped?f.room.depth:f.room.width,d=swapped?f.room.width:f.room.depth;
  return [[f.x-w/2,f.x+w/2],[f.y,f.y+f.room.height],[f.z-d/2,f.z+d/2]];
 };
 const rooms=Object.entries(world.rooms);
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){
  const a=extents(rooms[i][1]),b=extents(rooms[j][1]),penetration=a.map((v,k)=>round(Math.min(v[1],b[k][1])-Math.max(v[0],b[k][0])));
  if(penetration.every(x=>x>.001))overlaps.push({rooms:[rooms[i][0],rooms[j][0]],penetration});
 }
 return overlaps;
}
export function auditSpatial(){
 const samples=roadSamples(),places=[],routes=[],failures=[];
 for(const b of buildings){
  let route=[],source;
  // At least one real directed closest-road approach using the same GPS planner.
  for(const p of samples.toSorted((a,c)=>distance(a,b.door)-distance(c,b.door)).slice(0,20)){
   route=findRoute({x:p.x,z:p.z},b.door);
   if(clearPath(route)){source=p;break;}
  }
  const world=museumWorld(b),physical=Boolean(world),entry=threshold(b);
  const place={id:b.id,title:b.name??b.id,road:source?.road??null,roadMetres:source?round(routeLength(route)):null,automaticEntry:entry,
   interiorModel:physical?'continuous_shared_world':'room_local_transition',rooms:[],overlaps:world?volumes(world):[],
   connectors:world?Object.entries(world.links).map(([zone,link])=>({zone,roundTrip:traceLink(world,link)})):[]};
  if(!source)failures.push(b.id+': road route unavailable');
  if(!entry)failures.push(b.id+': automatic threshold unavailable');
  for(const zone of roomZonesFor(b)){
   const r=roomFor(b,zone),points=reachableRoomPoints(r),stations=stationPoints(r).map(s=>({id:s.id,reachable:points.some(p=>distance(s,p)<=1.35&&nearbyStation(r,p)?.id===s.id)}));
   const terminal=points.some(p=>nearTerminal(r,p));
   const portals=(r.portals||[]).map(v=>({to:v.to,reachable:points.some(p=>distance(v,p)<=1.15&&nearbyRoomPortal(r,p)?.to===v.to&&(physical||roomTransition(b,r,p)?.room.zone===v.to))}));
   const exit=zone!=='hall'||points.some(p=>Math.abs(p.x-r.exit.x)<=.6&&p.z>=r.exit.z-.6&&p.z<r.exit.z&&hallExitStep(r,p,{x:p.x,z:r.exit.z+.12}));
   const row={zone,entry:points.length>0,terminal,stations,portals,exit};
   if(!row.entry||!row.terminal||!row.exit||stations.some(s=>!s.reachable)||portals.some(p=>!p.reachable))failures.push(b.id+'/'+zone+': unreachable room target');
   place.rooms.push(row);
  }
  if(place.connectors.some(c=>!c.roundTrip))failures.push(b.id+': connector round trip fails');
  places.push(place);
 }
 for(const j of journeys)for(let i=1;i<j.stops.length;i++){
  const a=buildings.find(b=>b.id===j.stops[i-1]),b=buildings.find(b=>b.id===j.stops[i]),path=findRoute(a.door,b.door),ok=clearPath(path);
  routes.push({journey:j.id,from:a.id,to:b.id,reachable:ok,metres:ok?round(routeLength(path)):null});
  if(!ok)failures.push(j.id+': '+a.id+' → '+b.id);
 }
 return {places,routes,failures};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=auditSpatial();console.log(JSON.stringify(result,null,2));if(result.failures.length)process.exitCode=1;
}
