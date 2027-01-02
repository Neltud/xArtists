// Runtime adapter: the published UTC session and actual source clearance
// must agree. No query parameter, local storage flag or user input opens it.
import {bounds,parcels,roads,gardenSites,exhibitionSites,baseBlocked} from './city-map.mjs';
import {secretPathSite,secretPathSession,SECRET_PATH_SEGMENTS,secretPathCenter,SECRET_PATH_STEP} from './city-secret-path.mjs';
import {ANTIBES,antibesTransform,antibesUntransform,antibesRoute,ANTIBES_WALKABLE} from './city-antibes.mjs';
import {PROMENADE_ID,promenadeSite,promenadeTrack,promenadeLocalGround,promenadeWorldRects,worldRect} from './city-antibes-promenade.mjs';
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
export const antibesDateReady=(session=secretPathSession)=>session?.open===SECRET_PATH_SEGMENTS;
// The shared water-memory mesh validates the remote territory, but need not
// be downloaded on ordinary city visits. Start preparation well before the
// Chemin's physical boundary; active state still requires real clearance,
// terrain upload and the existing UTC gate.
const ANTIBES_PRELOAD_METERS=40;
export function antibesLoadEligible(player,{session=secretPathSession,inside=false}={}){
 if(!antibesDateReady(session)||inside||!player||![player.x,player.z].every(Number.isFinite))return false;
 const [x0,z0,x1,z1]=secretPathSite.rect,dx=Math.max(x0-player.x,0,player.x-x1),dz=Math.max(z0-player.z,0,player.z-z1);
 return Math.hypot(dx,dz)<=ANTIBES_PRELOAD_METERS;
}
export function validateAntibesRuntime(waterGroups){
 const a=waterMemoryPoint(-12.6,-30),b=waterMemoryPoint(12.6,50);
 const extraProtected=territoryProtectedZones({gardens:gardenSites,exhibitions:exhibitionSites,shops:shoppingSites,civic:civicLandmarks,gatherings:streetGatherings,waterAreas:[...waterMemoryMapAreas,{id:'water-memory-active',rect:[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)]}],outdoor:[{id:'outdoor-art-walk',rect:outdoorArtWalk.rect}]});
 return validateAntibesPlacement({bounds,parcels,roads,extraProtected,baseBlocked,waterGroups});
}
export function readyAntibesRuntime(validation,terrainReady){
 return createAntibesSession(validation,{date:secretPathSession.date,terrainReady:terrainReady===true,sceneryClear:true});
}
export function antibesRegion(p,state){return !!state?.active&&antibesWorldGround(p,state)!==null;}
export function promenadeTarget(state){return state?.active?promenadeSite(state.promenade,ANTIBES_WORLD_PLACEMENT):null;}
export const isAntibesTarget=id=>id===antibesSite.id||id===PROMENADE_ID;
export function onPromenade(p,state){if(!state?.active||!p)return false;const q=antibesUntransform(p,ANTIBES_WORLD_PLACEMENT);return promenadeLocalGround(q.x,q.z,state.promenade)!==null;}
export function antibesMapAreas(state){
 if(!state?.active)return [];
 return [...ANTIBES_WALKABLE.map(q=>({rect:worldRect([q.x0,q.z0,q.x1,q.z1],ANTIBES_WORLD_PLACEMENT),color:'#766448'})),...promenadeWorldRects(state.promenade,ANTIBES_WORLD_PLACEMENT).map(rect=>({rect,color:'#acd78f'}))];
}
export function promenadeMapPath(state){return promenadeTrack(state?.promenade).map(p=>({x:antibesTransform(p,ANTIBES_WORLD_PLACEMENT).x,z:antibesTransform(p,ANTIBES_WORLD_PLACEMENT).z}));}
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
const localTracks=state=>[false,true].map(accessible=>{
 const base=antibesRoute({accessible}),tail=promenadeTrack(state.promenade);
 return [...base,...tail.slice(1)].map(p=>plain(antibesTransform(p,ANTIBES_WORLD_PLACEMENT)));
});
export function routeAntibes(player,target,state,solid,urbanRoute){
 if(!state?.active||!target||typeof solid!=='function'||typeof urbanRoute!=='function')return [];
 const here=antibesRegion(player,state),go=target.id===antibesSite.id,branch=target.id===PROMENADE_ID;
 if(branch&&!promenadeTarget(state))return [];
 if(!here&&!go&&!branch)return urbanRoute(player,target.door,false);
 const tracks=localTracks(state);
 if(here){
  // Attach only through a clear projection. Local return and branch route
  // follow the actual upper plaza, path or ramp geometry, never a shortcut.
  let local=null;
  for(const track of tracks){const a=attach(player,track,solid);if(a&&(!local||a.d<local.a.d))local={track,a};}
  if(local){
   const {track,a}=local;
   if(branch)return [plain(player),a.q,...track.slice(a.i)];
   const back=[plain(player),a.q,...track.slice(0,a.i).reverse()];
   if(go)return back;
   const city=urbanRoute(path[0],target.door,false);
   return city.length?[...back,...path.slice(0,-1).reverse(),...city.slice(1)]:[];
  }
  const a=attach(player,path,solid);
  if(!a)return [];
  if(go||branch)return [plain(player),a.q,...path.slice(a.i),...(branch?tracks[1].slice(1):[])];
  const city=urbanRoute(path[0],target.door,false);
  return city.length?[plain(player),a.q,...path.slice(0,a.i).reverse(),...city.slice(1)]:[];
 }
 const a=attach(player,path,solid);
 const tail=branch?tracks[1].slice(1):[];
 if(a)return [plain(player),a.q,...path.slice(a.i),...tail];
 const city=urbanRoute(player,path[0],false);
 return city.length?[...city,...path.slice(1),...tail]:[];
}
export function saveAntibesPosition(player,state){const stored=createAntibesCheckpoint(player,state);return {legacy:stored?{...ANTIBES_RETURN}:plain(player),territory:stored};}
export function recoverAntibesPosition(saved,state){return restoreAntibesCheckpoint(saved,state,baseBlocked);}
export {antibesCollisionOverride,antibesWorldGround};
