// Run from apps/frontend with node scripts/audit-city-venues.mjs > venues.csv
import {buildings,blocked} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
import {roomFor,roomZonesFor,roomTransition} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints,nearbyStation,quests} from '../public/game/city-life.mjs';
import {moduleTarget} from '../public/game/module-host.mjs';
import {canUseScreen} from '../public/game/spatial-screen.mjs';
import {galleryFixtures} from '../public/game/city-architectural-light.mjs';
import {artDirection} from '../public/game/city-place-art-direction.mjs';

// Flood from each actual spawn, checking both endpoints and segment midpoints.
// This is a conservative walkability check, independent of the camera.
function survey(room){
 const step=.25,origin=room.entry;
 const queue=[origin],seen=new Set(),stations=stationPoints(room),reached=new Set();
 const doors=new Set();let screen=false;
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  if(insideBlocked(room,p.x,p.z))continue;
  if(!screen&&canUseScreen(room,p))screen=true;
  if(reached.size<stations.length){
   const s=nearbyStation(room,p);if(s)reached.add(s.id);
  }
  for(const d of room.portals)if(Math.hypot(p.x-d.x,p.z-d.z)<1.15)doors.add(d.to);
  if(screen&&reached.size===stations.length&&doors.size===room.portals.length)break;
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const x=p.x+dx,z=p.z+dz,k=Math.round((x-origin.x)/step)*10000+Math.round((z-origin.z)/step);
   if(seen.has(k)||insideBlocked(room,x-dx/2,z-dz/2))continue;
   seen.add(k);queue.push({x,z});
  }
 }
 return {screen,doors,missing:stations.filter(s=>!reached.has(s.id)),count:stations.length};
}
const hub=buildings.find(b=>b.id==='maison').door;
const csv=values=>console.log(values.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','));
csv(['Lieu','ID','Quartier','Service lié','Route','Salles','Écrans accessibles','Portes internes','Postes accessibles','Sources lumineuses','Direction artistique','Anomalies']);
let issues=0;
for(const b of buildings){
 const alerts=[],zones=roomZonesFor(b),target=moduleTarget(buildings,b.id);
 const path=findRoute(hub,b.door),end=path.at(-1);
 if(blocked(b.door.x,b.door.z,.55)||b.id!=='maison'&&(!end||Math.hypot(end.x-b.door.x,end.z-b.door.z)>.1))alerts.push('accès extérieur');
 if(!target||!quests[b.id])alerts.push('service ou mission');
 let lights=0,terminals=0,portals=0,stations=0;
 for(const zone of zones){
  const room=roomFor(b,zone),s=survey(room);
  if(s.screen)terminals++;else alerts.push(zone+' écran');
  stations+=s.count-s.missing.length;
  for(const m of s.missing)alerts.push(m.id+' poste');
  for(const d of room.portals){
   const next=roomTransition(b,room,d);
   if(!s.doors.has(d.to)||next?.room.zone!==d.to||!next.room.portals.some(q=>q.to===zone))alerts.push(zone+' vers '+d.to);
   else portals++;
  }
  const sources=galleryFixtures(room);
  if(!sources.length||sources.some(l=>![l.x,l.y,l.z,l.power].every(Number.isFinite)))alerts.push(zone+' lumière');
  lights+=sources.length;
 }
 issues+=alerts.length;
 csv([b.name,b.id,b.group,target?.id,b.path,zones.length,terminals,portals,stations,lights,artDirection(b.id)?.concept,alerts.join(' / ')||'OK']);
}
if(issues||buildings.length!==48)process.exitCode=1;
