import {artDirection,blendArt} from './city-place-art-direction.mjs';
import {marketplaceHall,marketplaceLightFixtures,addMarketplaceHallVault,marketplaceVaultHeight} from './city-marketplace-hall.mjs';
import {addAssemblyDome} from './city-parliament-chamber.mjs';
// Original, deterministic architectural finishes. These surfaces are render-only:
// existing room polygons, collision, station points and door coordinates are unchanged.
import {materialColor} from './city-luxury.mjs';
import {formContains} from './city-room-forms.mjs';
const seedOf=s=>[...s].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261);
const palette={
 explore:{floor:[.67,.61,.53],slab:'marble',ceiling:[.78,.72,.63],relief:'limestone',trim:[.66,.47,.25],lamp:[.96,.79,.51]},
 create:{floor:[.49,.38,.28],slab:'wood',ceiling:[.69,.67,.61],relief:'wood',trim:[.42,.34,.26],lamp:[.82,.91,1]},
 intelligence:{floor:[.34,.38,.43],slab:'stone',ceiling:[.36,.41,.49],relief:'metal',trim:[.45,.54,.62],lamp:[.61,.86,.99]},
 finance:{floor:[.54,.48,.42],slab:'marble',ceiling:[.72,.64,.53],relief:'limestone',trim:[.68,.49,.26],lamp:[.97,.83,.62]},
 workspace:{floor:[.51,.40,.30],slab:'wood',ceiling:[.70,.70,.60],relief:'wood',trim:[.52,.40,.25],lamp:[.94,.88,.69]},
 community:{floor:[.57,.51,.43],slab:'limestone',ceiling:[.73,.69,.60],relief:'wood',trim:[.64,.52,.33],lamp:[.97,.83,.63]}
};
const valid=r=>r&&[r.width,r.depth,r.height].every(Number.isFinite)&&r.width>3&&r.depth>3&&r.height>2.65;
const authoredFloor=r=>!!(r.archiveScene||r.materialScene||r.libraryScene||r.mallScene||r.id==='recovery-clinic');
export const usesNewFloorFinish=r=>valid(r)&&!authoredFloor(r);
const authoredCeiling=r=>!!(r.archiveScene||r.id==='recovery-clinic');
const shade=(v,k)=>v.map(n=>Math.max(0,Math.min(1,n*k)));
const M=materialColor;
const at=(x,z,y)=>[x,y,z];
function floorQuad(m,x0,x1,z0,z1,y,c){m.quad(at(x0,z0,y),at(x0,z1,y),at(x1,z1,y),at(x1,z0,y),c)}
function ceilingQuad(m,x0,x1,z0,z1,y,c){m.quad(at(x0,z0,y),at(x1,z0,y),at(x1,z1,y),at(x0,z1,y),c)}
function inside(room,x,z,r=.02){
 return Math.abs(x)<=room.width/2-r&&Math.abs(z)<=room.depth/2-r&&(!room.form||room.retail||room.architecture||formContains(room.form,x,z,r));
}
const fits=(r,x0,x1,z0,z1,clearance=.02)=>[[x0,z0],[x0,z1],[x1,z0],[x1,z1]].every(([x,z])=>inside(r,x,z,clearance));
// Clip a convex floor tile against the exact authored room polygon, keeping
// the existing 2mm wall reveal. Whole-corner rejection used to omit a full
// 1–3m slab when only a tiny corner crossed a curved wall.
function clippedTile(room,x0,x1,z0,z1,clearance=.002){
 let poly=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
 if(!room.form||room.retail||room.architecture)return poly;
 const boundary=room.form.points;
 for(let i=0;i<boundary.length&&poly.length;i++){
  const a=boundary[i],b=boundary[(i+1)%boundary.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  if(l<1e-8)continue;
  const d=p=>dx*(p[1]-a[1])-dz*(p[0]-a[0])-clearance*l;
  const next=[];let prev=poly.at(-1),pd=d(prev);
  for(const cur of poly){const cd=d(cur),pi=pd>=0,ci=cd>=0;
   if(pi!==ci){const t=pd/(pd-cd);next.push([prev[0]+(cur[0]-prev[0])*t,prev[1]+(cur[1]-prev[1])*t]);}
   if(ci)next.push(cur);prev=cur;pd=cd;
  }
  poly=next;
 }
 // Drop duplicate/collinear corners introduced by tangency; a clipped tile
 // remains convex, so fan quads are non-overlapping and preserve upward normals.
 poly=poly.filter((v,i)=>{const a=poly[(i+poly.length-1)%poly.length];return Math.hypot(v[0]-a[0],v[1]-a[1])>1e-8;});
 let changed=true;while(changed&&poly.length>3){changed=false;for(let i=0;i<poly.length;i++){const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length],cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(cross)<1e-9){poly.splice(i,1);changed=true;break;}}}
 const twiceArea=Math.abs(poly.reduce((n,a,i)=>{const b=poly[(i+1)%poly.length];return n+a[0]*b[1]-a[1]*b[0];},0));
 return poly.length>=3&&twiceArea>1e-6?poly:[];
}
function floorPolygon(m,poly,y,c){
 const v=poly.map(([x,z])=>at(x,z,y));let i=1;
 for(;i+2<v.length;i+=2)m.quad(v[0],v[i],v[i+1],v[i+2],c);
 if(i+1<v.length)m.tri(v[0],v[i],v[i+1],c);
}

export function interiorFinishProfile(room,building){
 const s=seedOf((room.id||building.id)+':'+(room.zone||'hall'));
 const base=palette[building.group]||palette.workspace,a=artDirection(building.id);
 const preserve=room.archiveScene||room.libraryScene||room.materialScene||room.mallScene||room.assemblyDome||room.architecture==='museum-corridor'||room.architecture==='museum-gallery'||room.lunarScene;
 const p=a&&!preserve?{...base,floor:blendArt(base.floor,a.stone,.38),ceiling:blendArt(base.ceiling,a.stone,.23),trim:blendArt(base.trim,a.trim,.55),lamp:blendArt(base.lamp,a.lamp,.72)}:base;
 const floorKind=room.form?.material==='wood'?'wood':p.slab;
 const ceilingKind=room.form?.material==='metal'?'metal':p.relief;
 const museumHall=room.architecture==='museum-corridor';
 if(marketplaceHall(room))return {seed:s,...p,floor:[.72,.68,.59],floorKind:'marble',ceiling:[.85,.80,.71],ceilingKind:'limestone',variant:s%4,tone:1};
 return {seed:s,...p,...(museumHall?{floor:[.76,.70,.60],ceiling:[.88,.83,.74]}:{}),floorKind:museumHall?'limestone':floorKind,ceilingKind,variant:s%4,tone:.94+(s%13)*.009};
}
// Bounded individually toned slabs/planks. The thin grout is real negative
// spacing; no raised mesh or collision, and existing guide inlays stay above.
export function addInteriorFloorFinish(m,room,b){
 if(!usesNewFloorFinish(room))return 0;
 const p=interiorFinishProfile(room,b),w=room.width,d=room.depth,wood=p.floorKind==='wood';
 // Curved edge fragments can require two primitives. Reserve one column
 // on large shaped plans so the original 162-face/room ceiling still holds.
 const shaped=!!(room.form&&!room.retail&&!room.architecture),nx=Math.min(wood||shaped?13:14,Math.max(3,Math.round(w/(wood?.85:1.75)))),nz=Math.min(11,Math.max(3,Math.round(d/(wood?2.45:1.8))));
 const dx=w/nx,dz=d/nz,margin=wood?.0035:.006,base=M(shade(p.floor,.76),p.floorKind);
 let count=0;
 // Subtle full floor border remains the original base surface. Fine variation
 // belongs to the individual slabs, not bright checkerboard colour changes.
 for(let j=0;j<nz;j++)for(let i=wood&&j%2?-1:0;i<nx;i++){
  // Clip the first half plank on alternating rows, so no naked strip remains.
  const stagger=wood&&(j%2)?dx*.5:0,left=-w/2+i*dx+stagger;
  const x0=Math.max(-w/2+margin,left+margin),x1=Math.min(w/2-margin,left+dx-margin),z0=-d/2+j*dz+margin,z1=Math.min(d/2-margin,z0+dz-2*margin);
  if(x1-x0<.08)continue;
  const clipped=clippedTile(room,x0,x1,z0,z1);if(!clipped.length)continue;
  const h=seedOf(p.seed+':'+i+':'+j),tone=p.tone*(.94+(h%15)*.009),c=M(shade(p.floor,tone),p.floorKind);
  floorPolygon(m,clipped,.0025,c);count++;
  // Longitudinal brass/stone reveal inside alternating rows; only in
  // broad slabs, never in the door threshold or along playable objects.
  if(!wood&&i===Math.floor(nx/2)&&j%3===0&&x1-x0>.5&&z1-z0>.5&&fits(room,x0+.08,x0+.11,z0+.1,z1-.1,.002))floorQuad(m,x0+.08,x0+.11,z0+.1,z1-.1,.0032,base);
 }
 return count;
}
// Render a complete underside as an independent buffer. Roof is never
// shown when the actual camera sits above/outside a room or in overview.
export function ceilingVisible(room,eye,{wide=false,stair=false,inspection=false}={}){
 return valid(room)&&!authoredCeiling(room)&&!wide&&!stair&&!inspection&&Array.isArray(eye)&&eye.length===3&&eye.every(Number.isFinite)&&eye[1]>=.7&&eye[1]<room.height-.19&&(!marketplaceHall(room)||eye[1]<marketplaceVaultHeight(room,eye[0])-.10)&&inside(room,eye[0],eye[2],.14);
}
// One plan drives coffer geometry and the actual local lighting rig.
export function ceilingPanels(room,b){
 if(!valid(room)||authoredCeiling(room)||room.libraryScene||room.mallScene||marketplaceHall(room))return [];
 const p=interiorFinishProfile(room,b),w=room.width,d=room.depth;
 const nx=Math.min(5,Math.max(2,Math.round(w/4))),nz=Math.min(6,Math.max(2,Math.round(d/4)));
 const dx=w*.77/nx,dz=d*.77/nz,x0=-w*.385,z0=-d*.385,list=[];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=x0+i*dx+.15,bx=x0+(i+1)*dx-.15,c=z0+j*dz+.15,e=z0+(j+1)*dz-.15;
  if(!fits(room,a,bx,c,e))continue;
  const rim=Math.min(.13,(bx-a)*.10,(e-c)*.10);
  list.push({a,bx,c,e,rim,lit:(i+j+p.variant)%2===0,mx:(a+bx)/2,mz:(c+e)/2});
 }
 return list;
}
export function ceilingLightFixtures(room,b){
 if(!valid(room)||authoredCeiling(room)||room.libraryScene||room.mallScene)return [];
 if(room.assemblyDome)return [{x:0,y:room.height-.21,z:-.7,power:1.55,kind:'oculus'}];
 if(marketplaceHall(room))return marketplaceLightFixtures(room);
 const p=interiorFinishProfile(room,b),cool=p.lamp[2]>p.lamp[0]+.10;
 const power=Math.min(3.0,1.4+(room.height-4.2)*.34)*(cool?-1:1);
 return ceilingPanels(room,b).filter(q=>q.lit).map(q=>({x:q.mx,y:room.height-.29,z:q.mz,power,kind:'coffer'}));
}
export function addInteriorCeiling(m,room,b){
 if(!valid(room)||authoredCeiling(room)||room.libraryScene||room.mallScene)return 0;
 if(room.assemblyDome)return addAssemblyDome(m,room);
 if(addMarketplaceHallVault(m,room))return marketplaceLightFixtures(room).length;
 const p=interiorFinishProfile(room,b),H=room.height,w=room.width,d=room.depth;
 const points=room.form&&!room.retail&&!room.architecture?room.form.points:[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
 const base=M(shade(p.ceiling,p.tone),'plaster'),trim=M(p.trim,'metal'),relief=M(shade(p.ceiling,.78),p.ceilingKind),inset=M(shade(p.ceiling,.94),p.ceilingKind),lamp=M(p.lamp,'light');
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  m.tri([0,H,0],at(a[0],a[1],H),at(b[0],b[1],H),base);
  // Nested coffer perimeter: all points follow the actual room polygon.
  for(const [outer,inner,y,c] of [[.98,.93,H-.045,relief],[.93,.915,H-.075,trim],[.915,.88,H-.092,inset]]){
   m.quad(at(a[0]*outer,a[1]*outer,y),at(b[0]*outer,b[1]*outer,y),at(b[0]*inner,b[1]*inner,y),at(a[0]*inner,a[1]*inner,y),c);
  }
 }
 const panels=ceilingPanels(room,b);
 for(const {a,bx,c,e,rim,lit,mx,mz} of panels){
  ceilingQuad(m,a,bx,c,e,H-.065,relief);
  ceilingQuad(m,a+rim,bx-rim,c+rim,e-rim,H-.089,inset);
  // Metal reveals border each coffer, with alternating slender downlights.
  ceilingQuad(m,a+rim,bx-rim,c+rim,c+rim+.035,H-.108,trim);
  ceilingQuad(m,a+rim,bx-rim,e-rim-.035,e-rim,H-.108,trim);
  if(lit){
   if(p.variant%2)ceilingQuad(m,mx-.045,mx+.045,mz-(e-c)*.28,mz+(e-c)*.28,H-.117,lamp);
   else ceilingQuad(m,mx-(bx-a)*.27,mx+(bx-a)*.27,mz-.045,mz+.045,H-.117,lamp);
  }
 }
 return panels.length;
}
