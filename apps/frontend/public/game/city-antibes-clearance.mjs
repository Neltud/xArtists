// Conservative scenery audit against exact authored city formulas and the
// existing Water Memory pack. No terrain generation or source edits.
import {ANTIBES_TRANSITION} from './city-antibes-transition.mjs';
import {secretPathSite,secretPathCenter} from './city-secret-path.mjs';
const eps=1e-8;
export function intersectsRect(a,b,pad=0){return a[0]-pad<b[2]&&a[2]+pad>b[0]&&a[1]-pad<b[3]&&a[3]+pad>b[1];}
export function segmentIntersectsRect(a,b,r,pad=0){
 let lo=0,hi=1;
 for(const [k,min,max] of [['x',r[0]-pad,r[2]+pad],['z',r[1]-pad,r[3]+pad]]){
  const d=b[k]-a[k];if(Math.abs(d)<eps){if(a[k]<min||a[k]>max)return false;continue;}
  let x=(min-a[k])/d,y=(max-a[k])/d;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return false;
 }
 return true;
}
export function legacySceneryBounds(bounds){
 const out=[];
 // Original city.mjs north skyline; conservative bounds include all
 // house wings, roof projections and glass detail, not just core boxes.
 for(let i=0;i<32;i++){
  const side=-1,seed=(i*73+19+(side+1)*31)%101,x=bounds.minX-42+i*12+Math.sin(i*2.39+side)*3.2;
  const z=bounds.minZ-(22+seed%19+12*Math.sin(i*.47)**2),w=4.8+seed%6,d=5.2+(seed*3)%7,q=Math.max(w,d)/2+.2;
  out.push({id:'north-skyline-'+i,rect:[x-w*.65,z-q,x+w*.65,z+q]});
 }
 // Original west grove: bound includes the irregular rounded leaf bough.
 for(let i=0;i<22;i++){
  const x=bounds.minX-(10+5*Math.sin(i*.87)**2),z=bounds.minZ-15+i*8.8+Math.sin(i*1.73)*2.8;
  out.push({id:'west-grove-'+i,rect:[x-3,z-3,x+3,z+3]});
 }
 for(let i=0;i<5;i++){
  const x=bounds.minX-(27+i%2*13),z=-58+i*33;
  out.push({id:'eco-skyline-west-'+i,rect:[x-6,z-6,x+6,z+6]});
 }
 // Original naturalLandscape hills start here. Sky shell and flat
 // distant ground are backdrop/support surfaces, not solid obstacles.
 out.push({id:'north-hills',rect:[bounds.minX-82,bounds.minZ-65-108,bounds.maxX+82,bounds.minZ-65]});
 const moonX=secretPathSite.endX-30,moonZ=secretPathCenter(secretPathSite.endX)-3;
 out.push({id:'secret-path-moon',rect:[moonX-.01,moonZ-3.9,moonX+.01,moonZ+3.9]});
 return out;
}
// Exact quantized source groups transformed as appendWaterMemoryModel.
// Reads only existing local source data; no export/bake/fetch.
export function waterMemorySourceBounds(groups){
 return groups.map(g=>{
  const data=Uint8Array.from(atob(g.positions),c=>c.charCodeAt(0)),p=new Int16Array(data.buffer);
  if(p.length!==g.vertices*3)throw Error('Water Memory source length');
  const mountain=g.background&&g.name!=='Full moon',sx=mountain?1.15*.62:1.15;
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(let i=0;i<p.length;i+=3){const x=-200-p[i+1]/200-(g.background?100:0),z=-76-p[i]/200*sx;minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);}
  return {id:'water-memory:'+g.name,rect:[minX,minZ,maxX,maxZ],vertices:g.vertices,triangles:g.triangles,background:!!g.background};
 });
}
export function auditAntibesClearance(territoryRect,bounds,waterGroups,protectedZones=[]){
 const zones=[...legacySceneryBounds(bounds),...waterMemorySourceBounds(waterGroups),...protectedZones],collisions=[];
 for(const o of zones){
  if(intersectsRect(territoryRect,o.rect,.65))collisions.push({zone:o.id,kind:'site'});
  for(let i=1;i<ANTIBES_TRANSITION.points.length;i++)if(segmentIntersectsRect(ANTIBES_TRANSITION.points[i-1],ANTIBES_TRANSITION.points[i],o.rect,ANTIBES_TRANSITION.halfWidth+.5))collisions.push({zone:o.id,kind:'transition',segment:i});
 }
 return Object.freeze({ok:collisions.length===0,zonesChecked:zones.length,collisions:Object.freeze(collisions),waterMeshGroups:waterGroups.length});
}
