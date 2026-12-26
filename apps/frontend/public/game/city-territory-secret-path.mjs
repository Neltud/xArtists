import {secretPathSite,SECRET_PATH_EPOCH,SECRET_PATH_SEGMENTS,SECRET_PATH_STEP} from './city-secret-path.mjs';
import {createTerritoryRegistry} from './city-territory-registry.mjs';
// This allowlist is a source-authenticated local declaration, not player data
// or a network claim. Additional works require explicit attribution/approval.
export const secretPathAuthorizedSource=Object.freeze({id:secretPathSite.id,title:secretPathSite.name,sha256:secretPathSite.sourceSha256,asset:secretPathSite.image,attribution:secretPathSite.source});
export const secretPathTerritory=Object.freeze({id:secretPathSite.id,sourceId:secretPathSite.id,sourceSha256:secretPathSite.sourceSha256,mode:'pedestrian',rect:secretPathSite.rect,axis:'x',direction:-1,start:secretPathSite.startX,step:SECRET_PATH_STEP,segments:SECRET_PATH_SEGMENTS,apron:2,epoch:SECRET_PATH_EPOCH,entry:secretPathSite.door,returnPoint:Object.freeze({x:secretPathSite.door.x+2,z:secretPathSite.door.z}),maxChunkTriangles:3000,maxChunkBytes:0});
// Caller passes current authored map arrays, avoiding a city-map import
// cycle when a later world integration wires this registry into collision.
export function territoryProtectedZones({gardens=[],exhibitions=[],shops=[],civic=[],gatherings=[],waterAreas=[],outdoor=[]}={}){
 const solid=(s,pad=1.5)=>({id:s.id,rect:[Math.min(s.x-s.w/2-pad,(s.door?.x??s.x)-pad),Math.min(s.z-s.depth/2-pad,(s.door?.z??s.z)-pad),Math.max(s.x+s.w/2+pad,(s.door?.x??s.x)+pad),Math.max(s.z+s.depth/2+pad,(s.door?.z??s.z)+pad)]});
 const disk=(s,r)=>({id:s.id,rect:[s.x-r,s.z-r,s.x+r,s.z+r]});
 return [...gardens.map(s=>solid(s,2.5)),...shops.map(s=>solid(s)),...civic.map(s=>solid(s)),...exhibitions.map(s=>disk(s,2.5)),...gatherings.map(s=>disk(s,3)),...waterAreas,...outdoor];
}
export function createSecretPathRegistry({bounds,parcels,roads,extraProtected=[]}){
 return createTerritoryRegistry({baseBounds:bounds,protectedRects:[...parcels,...extraProtected],roads,authorizedSources:[secretPathAuthorizedSource],definitions:[secretPathTerritory]});
}
