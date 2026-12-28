import {artDirection,blendArt,BESPOKE_EXTERIORS} from './city-place-art-direction.mjs';
// Original heritage vocabulary, no external art or assets. All ornaments stay
// inside the established facade envelope or within a shallow rear-wall margin.
import {materialColor} from './city-luxury.mjs';
const hash=id=>[...id].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
const baroque=new Set(['museum','auction','venues','dao','legal','hatom','collective-gallery','tip','liquidity']);
const antique=new Set(['rwa','wallet','history','world-rights','identity','staking','editions','maison','guide','civic-hall','tro']);
export function heritageProfile(id){
 const seed=hash(id),style=baroque.has(id)?'baroque':antique.has(id)?'antique':'classical',variant=seed%5;
 const stone=style==='baroque'?[.86,.75,.59]:style==='antique'?[.70,.57,.44]:[.86,.81,.69],accent=style==='baroque'?[.79,.58,.29]:style==='antique'?[.57,.38,.24]:[.67,.59,.44];
 const a=artDirection(id),custom=a&&!BESPOKE_EXTERIORS.includes(id);
 return {style,variant,stone:custom?blendArt(stone,a.stone,.35):stone,accent:custom?blendArt(accent,a.trim,.46):accent,ornament:custom?a.ornament:1};
}
const triangles=g=>g.parts.reduce((n,p)=>n+p.i.length/3,0);
// Entablatures, shaped pediments, voussoirs and ornamented capitals. Use low
// tessellation and keep the high-rise variants economical for mobile.
export function addHeritageFacade(g,b){
 const {style,variant,ornament}=heritageProfile(b.id),w=b.w,d=b.depth,h=b.height,front=d/2-.095;
 const round=['arena','globe','observatory','fountain','parliament'].includes(b.shape),z=round?d*.448:front;
 const budget=Math.min(208,2498-triangles(g)),start=triangles(g);
 const can=n=>triangles(g)-start+n<=budget;
 const box=(...args)=>{if(can(12))g.box(...args)},face=(...args)=>{if(can(args[1].length-2))g.face(...args)};
 const roof=h*.72,y=round?3.12:Math.max(3.55,Math.min(5.15,roof-1.42)),span=Math.min(w*(round?.58:.76),round?5.0:7.8)*ornament,r=span/2;
 // A layered projecting beam above the portal, never across the walkable opening.
 box(0,0,y+.19,z,span,.13,.12);box(1,0,y+.32,z+.006,span+.18,.075,.105);
 const apex=y+.98+(variant*.09),end=y+.40;
 if(style==='classical'){
  // Triangular pediment with inset stone tympanum and raking cornices.
  face(0,[[-r,end,z],[r,end,z],[0,apex,z]]);
  for(const s of [-1,1])face(1,[[s*r,end,z+.02],[0,apex,z+.02],[0,apex-.11,z+.02],[s*(r-.20),end,z+.02]]);
  box(2,0,end+.06,z+.012,.14,.23,.08);
 }else if(style==='baroque'){
  // Broken curvilinear arch: alternating convex/concave profiles with keystone.
  for(let i=0;i<10;i++){
   const t=i/10,u=(i+1)/10,pt=(a,dy)=>[(a-.5)*span,end+Math.sin(Math.PI*a)*(.64+variant*.06)+Math.sin(3*Math.PI*a)*.095+dy,z+.014];
   face(1,[pt(t,0),pt(u,0),pt(u,-.11),pt(t,-.11)]);
  }
  box(2,0,end+.26,z+.018,.25,.29,.085);
  for(const s of [-1,1])if(can(18))g.frustum(1,s*r*.78,end-.015,z-.012,.16,.22,.11,6,.034,.027);
 }else{
  // Old masonry lintel with individual wedge-shaped radial stone blocks.
  for(let i=0;i<9;i++){
   const a=(i+.05)*Math.PI/9,c=(i+.95)*Math.PI/9,P=(t,R)=>[Math.cos(t)*R,end+Math.sin(t)*R*.28,z+.017];
   face(i%2?0:1,[P(a,r),P(c,r),P(c,r-.16),P(a,r-.16)]);
  }
  box(1,0,end+r*.28-.04,z+.025,.30,.15,.07);
 }
 // Two sets of tapered pilasters, plinths, capital moldings and dentils in
 // the coherent frontal order; avoid tall research towers' tight budget.
 if(!round){
  for(const s of [-1,1]){
   const x=s*Math.min(w*.415,r+.23),top=y+.17;
   box(0,x,.38,z,.48,.18,.15);box(0,x,.56,z,.31,top-.56,.14);
   box(1,x,top-.12,z,.48,.14,.14);box(2,x,top+.025,z,.55,.09,.13);
  }
 }
 for(let i=0;i<5+variant&&can(12);i++)box(1,(i-(4+variant)/2)*span/(5+variant),y+.12,z+.015,.10,.045,.085);
 return triangles(g)-start;
}
// Wall bays work along a convex polygon segment, including suites with curved
// rear walls. The molding projects at most 12 cm into the existing wall margin.
export function addHeritageWallBay(m,room,a,b,material=materialColor){
 const {style,variant,stone,accent,ornament}=heritageProfile(room.id),H=room.height;
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.4)return;
 const pale=material(stone,'limestone'),gold=material(accent,style==='baroque'?'metal':'limestone'),shade=material(stone.map(v=>v*.59),'stone');
 const at=(u,y,o=.075)=>[a[0]+dx*u-dz/L*o,y,a[1]+dz*u+dx/L*o];
 const panel=(u0,u1,y0,y1,c,o=.075)=>m.quad(at(u0,y0,o),at(u1,y0,o),at(u1,y1,o),at(u0,y1,o),c);
 // Molded frieze, recessed horizontal courses and a fine gilded reveal.
 const cornice=H-.26;panel(0,1,cornice-.14,cornice-.055,pale,.103);panel(0,1,cornice-.052,cornice,gold,.12);panel(0,1,.25,.31,pale,.12);
 if(L<1.10)return;
 // Larger stadium foyer uses ten wider architectural bays rather than repetitive small reliefs.
 const N=Math.max(1,Math.min(room.id==='venues'&&room.zone==='hall'?10:Infinity,Math.floor(L/2.5)));
 for(let j=0;j<N;j++){
  const u=(j+.5)/N,half=.35/N*ornament,y1=Math.min(H-.70,3.0),y0=Math.min(y1-.55,1.22),du=Math.min(.09,.11/L);
  // Framed recessed panel with stylized stone-carved arch/medallion.
  panel(u-half,u+half,y0,y1,shade,.078);
  panel(u-half,u-half+du,y0,y1,pale,.111);panel(u+half-du,u+half,y0,y1,pale,.111);
  panel(u-half,u+half,y0,y0+.065,gold,.112);
  const archY=y1-.24,r=half*.91,archH=style==='baroque'?.33:style==='antique'?.24:.16;
  if(style==='classical'){
   m.tri(at(u-r,y1-.16,.112),at(u+r,y1-.16,.112),at(u,y1+.045,.112),pale);
  }else for(let i=0;i<8;i++){
   const t=i*Math.PI/8,v=(i+1)*Math.PI/8,P=(q,k)=>at(u+r*Math.cos(q)*k,archY+archH*Math.sin(q)*k,.115);
   m.quad(P(t,1),P(v,1),P(v,.72),P(t,.72),i%2?pale:gold);
  }
  // Distinct inset medallion diamond/glass highlights, centered and flush.
  const y=(y0+y1)/2,dr=Math.min(.085,half*.33),rh=(.12+variant*.018)*ornament;
  m.quad(at(u,y+rh,.12),at(u+dr,y,.12),at(u,y-rh,.12),at(u-dr,y,.12),gold);
 }
}
