// A budgeted, entirely three-dimensional original game adaptation of Antibes.
// Local layout is shared with collision and height queries; no image geometry,
// no copied architecture. Apply an explicit registered world transform only
// after checking site overlap. Furniture outside walking surfaces only.
import {ANTIBES, ANTIBES_STAIR_START, ANTIBES_STAIR_END, ANTIBES_STEP_COUNT, ANTIBES_STEP_RUN, ANTIBES_RISER, ANTIBES_RISE, antibesGroundAt, antibesTransform} from './city-antibes.mjs';
import {materialColor} from './city-luxury.mjs';
import {addAntibesArtworkFrame} from './city-antibes-artwork.mjs';
import {addPromenadeLocal} from './city-antibes-promenade.mjs';
const M=materialColor, stone=M([.69,.61,.49],'stone'), pale=M([.81,.75,.64],'stone'), trim=M([.91,.82,.68],'stone'), dark=M([.35,.30,.23],'stone'), road=M([.59,.55,.49],'paving'), joint=M([.33,.32,.28],'stone'), iron=M([.19,.20,.19],'metal'), bronze=M([.43,.30,.16],'metal'), glass=M([.83,.65,.38],'light'), roof=M([.51,.25,.16],'stone'), blue=M([.29,.41,.42],'wood');
const f=(i,j)=>((Math.imul(i+31,73856093)^Math.imul(j+71,19349663))>>>0)%17/16;
const tint=(v,s)=>M([v[0]*s,v[1]*s,v[2]*s],'stone');
// Correct orientation for the production mesh API. The box helper creates
// side & top surfaces with a bottom Y, not centre Y.
function horizontal(m,x0,z0,x1,z1,y,c){m.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c)}
function slab(m,x0,z0,x1,z1,y,c=road,bottom=Math.min(y-.09,-.03)){
 const midX=(x0+x1)/2,midZ=(z0+z1)/2;
 m.box(midX,bottom,midZ,x1-x0,y-bottom,z1-z0,c);
}
function paved(m,x0,z0,x1,z1,yAt,seed=0,grid=.8){
 // The slightly irregular paving is actual surface quads, tightly bounded;
 // mortar is a lower layer, not a second copy of the entire mesh.
 const nx=Math.ceil((x1-x0)/grid),nz=Math.ceil((z1-z0)/grid),w=(x1-x0)/nx,d=(z1-z0)/nz;
 if(!Number.isFinite(nx)||!Number.isFinite(nz)||nx<=0||nz<=0)return;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=x0+i*w+.014,b=x0+(i+1)*w-.014,c=z0+j*d+.014,e=z0+(j+1)*d-.014;
  if(b<=a||e<=c)continue;
  const color=M([.55+.10*f(i+seed,j),.51+.08*f(i+seed,j),.45+.07*f(i+seed,j)],'paving');
  m.quad([a,yAt(a,e)+.006,e],[b,yAt(b,e)+.006,e],[b,yAt(b,c)+.006,c],[a,yAt(a,c)+.006,c],color);
 }
}
function ramp(m,detail){
 const yl=z=>ANTIBES_RISE*(-z/48);const x0=5.2,x1=8.4,z0=-48,z1=0;
 m.quad([x0,yl(z1),z1],[x1,yl(z1),z1],[x1,yl(z0),z0],[x0,yl(z0),z0],joint);
 for(const x of [x0,x1])m.quad([x,-.03,z1],[x,-.03,z0],[x,yl(z0),z0],[x,yl(z1),z1],dark);
 if(detail)paved(m,x0,z0,x1,z1,(_,z)=>yl(z),88,.92);
 // Both edges are marked with actual continuous low masonry walls and
 // coping, always outside the radius-clear walking strip.
 for(const x of [x0-.18,x1+.18])for(let i=0;i<24;i++){
  const a=-i*2,b=a-2,y0=yl(a),y1=yl(b);
  m.quad([x-.12,y0,a],[x+.12,y0,a],[x+.12,y1,b],[x-.12,y1,b],pale);
  m.quad([x-.12,y0,a],[x-.12,y1,b],[x-.12,y1+.91,b],[x-.12,y0+.91,a],stone);
  m.quad([x+.12,y0,a],[x+.12,y1,b],[x+.12,y1+.91,b],[x+.12,y0+.91,a],pale);
  m.quad([x-.12,y0+.91,a],[x+.12,y0+.91,a],[x+.12,y1+.91,b],[x-.12,y1+.91,b],trim);
 }
}
function arch(m,z,base,span=3.4,spring=2.65,thick=.54,depth=.68,detail=true){
 const N=detail?20:12,r=span,outer=r+thick,cy=base+spring,front=z+depth/2,back=z-depth/2;
 for(const side of [-1,1]){
  const x=side*(r+thick/2);
  m.box(x,base,z,thick,spring,depth,stone);
  for(const yy of [base+.09,base+spring-.16])m.box(x,yy,z,thick+.12,.14,depth+.12,trim);
 }
 // Segmented solid ring: front, rear, true inner vault, top thickness.
 // The interior remains open at every angle and the leg inner edge is x=±3.4.
 for(let i=0;i<N;i++){
  const a=i*Math.PI/N,b=(i+1)*Math.PI/N;const pt=(rr,t,Z)=>[rr*Math.cos(t),cy+rr*Math.sin(t),Z];
  const c=tint(pale,.90+.12*f(i,Math.round(z))),inner=tint(stone,.83+.14*f(i,3));
  const af=pt(r,a,front),bf=pt(r,b,front),cf=pt(outer,b,front),df=pt(outer,a,front);
  const ab=pt(r,a,back),bb=pt(r,b,back),cb=pt(outer,b,back),db=pt(outer,a,back);
  m.quad(af,bf,cf,df,c);m.quad(db,cb,bb,ab,c);m.quad(af,ab,bb,bf,inner);m.quad(df,cf,cb,db,stone);
 }
 // Top bridge cornice / shallow spandrel wings leave the entire arch clear.
 const top=cy+outer;
 m.box(0,top-.04,z,2*outer+.22,.15,depth+.30,trim);
 for(const x of [-outer+.21,outer-.21])m.box(x,cy,z,.42,outer,.8,stone);
 m.box(0,top+.11,z,.58,.22,depth+.21,trim);
}
function pier(m,x,y,z,w=.44,h=3.6,d=.5){m.box(x,y,z,w,h,d,pale);m.box(x,y,z,w+.14,.12,d+.12,trim);m.box(x,y+h-.14,z,w+.14,.14,d+.12,trim)}
// Relief features of a façade face, independent of walkable opening. All
// niches are clearly blind stone/glass recesses, not fake interactive doors.
function niche(m,x,z,y,w,h,side){
 const xface=x+side*.012,r=w/2,cy=y+h-r,depth=.15;
 const floor=y+.08;
 m.quad([xface,floor,z-r],[xface,floor,z+r],[xface,cy,z+r],[xface,cy,z-r],dark);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12;const p=(R,t,X)=>[X,cy+R*Math.sin(t),z+R*Math.cos(t)];
  m.tri([xface,cy,z],p(r,a,xface),p(r,b,xface),dark);
  const r2=r+.17,X=x+side*depth;
  m.quad(p(r,a,X),p(r,b,X),p(r2,b,X),p(r2,a,X),trim);
  m.quad(p(r,a,xface),p(r,b,xface),p(r,b,X),p(r,a,X),pale);
 }
 for(const z0 of [z-r-.08,z+r+.08])m.box(x+side*depth*.45,floor,z0,.20,cy-floor,.17,pale);
 m.box(x+side*depth*.55,floor-.13,z,.25,.13,w+.28,trim);
}
function lamp(m,x,y,z,side){
 m.box(x+side*.09,y+.42,z,.28,.09,.08,iron);
 m.box(x+side*.27,y+.23,z,.07,.45,.07,iron);
 m.box(x+side*.27,y-.02,z,.34,.09,.32,bronze);
 m.box(x+side*.27,y+.07,z,.26,.38,.26,glass);
 m.box(x+side*.27,y+.45,z,.34,.10,.32,iron);
 for(const dx of [-.135,.135])for(const dz of [-.135,.135])m.box(x+side*.27+dx,y+.04,z+dz,.032,.42,.032,iron);
}
function townhouse(m,x,z0,z1,base,height,face,seed,width,detail){
 const zc=(z0+z1)/2,depth=z1-z0,color=tint(stone,.88+.17*f(seed,3));
 m.box(x-face*width/2,base,zc,width,height,depth,color);
 // Offset the visible facing surface; textured masonry courses, projecting
 // cornices, recessed arches and shuttered upper windows. Width and vertical
 // divisions are deliberately varied by building.
 const xf=x+face*.025,step=.56,rows=Math.floor(height/step);
 for(let j=0;detail&&j<rows;j++){
  const y=base+j*step,offset=(j%2)*.44,n=Math.ceil(depth/.87)+1;
  for(let i=0;i<n;i++){
   const a=Math.max(z0+.014,z0+i*.87-offset),b=Math.min(z1-.014,z0+(i+1)*.87-offset-.026);if(b<=a)continue;
   const c=tint(color,.85+.25*f(i+j*3,seed));
   m.quad([xf,y+.015,a],[xf,y+.015,b],[xf,y+step-.015,b],[xf,y+step-.015,a],c);
  }
 }
 for(const h of [base+.13,base+height-.28])m.box(x-face*.10,h,zc,.27,.15,depth+.09,trim);
 const bays=Math.max(1,Math.floor(depth/3.3));
 for(let i=0;i<bays;i++){
  const z=z0+(i+.5)*depth/bays;
  if(detail&&(i===0||seed%2===0))niche(m,x,z,base+.14,1.42+seed%3*.15,2.50,face);
  if(detail&&height>5.4){
   const y=base+height-2.75;
   m.box(x+face*.052,y,z,.09,1.56,1.0,dark);
   for(const s of [-1,1])m.box(x+face*.11,y+.08,z+s*.66,.14,1.38,.29,seed%2?blue:dark);
   m.box(x+face*.11,y-.09,z,.28,.13,1.28,trim);
   for(const v of [-.54,.54])m.box(x+face*.12,y,z+v,.07,1.60,.07,trim);
  }
 }
 // Terracotta pitched roof with distinct silhouette at each lot.
 const back=x-face*width,y=base+height,ridge=x-face*width*.54,peak=y+.8+seed%3*.30;
 m.quad([x,y,z0],[x,y,z1],[ridge,peak,z1],[ridge,peak,z0],roof);
 m.quad([ridge,peak,z0],[ridge,peak,z1],[back,y,z1],[back,y,z0],roof);
 m.tri([x,y,z0],[ridge,peak,z0],[back,y,z0],stone);
 m.tri([back,y,z1],[ridge,peak,z1],[x,y,z1],stone);
}
function centralGround(m,detail){
 // Lower/upper transversal plazas cover the same rectangles as the navigation
 // model. The central paving stops at each landing, so there is no overlap.
 slab(m,-3.4,0,8.4,5,0,joint,-.12);if(detail)paved(m,-3.4,0,8.4,5,()=>0,3);
 slab(m,-3.4,ANTIBES_STAIR_START,3.4,0,0,joint,-.12);if(detail)paved(m,-3.4,ANTIBES_STAIR_START,3.4,0,()=>0,19);
 for(let i=0;i<ANTIBES_STEP_COUNT;i++){
  const a=ANTIBES_STAIR_START-i*ANTIBES_STEP_RUN,b=a-ANTIBES_STEP_RUN,y=(i+1)*ANTIBES_RISER;
  slab(m,-3.4,b,3.4,a,y,pale,i*ANTIBES_RISER-.02);
  if(detail)paved(m,-3.4,b,3.4,a,()=>y,i+41,.60);
  m.quad([-3.4,y-.038,a],[3.4,y-.038,a],[3.4,y,a],[ -3.4,y,a],trim);
 }
 slab(m,-3.4,-48,3.4,ANTIBES_STAIR_END,ANTIBES_RISE,joint,-.12);if(detail)paved(m,-3.4,-48,3.4,ANTIBES_STAIR_END,()=>ANTIBES_RISE,57);
 slab(m,-3.4,-59,8.4,-48,ANTIBES_RISE,joint,-.12);if(detail)paved(m,-3.4,-59,8.4,-48,()=>ANTIBES_RISE,71);
 ramp(m,detail);
}
export function addAntibesLocal(m,{detail=true,promenade=null}={}){
 centralGround(m,detail);
 // Distinct blocks on each side, rising with the street instead of facades
 // glued onto a flat road. Central carved passage references the drawing.
 const left=[[-13,0,0,7.3],[-21,-13,0,9.0],[-34,-21,3.2,6.6],[-46,-34,3.2,8.8],[-59,-46,3.2,7.1]];
 for(const [i,[z0,z1,base,h]] of left.entries())townhouse(m,-3.67,z0,z1,base,h,1,i+5,4.2,detail);
 const right=[[-15,0,0,6.9],[-30,-15,0,8.3],[-48,-30,3.2,7.6]];
 for(const [i,[z0,z1,base,h]] of right.entries())townhouse(m,3.67,z0,z1,base,h,-1,i+13,1.24,detail);
 // The ramp also faces genuinely built houses. Ramp slope remains visible,
 // a stone retaining wall keeps its side separate from higher plazas.
 const outer=[[-14,0,0,5.7],[-31,-14,.75,6.6],[-48,-31,1.8,7.0]];
 for(const [i,[z0,z1,base,h]] of outer.entries())townhouse(m,8.73,z0,z1,base,h,-1,i+26,3.6,detail);
 for(const [z,y,spring,thick] of [[-5.8,0,2.55,.54],[-25.8,3.2,2.80,.65],[-44.8,3.2,2.36,.51]])arch(m,z,y,3.4,spring,thick,.78,detail);
 if(detail)for(const [z,y] of [[-4,0],[-10,0],[-24,3.2],[-37,3.2],[-49,3.2]])for(const side of [-1,1]){
  // Upper lit iron lanterns; no pedestrian head/body collision protrudes.
  lamp(m,side*(3.67),y+3.12,z,-side);
 }
 // Closed polygon boundary is visible: stone sides and parapets, not
 // invisible collision. Lower entry left edge open only at z=5.
 for(const [z0,z1,base] of [[0,5,0],[-59,-48,ANTIBES_RISE]]){
  m.box(-3.58,base,(z0+z1)/2,.32,.94,z1-z0,pale);
  if(z0===-59&&promenade?.open){
   // Cut only the real 4m passage in the upper parapet after the UTC gate.
   m.box(8.58,base,(-59-56)/2,.32,.94,3,pale);
   m.box(8.58,base,(-52-48)/2,.32,.94,4,pale);
  }else m.box(8.58,base,(z0+z1)/2,.32,.94,z1-z0,pale);
 }
 m.box(2.5,ANTIBES_RISE,-59.18,12.0,1.1,.36,pale);m.box(2.5,ANTIBES_RISE+1.1,-59.18,12.0,.13,.43,trim);
 // Cartel mount adjacent to walking position; text/UI provided by registry.
 addAntibesArtworkFrame(m);
 addPromenadeLocal(m,promenade,{detail});
}
// Rotation-safe adapter. Local box geometry becomes world quads, preserving
// material descriptor and orientation, rather than rotated axis-aligned boxes.
export function addAntibes(m,placement,options){
 function P(v){const p=antibesTransform({x:v[0],y:v[1],z:v[2]},placement);return [p.x,p.y,p.z]}
 const target={tri(a,b,c,color){m.tri(P(a),P(b),P(c),color)},quad(a,b,c,d,color){m.quad(P(a),P(b),P(c),P(d),color)},box(x,y,z,w,h,d,c){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],e=[x+w/2,y,z+d/2],f=[x-w/2,y,z+d/2],up=p=>[p[0],p[1]+h,p[2]];this.quad(a,b,up(b),up(a),c);this.quad(b,e,up(e),up(b),c);this.quad(e,f,up(f),up(e),c);this.quad(f,a,up(a),up(f),c);this.quad(up(a),up(b),up(e),up(f),c)}};
 addAntibesLocal(target,options);
}
