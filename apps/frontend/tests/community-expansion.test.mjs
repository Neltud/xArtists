import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,bounds,roads,parcels,blocked,districtAt,freeParcels,communityBuildings} from '../public/game/city-map.mjs';
import {findRoute,segmentClear,CAR_RADIUS} from '../public/game/city-motion.mjs';
import {buildArchitectPreview,validateArchitectPlacement,estimateGenerationCost} from '../public/game/ai-architect.mjs';

const overlaps=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
const footprint=b=>[b.x-b.w/2,b.z-b.depth/2,b.x+b.w/2,b.z+b.depth/2];
test('Community expansion collision grid agrees with direct bounds and footprints',()=>{
 let count=0;
 for(let x=-144;x<=144;x+=2.5)for(let z=-54;z<=80;z+=2.5)for(const r of [0,.65,2.2,9,17]){
  const expected=x<bounds.minX+r||x>bounds.maxX-r||z<bounds.minZ+r||z>bounds.maxZ-r||buildings.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.depth/2+r);
  assert.equal(blocked(x,z,r),expected);count++;
 }
 assert.equal(count,31320);
 assert(blocked(NaN,0));assert(blocked(0,NaN));assert(blocked(0,0,-1));assert(blocked(0,0,Infinity));assert.equal(districtAt(0,60).id,'community');
});
test('Roads avoid buildings and free parcels; parcels never overlap',()=>{
 assert.equal(freeParcels().length,3);
 for(const p of freeParcels()){const w=p.rect[2]-p.rect[0]-2,d=p.rect[3]-p.rect[1]-2;assert(w>=6&&d>=6);assert(validateArchitectPlacement({parcelId:p.id,width:6,depth:6},parcels).ok);assert.equal(districtAt((p.rect[0]+p.rect[2])/2,(p.rect[1]+p.rect[3])/2).id,'community');}
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const a=road.path[i-1],b=road.path[i],h=road.width/2;assert(a[0]===b[0]||a[1]===b[1]);
  const rr=[Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h];
  for(const building of buildings)assert(!overlaps(rr,footprint(building)),road.id+' '+building.id);
  for(const p of freeParcels())assert(!overlaps(rr,p.rect),road.id+' '+p.id);
 }
 for(let i=0;i<parcels.length;i++)for(let j=i+1;j<parcels.length;j++)assert(!overlaps(parcels[i].rect,parcels[j].rect));
});
test('All three community entrances have valid foot and car routes',()=>{
 assert.equal(communityBuildings().length,3);
 for(const b of communityBuildings())for(const vehicle of [false,true]){
  const path=findRoute({x:vehicle?5:0,z:0},b.door,vehicle);assert(path.length>1,b.id);
  for(let i=1;i<path.length;i++)assert(segmentClear(path[i-1],path[i],vehicle?CAR_RADIUS:.75));
 }
});
test('60 architecture variants are finite and distinct; pricing and placement fail closed',()=>{
 let count=0;
 for(const width of [6,10,28])for(const materials of ['ceramic','brushed-metal','wood','concrete','glass'])for(const style of ['contemporary','classic','brutalist','organic']){
  const p=buildArchitectPreview({width,materials,style});assert(p.positions.length>0&&p.positions.length===p.colors.length&&p.positions.length%9===0);assert(p.positions.every(Number.isFinite));assert(p.colors.every(x=>Number.isFinite(x)&&x>=0&&x<=1));count++;
 }
 assert.equal(count,60);
 assert.notDeepEqual(buildArchitectPreview({materials:'wood'}).colors,buildArchitectPreview({materials:'glass'}).colors);
 assert.notDeepEqual(buildArchitectPreview({style:'classic'}).positions,buildArchitectPreview({style:'brutalist'}).positions);
 const ok=validateArchitectPlacement({parcelId:'parcel-free-1',width:8,depth:8},parcels);
 assert(ok.ok&&!ok.publicationAuthorized);
 assert(!validateArchitectPlacement({parcelId:'parcel-free-1',width:28,depth:8},parcels).ok);
 assert(!validateArchitectPlacement({parcelId:'unknown'},parcels).ok);
 assert(!validateArchitectPlacement({parcelId:'parcel-museum'},parcels).ok);
 const q=estimateGenerationCost({});assert.equal(q.estimatedCostUsd,null);assert.equal(q.maxCapUsd,null);assert.equal(q.localCostUsd,0);assert(!q.liveBilling&&!q.billingAuthorized);
});
