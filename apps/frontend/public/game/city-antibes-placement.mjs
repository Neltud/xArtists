// Physical placement pilot only. Never changes canonical map bounds, source
// works or traffic. Host must explicitly activate after real geometry ready.
import {ANTIBES,antibesTransform,antibesUntransform,antibesBlocked,antibesGroundAt,antibesEntrySeam,antibesRoute} from './city-antibes.mjs';
import {secretPathSite,secretPathCenter,secretPathDay,secretPathBlocked,SECRET_PATH_SEGMENTS,SECRET_PATH_STEP} from './city-secret-path.mjs';
import {slideMove} from './city-collision.mjs';
import {ANTIBES_OFFSET_SEAM,ANTIBES_TRANSITION,transitionContains,transitionTouches,transitionBounds} from './city-antibes-transition.mjs';
import {auditAntibesClearance} from './city-antibes-clearance.mjs';
import {promenadeDay,promenadeTouches,promenadeClear,promenadeLocalGround,promenadeFullWorldRect,promenadeWorldRects} from './city-antibes-promenade.mjs';
const EPS=1e-6,baseActorHeight=.15;
export const ANTIBES_LAYOUT_REVISION='antibes-art-northwest-transition-v2';
export const ANTIBES_SOURCE_ID=Object.freeze({nft:'NFTUDURI-2990b6-91',artist:'Nelson Tuduri',year:2021,scanSha256:'3f93a2ecc8c228053c53c753417a3f06c05cb4615b0b9b03c46903d7f734958f'});
const sourceX=secretPathSite.endX,sourceZ=secretPathCenter(sourceX),seamX=ANTIBES_OFFSET_SEAM.x,seamZ=ANTIBES_OFFSET_SEAM.z;
// Match the authored Chemin secret road slab y=.065. Antibes floor details
// rise 0.006m above structural ground, preserving local artist geometry.
export const ANTIBES_WORLD_PLACEMENT=Object.freeze({x:seamX-5,z:seamZ,y:.065,yaw:-Math.PI/2});
export const ANTIBES_RETURN=Object.freeze({x:secretPathSite.door.x+2,z:secretPathSite.door.z});
const check=(v,msg)=>{if(!v)throw Error('Antibes placement: '+msg);};
const finite=n=>Number.isFinite(n);
const valid=(p,r)=>p&&[p.x,p.z,r].every(finite)&&r>=0&&r<=16;
const overlap=(a,b)=>a[0]<b[2]-EPS&&a[2]>b[0]+EPS&&a[1]<b[3]-EPS&&a[3]>b[1]+EPS;
const contains=(a,p,r=0)=>p.x-r>=a[0]-EPS&&p.x+r<=a[2]+EPS&&p.z-r>=a[1]-EPS&&p.z+r<=a[3]+EPS;
const touches=(a,p,r=0)=>Math.hypot(p.x-Math.max(a[0],Math.min(a[2],p.x)),p.z-Math.max(a[1],Math.min(a[3],p.z)))<=r+EPS;
const union=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
const boundsRect=b=>[b?.minX,b?.minZ,b?.maxX,b?.maxZ];
const validRect=a=>Array.isArray(a)&&a.length===4&&a.every(finite)&&a[0]<a[2]&&a[1]<a[3];
function footprint(){
 const r=ANTIBES.rect,p=ANTIBES_WORLD_PLACEMENT,pts=[[r.x0,r.z0],[r.x0,r.z1],[r.x1,r.z0],[r.x1,r.z1]].map(([x,z])=>antibesTransform({x,z},p));
 return Object.freeze([Math.min(...pts.map(q=>q.x)),Math.min(...pts.map(q=>q.z)),Math.max(...pts.map(q=>q.x)),Math.max(...pts.map(q=>q.z))]);
}
export const ANTIBES_WORLD_RECT=footprint();
export const PROMENADE_WORLD_RECT=promenadeFullWorldRect(ANTIBES_WORLD_PLACEMENT);
export const ANTIBES_WORLD_ENTRY=Object.freeze(antibesTransform(ANTIBES.entry,ANTIBES_WORLD_PLACEMENT));
export const ANTIBES_WORLD_SEAM=Object.freeze({x:seamX,z:seamZ,y:ANTIBES_WORLD_PLACEMENT.y,halfWidth:2.2});
// Known intersections in the inspected exact city source: these scenic
// props were deliberately outside the old collision envelope. The host
// must physically exclude them from the new terrain view, not merely
// pretend they have colliders or resize the entire old map.
export const REJECTED_DIRECT_SCENERY=Object.freeze({
 oldWestGroves:Object.freeze([1,2,3]),
 sourceMoon:true,waterMemoryBackgroundGroups:Object.freeze(['Mountain stone']),
 reason:'Existing non-playable visual geometry intersects proposed Antibes footprint.'
});
const validated=new WeakSet(),sessions=new WeakSet();
function roadZones(roads){
 return roads.flatMap(r=>{check(finite(r.width)&&r.width>0&&Array.isArray(r.path)&&r.path.length>=2,'invalid public road');return r.path.slice(1).map((b,i)=>{
  const a=r.path[i],h=r.width*.5+.75;check(a?.length===2&&b?.length===2&&[...a,...b].every(finite),'invalid road point');
  return {id:r.id,rect:[Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h]};
 });});
}
export function validateAntibesPlacement({bounds,parcels,roads,extraProtected=[],baseBlocked,waterGroups}){
 const base=boundsRect(bounds),world=ANTIBES_WORLD_RECT;
 check(validRect(base)&&validRect(world),'bounds');
 check(Array.isArray(parcels)&&Array.isArray(roads)&&typeof baseBlocked==='function','existing map required');
 check(ANTIBES.nft===ANTIBES_SOURCE_ID.nft&&ANTIBES.artist===ANTIBES_SOURCE_ID.artist&&ANTIBES.year===ANTIBES_SOURCE_ID.year&&ANTIBES.catalogueScanSha256===ANTIBES_SOURCE_ID.scanSha256,'source identity changed');
 check(!overlap(world,secretPathSite.rect),'overlaps source territory');
 check(Array.isArray(waterGroups)&&waterGroups.length===30,'actual approved Water Memory groups required');
 const connector=ANTIBES_TRANSITION.points;check(Math.hypot(connector[0].x-sourceX,connector[0].z-sourceZ)<EPS&&Math.hypot(connector.at(-1).x-seamX,connector.at(-1).z-seamZ)<EPS,'transition endpoints');
 const exact=antibesTransform({x:0,z:5},ANTIBES_WORLD_PLACEMENT),entry=antibesUntransform(ANTIBES_WORLD_ENTRY,ANTIBES_WORLD_PLACEMENT);
 check(Math.hypot(exact.x-seamX,exact.z-seamZ)<EPS&&Math.abs(exact.y-ANTIBES_WORLD_SEAM.y)<EPS&&Math.abs(entry.z-3)<EPS,'bad seam transform');
 const zones=[...parcels,...extraProtected,...roadZones(roads)];
 for(const o of zones){check(o&&validRect(o.rect),'bad protected footprint');check(!overlap(world,o.rect),'protected overlap: '+o.id);}
 const audit=auditAntibesClearance(world,bounds,waterGroups,zones);check(audit.ok,'scenery or transition intersection: '+JSON.stringify(audit.collisions));
 check(contains(base,ANTIBES_RETURN,.65)&&!baseBlocked(ANTIBES_RETURN.x,ANTIBES_RETURN.z,.65),'invalid canonical return anchor');
 // Source path completion is required later. Test an explicit completed
 // fixture here for geometric feasibility only, not a local date mutation.
 const complete=secretPathDay('2035-01-01');
 check(complete.open===SECRET_PATH_SEGMENTS&&Math.abs(complete.endX-sourceX)<EPS,'predecessor geometry mismatch');
 for(const lateral of [-.8,0,.8]){
  check(!secretPathBlocked(sourceX+.8,sourceZ+lateral,.65,{state:complete}),'blocked source seam');
  const q=antibesUntransform({x:seamX-.8,z:seamZ+lateral},ANTIBES_WORLD_PLACEMENT);
  check(!antibesBlocked(q.x,q.z,.65,{connected:true}),'blocked destination seam');
 }
 // Include the actual rails/planting envelope, not just playable paving.
 const pm=PROMENADE_WORLD_RECT.map((n,i)=>n+(i<2?-1.2:1.2));
 const promenadeAudit=auditAntibesClearance(pm,bounds,waterGroups,zones);
 // A later expansion obstruction closes only that extension, never the
 // validated Antibes artwork or its existing stair/ramp.
 const token=Object.freeze({source:ANTIBES_SOURCE_ID,base:Object.freeze(base),worldRect:world,extent:Object.freeze(union(union(base,world),transitionBounds())),seam:ANTIBES_WORLD_SEAM,entry:ANTIBES_WORLD_ENTRY,returnPoint:ANTIBES_RETURN,sceneryAudit:audit,promenadeAudit});
 validated.add(token);return token;
}
export function createAntibesSession(validation,{date=new Date(),terrainReady=false,sceneryClear=false}={}){
 check(validated.has(validation),'unvalidated placement');
 const predecessor=secretPathDay(date),installed=terrainReady===true;
 const active=installed&&sceneryClear===true&&predecessor.open===SECRET_PATH_SEGMENTS&&Math.abs(predecessor.endX-sourceX)<EPS;
 const promenade=promenadeDay(predecessor.date,active&&validation.promenadeAudit.ok),extent=Object.freeze(promenadeWorldRects(promenade,ANTIBES_WORLD_PLACEMENT).reduce(union,validation.extent));
 const state=Object.freeze({validation,installed,active,predecessor,promenade,extent,revision:ANTIBES_LAYOUT_REVISION+':'+predecessor.open+':'+Number(installed)+':'+Number(sceneryClear===true)});
 sessions.add(state);return state;
}
// Null means the legacy city collision still owns the query. A loaded,
// uncompleted territory is reserved but never traversable. Validated seam
// explicitly joins two pedestrian surfaces, not the entire outer rectangle.
export function antibesCollisionOverride(p,r,state,mode='pedestrian'){
 if(!sessions.has(state)||!valid(p,r)||!['pedestrian','vehicle','flight'].includes(mode))return true;
 if(!state.installed)return null;
 const local=antibesUntransform(p,ANTIBES_WORLD_PLACEMENT),branch=promenadeTouches(local.x,local.z,r);
 const corridor=transitionTouches(p,r),site=touches(ANTIBES_WORLD_RECT,p,r);
 if(!site&&!corridor&&!branch)return null;
 // Keep the already-authored predecessor visible/playable until new terrain is ready.
 if(!state.active&&p.x>=sourceX&&p.x<=secretPathSite.rect[2]&&p.z>=secretPathSite.rect[1]&&p.z<=secretPathSite.rect[3])return null;
 if(!state.active||mode!=='pedestrian')return true;
 if(corridor&&transitionContains(p,r))return false;
 // The predecessor and connector overlap at the old ground seam: union
 // both actual surfaces, rather than installing an invisible cap wall.
 if(corridor&&p.x>=sourceX&&p.x<=secretPathSite.rect[2]&&p.z>=secretPathSite.rect[1]&&p.z<=secretPathSite.rect[3])return null;
 if(branch&&promenadeClear(local.x,local.z,r,state.promenade))return false;
 if(!site)return true;
 return antibesBlocked(local.x,local.z,r,{connected:true});
}
export function antibesWorldBlocked(p,r,state,mode,baseBlocked){
 if(typeof baseBlocked!=='function')return true;
 const local=antibesCollisionOverride(p,r,state,mode);
 return local===null?!!baseBlocked(p.x,p.z,r,mode):local;
}
export function moveAntibesWorld(p,dx,dz,r,state,baseBlocked){
 return slideMove(p,dx,dz,(x,z)=>antibesWorldBlocked({x,z},r,state,'pedestrian',baseBlocked));
}
// Absolute real structural ground height; caller keeps legacy ground for null.
// cameraOffset is relative to existing exterior avatar baseline y=.15, not
// an extra elevation added on top of the new physical ground.
export function antibesWorldGround(p,state){
 if(!sessions.has(state)||!state.active||!valid(p,0))return null;
 if(transitionContains(p,0))return Object.freeze({groundY:ANTIBES_TRANSITION.ground,cameraOffset:ANTIBES_TRANSITION.ground-baseActorHeight});
 const local=antibesUntransform(p,ANTIBES_WORLD_PLACEMENT),raised=promenadeLocalGround(local.x,local.z,state.promenade);
 if(raised!==null){const y=ANTIBES_WORLD_PLACEMENT.y+raised;return Object.freeze({groundY:y,cameraOffset:y-baseActorHeight});}
 if(!antibesEntrySeam(local.x,local.z,.65)&&antibesBlocked(local.x,local.z,0,{connected:true}))return null;
 const ground=antibesGroundAt(local.x,local.z);
 if(ground===null&&!antibesEntrySeam(local.x,local.z,.65))return null;
 const y=ANTIBES_WORLD_PLACEMENT.y+(ground??0);
 return Object.freeze({groundY:y,cameraOffset:y-baseActorHeight});
}
// This is the local extension route only. Combine with existing city GPS
// to the actual Chemin door. No global BFS over newly unbuilt rectangle.
export function antibesWorldRoute(state,{accessible=false,reverse=false}={}){
 if(!sessions.has(state)||!state.active)return [];
 const stations=[{...secretPathSite.door}];
 for(let i=0;i<=SECRET_PATH_SEGMENTS;i++){
  const x=secretPathSite.startX-i*SECRET_PATH_STEP;
  stations.push({x,z:secretPathCenter(x)});
 }
 for(const p of ANTIBES_TRANSITION.points.slice(1))stations.push({x:p.x,z:p.z});
 for(const p of antibesRoute({accessible})) {const q=antibesTransform(p,ANTIBES_WORLD_PLACEMENT);stations.push({x:q.x,z:q.z});}
 return reverse?stations.reverse():stations;
}
// Save separately; canonical checkpoint v1 retains ANTIBES_RETURN while on
// new land. Saved height is never trusted and no vehicle position is altered.
export function createAntibesCheckpoint(p,state){
 if(!sessions.has(state)||!state.active||!valid(p,.65)||antibesCollisionOverride(p,.65,state)!==false)return null;
 const local=antibesUntransform(p,ANTIBES_WORLD_PLACEMENT);
 const kind=transitionContains(p,.65)?'connector':promenadeLocalGround(local.x,local.z,state.promenade)!==null?'promenade':'antibes';if(kind==='antibes'&&antibesGroundAt(local.x,local.z)===null)return null;
 return {source:ANTIBES_SOURCE_ID.nft,revision:ANTIBES_LAYOUT_REVISION,kind,local:{x:local.x,z:local.z},legacyReturn:{...ANTIBES_RETURN}};
}
export function restoreAntibesCheckpoint(saved,state,baseBlocked){
 const fallback={player:{...ANTIBES_RETURN},groundY:null,territory:false};
 if(typeof baseBlocked!=='function'||baseBlocked(ANTIBES_RETURN.x,ANTIBES_RETURN.z,.65))return null;
 if(!sessions.has(state)||!state.active||saved?.source!==ANTIBES_SOURCE_ID.nft||saved?.revision!==ANTIBES_LAYOUT_REVISION||!valid(saved.local,.65))return fallback;
 const local=saved.local,p=antibesTransform(local,ANTIBES_WORLD_PLACEMENT);
 if(antibesCollisionOverride(p,.65,state)!==false||!['connector','antibes','promenade'].includes(saved.kind)||(saved.kind==='connector'?!transitionContains(p,.65):saved.kind==='promenade'?promenadeLocalGround(local.x,local.z,state.promenade)===null:antibesGroundAt(local.x,local.z)===null))return fallback;
 const ground=antibesWorldGround(p,state);
 return ground?{player:{x:p.x,z:p.z},groundY:ground.groundY,territory:true}:fallback;
}
