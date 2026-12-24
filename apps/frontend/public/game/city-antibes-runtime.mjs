// Runtime adapter: the published UTC session and actual source clearance
// must agree. No query parameter, local storage flag or user input opens it.
import {bounds,parcels,roads,gardenSites,exhibitionSites,baseBlocked} from './city-map.mjs';
import {secretPathSite,secretPathSession,SECRET_PATH_SEGMENTS,secretPathCenter,SECRET_PATH_STEP} from './city-secret-path.mjs';
import {ANTIBES,antibesTransform,antibesRoute} from './city-antibes.mjs';
import {ANTIBES_TRANSITION} from './city-antibes-transition.mjs';
import {ANTIBES_WORLD_ENTRY,ANTIBES_WORLD_PLACEMENT,ANTIBES_RETURN,validateAntibesPlacement,createAntibesSession,antibesCollisionOverride,antibesWorldGround,createAntibesCheckpoint,restoreAntibesCheckpoint} from './city-antibes-placement.mjs';
import {territoryProtectedZones} from './city-territory-secret-path.mjs';
import {waterMemoryMapAreas,waterMemoryPoint} from './city-water-memory.mjs';
import {outdoorArtWalk} from './city-outdoor-art.mjs';
import {civicLandmarks} from './city-civic-landmarks.mjs';
import {shoppingSites} from './city-shopping.mjs';
import {streetGatherings} from './city-street-gatherings.mjs';
export const antibesSite=Object.freeze({id:ANTIBES.id,name:'Antibes · Nelson Tuduri',openAir:true,door:ANTIBES_WORLD_ENTRY});
export const ANTIBES_CHECKPOINT_KEY='culture-city-antibes-checkpoint-v1';
export const antibesDateReady=()=>secretPathSession.open===SECRET_PATH_SEGMENTS;
export function validateAntibesRuntime(waterGroups){
 const a=waterMemoryPoint(-12.6,-30),b=waterMemoryPoint(12.6,50);
 const extraProtected=territoryProtectedZones({gardens:gardenSites,exhibitions:exhibitionSites,shops:shoppingSites,civic:civicLandmarks,gatherings:streetGatherings,waterAreas:[...waterMemoryMapAreas,{id:'water-memory-active',rect:[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)]}],outdoor:[{id:'outdoor-art-walk',rect:outdoorArtWalk.rect}]});
 return validateAntibesPlacement({bounds,parcels,roads,extraProtected,baseBlocked,waterGroups});
}
export function readyAntibesRuntime(validation,terrainReady){
 return createAntibesSession(validation,{date:secretPathSession.date,terrainReady:terrainReady===true,sceneryClear:true});
}
export function antibesRegion(p,state){return !!state?.active&&antibesWorldGround(p,state)!==null;}
const plain=p=>({x:p.x,z:p.z});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clear=(a,b,blocked)=>{const n=Math.max(1,Math.ceil(dist(a,b)/.15));for(let i=0;i<=n;i++){const t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.65))return false;}return true;};
const path=[...Array.from({length:SECRET_PATH_SEGMENTS+1},(_,i)=>{const x=secretPathSite.startX-i*SECRET_PATH_STEP;return {x,z:secretPathCenter(x)};}),...ANTIBES_TRANSITION.points.slice(1).map(plain),plain(ANTIBES_WORLD_ENTRY)];
// Split city BFS from authored local tracks; attach to the closest *clear*
// projection instead of drawing a straight line through a building or cliff.
function attach(p,track,solid){
 let best=null;
 for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
  if(!l)continue;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l)),q={x:a.x+t*dx,z:a.z+t*dz},d=dist(p,q);
  if((!best||d<best.d)&&d<=7&&clear(p,q,solid))best={i,q,d};
 }
 return best;
}
const localTracks=()=>[false,true].map(accessible=>antibesRoute({accessible}).map(p=>plain(antibesTransform(p,ANTIBES_WORLD_PLACEMENT))));
export function routeAntibes(player,target,state,solid,urbanRoute){
 if(!state?.active||!target||typeof solid!=='function'||typeof urbanRoute!=='function')return [];
 const here=antibesRegion(player,state),go=target.id===antibesSite.id;
 if(!here&&!go)return urbanRoute(player,target.door,false);
 if(here){
  // If in Antibes proper, route back to entry using whichever real street
  // or ramp can be reached from this exact position.
  let back=null;
  for(const track of localTracks()){
   const a=attach(player,track,solid);if(a&&(!back||a.d<back.d))back={d:a.d,points:[plain(player),a.q,...track.slice(0,a.i).reverse()]};
  }
  if(back&&go)return back.points;
  const a=back?null:attach(player,path,solid);
  if(!back&&!a)return [];
  if(go)return [plain(player),a.q,...path.slice(a.i)];
  const onward=back?[...back.points,...path.slice(0,-1).reverse()]:[plain(player),a.q,...path.slice(0,a.i).reverse()];
  const city=urbanRoute(path[0],target.door,false);
  return city.length?[...onward,...city.slice(1)]:[];
 }
 const a=attach(player,path,solid);
 if(a)return [plain(player),a.q,...path.slice(a.i)];
 const city=urbanRoute(player,path[0],false);
 return city.length?[...city,...path.slice(1)]:[];
}
export function saveAntibesPosition(player,state){const stored=createAntibesCheckpoint(player,state);return {legacy:stored?{...ANTIBES_RETURN}:plain(player),territory:stored};}
export function recoverAntibesPosition(saved,state){return restoreAntibesCheckpoint(saved,state,baseBlocked);}
export {antibesCollisionOverride,antibesWorldGround};
