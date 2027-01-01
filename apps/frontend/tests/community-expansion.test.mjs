import {civicLandmarks} from '../public/game/city-civic-landmarks.mjs';
import {entranceObstacles} from '../public/game/city-entrance-layout.mjs';
import {streetGatherings} from '../public/game/city-street-gatherings.mjs';
import {shoppingSites} from '../public/game/city-shopping.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,bounds,roads,parcels,blocked,blockedVehicle,gardenSites,gardenShops,exhibitionSites,districtAt,freeParcels,communityBuildings} from '../public/game/city-map.mjs';
import {findRoute,segmentClear,CAR_RADIUS} from '../public/game/city-motion.mjs';
import {buildArchitectPreview,validateArchitectPlacement,estimateGenerationCost} from '../public/game/ai-architect.mjs';

const overlaps=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
const footprint=b=>[b.x-b.w/2,b.z-b.depth/2,b.x+b.w/2,b.z+b.depth/2];
// Independent direct garden reference: physical fixtures and pedestrian-only zones.
function gardenReference(x,z,r){
 return gardenSites.some(g=>{
  if(Math.abs(x-g.x)>g.w/2+r||Math.abs(z-g.z)>g.depth/2+r)return false;
  const circle=(cx,cz,rad)=>(x-cx)**2+(z-cz)**2<(rad+r)**2;
  const kiosk=gardenShops.some(s=>s.id===g.id&&Math.abs(x-s.kiosk.x)<.94+r&&Math.abs(z-s.kiosk.z)<.43+r);
  const fixtures=[-1,1].flatMap(s=>[-3.6,3.6].flatMap(dz=>[[g.x+s*5.8,g.z+dz,.66],[g.x+s*7.2,g.z+dz,.23]]));
  return r>=2.2||circle(g.x,g.z,2.4)||kiosk||fixtures.some(([cx,cz,rad])=>circle(cx,cz,rad));
 });
}
// The heraldic relief has a physical 1.35 × 0.25 m pedestal, centred at
// (114.5, 82.55), in the existing Silver Moon terrace geometry.
const crestReference=(x,z,r)=>Math.abs(x-114.5)<.675+r&&Math.abs(z-82.55)<.125+r;
// Independent reference to the three circular sculpture plinths.
const artReference=(x,z,r)=>[-36,-24,-12].some(cx=>(x-cx)**2+(z+98)**2<(2.1+r)**2);
const parkReference=(x,z,r)=>x>-42-r&&x<-6+r&&z>-102-r&&z<-92+r;
// Separating-axis test between a road ribbon and a rectangular footprint.
function roadOverlap(a,b,h,rect){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
 if(!l)return false;
 const ux=dx/l,uz=dz/l,nx=-uz,nz=ux;
 const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
 const rx=(rect[0]+rect[2])/2,rz=(rect[1]+rect[3])/2,hw=(rect[2]-rect[0])/2,hd=(rect[3]-rect[1])/2;
 return [[1,0],[0,1],[ux,uz],[nx,nz]].every(([x,z])=>
  Math.abs((cx-rx)*x+(cz-rz)*z)<l/2*Math.abs(ux*x+uz*z)+h*Math.abs(nx*x+nz*z)+hw*Math.abs(x)+hd*Math.abs(z));
}
function capOverlap(p,h,rect){
 const x=Math.max(rect[0],Math.min(rect[2],p[0])),z=Math.max(rect[1],Math.min(rect[3],p[1]));
 return Math.hypot(x-p[0],z-p[1])<h;
}
// Independent authored Librairie Horizon forecourt bench geometry, not derived
// from shoppingBlocked/bookshopForecourt. Preserve all original oracle terms.
const bookBenchReference=(x,z,r)=>[[-119.45,76.95],[-110.55,76.95]].some(([cx,cz])=>Math.abs(x-cx)<1.85/2+r&&Math.abs(z-cz)<.66/2+r);
test('bookshop exterior benches are solid while the physical entrance corridor remains clear',()=>{
 for(const [x,z] of [[-119.45,76.95],[-110.55,76.95]])assert(blocked(x,z,.65));
 for(let z=74.75;z<=78.15;z+=.1)assert(!blocked(-115,z,.65),'clear entrance '+z);
});
test('Community expansion collision grid agrees with direct bounds and footprints',()=>{
 let count=0;
 for(let x=-144;x<=144;x+=2.5)for(let z=-54;z<=80;z+=2.5)for(const r of [0,.65,2.2,9,17]){
  const expected=x<bounds.minX+r||x>bounds.maxX-r||z<bounds.minZ+r||z>bounds.maxZ-r||gardenReference(x,z,r)||streetGatherings.some(p=>Math.hypot(x-p.x,z-p.z)<1.04+r)||exhibitionSites.some(p=>(x-p.x)**2+(z-p.z)**2<(1.5+r)**2)||[...buildings,...shoppingSites,...civicLandmarks].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.depth/2+r)||buildings.some(b=>entranceObstacles(b).some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r));
  assert.equal(blocked(x,z,r),expected||artReference(x,z,r)||crestReference(x,z,r)||bookBenchReference(x,z,r),`collision oracle x=${x} z=${z} r=${r}`);count++;
 }
 assert.equal(count,31320);
 assert(blocked(NaN,0));assert(blocked(0,NaN));assert(blocked(0,0,-1));assert(blocked(0,0,Infinity));assert.equal(districtAt(0,60).id,'community');
});
test('Silver Moon crest pedestal is solid, while its adjacent terrace remains walkable',()=>{
 let count=0;
 for(let x=112;x<=117;x+=.25)for(let z=80;z<=85;z+=.25)for(const r of [0,.65]){
  assert.equal(blocked(x,z,r),crestReference(x,z,r),`crest x=${x} z=${z} r=${r}`);count++;
 }
 assert.equal(count,882);
 assert.equal(blocked(114.5,82.55,.65),true);
 assert.equal(blocked(109,82.55,.65),false);
});
test('North garden sculptures agree with separate independent collision oracle',()=>{
 let count=0;
 for(let x=-46;x<=-5;x+=.5)for(let z=-103;z<=-94;z+=.5)for(const r of [0,.65,2.2]){
  const expected=artReference(x,z,r);assert.equal(blocked(x,z,r),expected,[x,z,r].join(','));
  assert.equal(blockedVehicle(x,z,r),expected||parkReference(x,z,r),[x,z,r].join(','));count++;
 }
 assert.equal(count,4731);
});
test('Roads avoid buildings and free parcels; parcels never overlap',()=>{
 assert.equal(freeParcels().length,3);
 for(const p of freeParcels()){const w=p.rect[2]-p.rect[0]-2,d=p.rect[3]-p.rect[1]-2;assert(w>=6&&d>=6);assert(validateArchitectPlacement({parcelId:p.id,width:6,depth:6},parcels).ok);assert.equal(districtAt((p.rect[0]+p.rect[2])/2,(p.rect[1]+p.rect[3])/2).id,'community');}
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const a=road.path[i-1],b=road.path[i],h=road.width/2;
  const intersects=rect=>roadOverlap(a,b,h,rect)||capOverlap(a,h,rect)||capOverlap(b,h,rect);
  for(const building of [...buildings,...civicLandmarks])assert(!intersects(footprint(building)),road.id+' '+building.id);
  for(const p of freeParcels())assert(!intersects(p.rect),road.id+' '+p.id);
  assert(!intersects([-42,-102,-6,-92]),road.id+' jardin des formes');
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
