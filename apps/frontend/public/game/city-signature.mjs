import {artDirection,blendArt,BESPOKE_EXTERIORS} from './city-place-art-direction.mjs';
import {appendFacadeWindows} from './city-fenestration.mjs';
import {addLibraryExterior} from './city-library.mjs';
// Original, self-contained glTF 2.0 authoring. No imported artwork or network.
import {materialColor,architecturalGlassColor,luxuryProfile} from './city-luxury.mjs';
import {addHeritageFacade,heritageProfile} from './city-heritage.mjs';
export const signatureFamilies=Object.freeze({
 explore:'Mediterranean arcade',create:'East Asian inspired eaves',intelligence:'Geometric observatory',
 finance:'Stepped civic palace',workspace:'Neo-classical civic hall',community:'Garden pavilion'
});
const TAU=Math.PI*2;
const palette=[
 ['Limestone','stone',.78,0],['Polished stone','marble',.28,.05],
 ['Brushed alloy','metal',.30,.82],['Reflective glazing','glass',.14,.12],
 ['Warm timber','wood',.61,0],['Lantern','light',.55,0]
];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export function geometryBuilder(materials){
 const parts=materials.map(()=>({p:[],n:[],i:[]}));
 function face(id,vertices,normal){
  const g=parts[id],base=g.p.length/3,raw=normal||cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])),l=Math.hypot(...raw)||1,n=raw.map(x=>x/l);
  for(const p of vertices){g.p.push(...p);g.n.push(...n)}
  for(let i=1;i<vertices.length-1;i++)g.i.push(base,base+i,base+i+1);
 }
 function box(id,x,y,z,w,h,d){
  if(Math.min(w,h,d)<=0)return;
  const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=p=>[p[0],p[1]+h,p[2]],A=top(a),B=top(b),C=top(c),E=top(e);
  for(const v of [[b,a,A,B],[c,b,B,C],[e,c,C,E],[a,e,E,A],[E,C,B,A],[a,b,c,e]])face(id,v);
 }
 function chamfer(id,x,y,z,w,h,d,bevel=Math.min(w,d)*.13,taper=1){
  const a=w/2,b=d/2,r=Math.min(bevel,a*.8,b*.8);
  const corners=[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]];
  const path=(scale,Y)=>corners.map(([u,v])=>[x+u*scale,Y,z+v*scale]);
  const low=path(1,y),high=path(taper,y+h);
  for(let i=0;i<8;i++){const j=(i+1)%8;face(id,[low[j],low[i],high[i],high[j]])}
  face(id,[...high].reverse());face(id,low);
 }
 function frustum(id,x,y,z,r,h,topR=r,n=16,rz=r,topZ=topR){
  for(let i=0;i<n;i++){
   const a=TAU*i/n,b=TAU*(i+1)/n,P=(t,R,Z,Y)=>[x+R*Math.cos(t),Y,z+Z*Math.sin(t)];
   const a0=P(a,r,rz,y),b0=P(b,r,rz,y),a1=P(a,topR,topZ,y+h),b1=P(b,topR,topZ,y+h);
   face(id,[b0,a0,a1,b1]);if(topR>0&&topZ>0)face(id,[[x,y+h,z],b1,a1]);
  }
 }
 function arch(id,x,y,z,r,thick,depth,segments=16){
  for(let i=0;i<segments;i++){
   const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments;
   const P=(R,t,D)=>[x+R*Math.cos(t),y+R*Math.sin(t),z+D];
   const q=[P(r,a,depth/2),P(r,b,depth/2),P(r-thick,b,depth/2),P(r-thick,a,depth/2)],v=[P(r,a,-depth/2),P(r,b,-depth/2),P(r-thick,b,-depth/2),P(r-thick,a,-depth/2)];
   face(id,q);face(id,[...v].reverse());face(id,[q[0],v[0],v[1],q[1]]);face(id,[q[3],q[2],v[2],v[3]]);
  }
 }
 return {parts,materials,face,box,frustum,arch,chamfer};
}
export function roofStyle(shape){
 if(['arena','globe','observatory','fountain','parliament'].includes(shape))return 'dome';
 if(['spire','tower','network'].includes(shape))return 'spire';
 if(['villa','press','campus'].includes(shape))return 'gable';
 if(['bank','exchange','vault','archives'].includes(shape))return 'terraces';
 if(['factory','atelier','billboard'].includes(shape))return 'sawtooth';
 if(shape==='twin')return 'twin';
 if(['market','portal','museum'].includes(shape))return 'canopy';
 return 'penthouse';
}
// Distinct facade languages keyed by architectural use, not a random facade decal.
// Each has its own material palette, window aspect, structure and horizontal rhythm.
const facadeLanguages=Object.freeze({
 villa:'residential',press:'editorial',atelier:'workshop',factory:'industrial',
 billboard:'editorial',campus:'civic',archives:'archive',vault:'archive',bank:'monumental',
 exchange:'monumental',palace:'monumental',parliament:'monumental',market:'arcade',portal:'arcade',museum:'gallery',
 arena:'rotunda',globe:'rotunda',observatory:'observatory',fountain:'rotunda',
 spire:'research',network:'research',tower:'research',command:'research',lab:'workshop',twin:'research'
});
const styles={
 residential:{stone:[.75,.65,.52],trim:[.43,.34,.23],glass:[.22,.33,.31],wood:[.40,.27,.15],ratio:1.55},
 editorial:{stone:[.56,.46,.39],trim:[.65,.48,.30],glass:[.17,.29,.36],wood:[.34,.24,.20],ratio:.95},
 workshop:{stone:[.58,.53,.49],trim:[.48,.57,.60],glass:[.17,.37,.45],wood:[.39,.26,.18],ratio:1},
 industrial:{stone:[.36,.41,.42],trim:[.54,.56,.58],glass:[.16,.33,.40],wood:[.26,.24,.20],ratio:.80},
 civic:{stone:[.74,.72,.64],trim:[.51,.45,.34],glass:[.32,.38,.35],wood:[.38,.26,.16],ratio:1.25},
 archive:{stone:[.60,.52,.45],trim:[.54,.43,.27],glass:[.15,.22,.28],wood:[.32,.22,.15],ratio:.80},
 monumental:{stone:[.70,.62,.49],trim:[.72,.55,.27],glass:[.16,.23,.30],wood:[.38,.28,.18],ratio:1.45},
 arcade:{stone:[.67,.59,.49],trim:[.56,.43,.28],glass:[.19,.33,.37],wood:[.37,.25,.16],ratio:1.10},
 gallery:{stone:[.79,.72,.61],trim:[.62,.54,.39],glass:[.21,.34,.41],wood:[.34,.24,.17],ratio:1.45},
 rotunda:{stone:[.59,.55,.48],trim:[.67,.52,.34],glass:[.23,.31,.38],wood:[.36,.26,.17],ratio:1.20},
 observatory:{stone:[.44,.55,.59],trim:[.60,.64,.65],glass:[.15,.29,.42],wood:[.28,.25,.23],ratio:1.05},
 research:{stone:[.33,.43,.49],trim:[.51,.62,.70],glass:[.17,.30,.43],wood:[.29,.24,.22],ratio:1}
};
export function facadeIdentity(b){
 const id=facadeLanguages[b.shape]||'civic',p=luxuryProfile(b.group),s=styles[id];
 const seed=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
 const {ratio}=s,variation=1+(seed%7-3)*.035;
 const mix=(a,b)=>a.map((v,i)=>Math.min(1,Math.max(0,(v*.73+b[i]*.27)*variation)));
 const authored=artDirection(b.id),custom=authored&&!BESPOKE_EXTERIORS.includes(b.id);
 return {id,stone:custom?blendArt(mix(s.stone,p.stone),authored.stone,.58):mix(s.stone,p.stone),trim:custom?blendArt(mix(s.trim,p.trim),authored.trim,.60):mix(s.trim,p.trim),glass:mix(s.glass,p.glass),wood:s.wood,ratio,variation};
}
function museumPavilion(g,w,d,h){
 const {box,chamfer}=g,front=d*.49,inner=d*.36,top=h*.81;
 // A recessed, double-height glazed foyer and stone wings below a single continuous canopy.
 box(0,0,.03,0,w,.27,d);
 for(const side of [-1,1]){
  chamfer(0,side*w*.318,.30,-d*.04,w*.34,top-.30,d*.84,w*.057);
  box(3,side*w*.312,.42,front-.45,w*.095,4.76,.18);
  for(let i=0;i<5;i++){
   const Y=5.1+i*.94;
   box(2,side*w*.323,Y,front-.21,w*.294,.044,.18);
  }
  box(0,side*w*.294,4.79,front-.26,w*.331,.43,.45);
  box(2,side*w*.204,.42,front-.26,.115,3.98,.17);
  // Limestone joints and independent bronze framing articulate each wing.
  for(let i=0;i<4;i++)box(2,side*w*.32,.96+i*.86,front-.33,w*.13,.045,.10);
  box(1,side*w*.326,.37,front-.31,w*.24,.15,.13);
  box(2,side*w*.395,.65,front-.21,.08,3.62,.08);
  box(5,side*w*.327,4.78,front-.11,w*.23,.035,.075);
  box(5,side*w*.198,4.50,front-.14,.13,.115,.11);
 }
 // The limestone wings continue around the museum rather than ending
 // in blind blank side walls: tall galleries with framed bronze glazing and
 // three broad, horizontal stone belts. Their thickness stays inside .50w.
 for(const side of [-1,1]){
  const X=side*w*.489;
  for(const z of [-d*.255,-d*.04,d*.175]){
   for(const y of [2.28,6.22]){
    box(2,X,y,z,.055,2.44,d*.115);
    box(3,X+side*.033,y+.10,z,.022,2.24,d*.093);
    box(2,X+side*.048,y+1.25,z,.012,.06,d*.095);
   }
  }
  for(const y of [1.73,5.25,9.12])box(1,X,y,-d*.04,.12,.105,d*.67);
 }
 // The interaction span remains empty from ground to head height.
 for(const side of [-1,1])box(3,side*w*.195,3.20,inner,w*.175,top-3.63,.24);
 box(3,0,3.20,inner,w*.205,top-3.63,.24);
 for(let i=-3;i<=3;i++)box(2,i*w*.070,3.16,inner+.14,.053,top-3.51,.10);
 box(2,0,5.75,inner+.17,w*.55,.11,.21);
 box(5,0,3.08,front-.19,w*.41,.05,.058);
 chamfer(0,0,top-.41,-d*.012,w*.982,.65,d*.965,w*.043);
 box(2,0,top+.24,-d*.012,w*.86,.11,d*.86);
 chamfer(3,0,top+.35,-d*.12,w*.48,h-top-.75,d*.47,w*.05);
 box(2,0,h-.40,-d*.12,w*.51,.20,d*.49);
 return g;
}
// A distinct stone palace, not a drum: axial portico, symmetrical wings,
 // tall sash windows, four corner pavilions, mansard roofs and a central lantern.
function parliamentPalace(g,w,d,h){
 const {box,frustum,face,arch}=g,front=d*.48,stone=0,trim=2,glass=3,roof=4;
 const mansard=(x,z,W,D,y,rise)=>{
  const base=[[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2]],ring=(k,Y)=>base.map(([a,b])=>[x+a*k,Y,z+b*k]);
  const a=ring(1,y),b=ring(.69,y+rise*.68),c=ring(.54,y+rise);
  for(let i=0;i<4;i++){const j=(i+1)%4;face(roof,[a[j],a[i],b[i],b[j]]);face(roof,[b[j],b[i],c[i],c[j]])}face(trim,[...c].reverse());
 };
 box(stone,0,.03,0,w,.27,d);
 for(const side of [-1,1]){
  const X=side*w*.32;
  box(stone,X,.3,-d*.025,w*.32,h*.55,d*.89);
  box(1,X,h*.55,0,w*.33,.38,d*.91);
  mansard(X,0,w*.32,d*.89,h*.55+.38,h*.17);
  for(const z of [-d*.295,d*.295]){
   box(stone,side*w*.378,.3,z,w*.23,h*.72,d*.37);
   box(trim,side*w*.378,h*.72,z,w*.24,.34,d*.38);
   mansard(side*w*.378,z,w*.23,d*.37,h*.72+.34,h*.19);
  }
  for(const level of [2.4,6.7,11.0]){
   // The front bays are authored on the visible pavilion faces below.
   for(const z of [-d*.22,0,d*.22]){
    const x=side*w*.489;
    box(trim,x,level-.12,z,.10,2.88,1.95);
    box(glass,x+side*.035,level,z,.075,2.60,1.72);
   }
  }
 }
 box(stone,0,.3,-d*.07,w*.45,h*.68,d*.78);
 box(1,0,h*.68,-d*.07,w*.47,.45,d*.80);
 mansard(0,-d*.07,w*.45,d*.78,h*.68+.45,h*.16);
 box(stone,0,h*.84,-d*.08,w*.13,h*.065,d*.15);
 mansard(0,-d*.08,w*.15,d*.17,h*.905,h*.078);
 // Shallow casements stand on the forward faces of the corner pavilions,
 // rather than being hidden behind their stone volumes. Three explicit
 // storeys and continuous stringcourses make this read as a classical palace.
 const casement=(x,y,z,ww=1.65,hh=2.35)=>{
  box(trim,x,y-.10,z,ww+.27,hh+.20,.10);
  box(glass,x,y,z+.065,ww,hh,.045);
  box(1,x,y-.20,z+.035,ww+.36,.10,.19);
 };
 // Central projection and classical portico. Door lane remains clear.
 box(stone,0,3.8,front-.82,w*.43,h*.44,.65);
 box(1,0,3.60,front-.70,w*.43,.24,.70);
 for(const side of [-1,1]){
  const cx=side*w*.378;
  for(const y of [2.4,6.7,11.0])for(const dx of [-1.57,1.57])casement(cx+dx,y,front+.10);
  for(const y of [5.45,9.85,14.45])box(1,cx,y,front+.065,w*.23,.17,.22);
 }
 for(const x of [-4.3,0,4.3])casement(x,11.7,front+.13,1.82,2.4);
 for(const x of [-4.4,4.4])casement(x,4.15,front-.37,1.48,2.42);
 for(const y of [5.45,9.85,14.45])box(1,0,y,front-.39,w*.43,.12,.17);

 for(const x of [-5.5,-3.3,3.3,5.5]){
  box(1,x,.3,front-.08,.85,.28,.85);
  frustum(stone,x,.58,front-.08,.31,7.05,.25,10);
  box(trim,x,7.63,front-.08,.77,.31,.78);
 }
 box(1,0,7.94,front+.03,13,.44,.82);
 face(stone,[[-6.5,8.38,front+.40],[6.5,8.38,front+.40],[0,11.35,front+.40]]);
 for(const side of [-1,1])face(trim,[[side*6.5,8.38,front+.425],[0,11.35,front+.425],[0,11.21,front+.425],[side*6.28,8.38,front+.425]]);
 box(trim,0,8.37,front+.39,13,.16,.15);
 // A restrained dentil course and paired stone mouldings, not a digital billboard.
 for(let i=0;i<11;i++)box(trim,(i-5)*1.12,8.03,front+.427,.21,.16,.073);
 for(const x of [-5.5,-3.3,3.3,5.5])box(1,x,.52,front-.06,.75,.10,.76);
 box(roof,0,.32,front-.19,2.82,2.12,.15);
 for(const side of [-1,1]){
  box(trim,side*.72,.43,front-.09,1.19,1.89,.09);
  box(roof,side*.72,.55,front-.03,.96,1.57,.055);
  box(trim,side*.19,1.20,front+.02,.08,.23,.09);
 }
 arch(trim,0,2.45,front-.12,1.66,.25,.19,14);
 for(const x of [-1.53,1.53])box(trim,x,.3,front-.12,.25,2.15,.22);
 return g;
}
// A dedicated, open-air football stadium with a continuous elliptical bowl.
// This authored exterior is an actual city landmark; the full-size local match
// scene is opened from its foyer, not claimed to occupy the reduced city scale.
// The stadium's own language: a rounded rectangular bowl, two-storey
// open colonnade, suspended wave canopy, and a three-moon civic portico.
// Each structural section meets its neighbours; no freestanding façade boards.
// Original metropolitan stadium, real city metres: 128 × 96 × 27.
// Rounded rectangular terraced bowl around a 105 × 68 m pitch. The model
// is the outdoor landmark; the local match is a separate simplified arena.
function threeMoonsStadium(g,w,d,h){
 const {box,face}=g,TAU=Math.PI*2,X=w/2-.45,Z=d/2-.45;
 // Even perimeter bays along straight façades plus rounded corners.
 const pt=(i,rx,rz,y,N=48)=>{
  i=((i%N)+N)%N;const n=N/4,s=Math.floor(i/n),j=i%n,k=n-2,r=Math.min(rx,rz)*.105;
  if(j<k){const t=j/k;
   if(s===0)return [rx,y,-rz+r+2*(rz-r)*t];
   if(s===1)return [rx-r-2*(rx-r)*t,y,rz];
   if(s===2)return [-rx,y,rz-r-2*(rz-r)*t];
   return [-rx+r+2*(rx-r)*t,y,-rz];
  }
  const theta=s*Math.PI/2+(j-k)*Math.PI/4,cx=s===0||s===3?rx-r:-rx+r,cz=s<2?rz-r:-rz+r;
  return [cx+r*Math.cos(theta),y,cz+r*Math.sin(theta)];
 };
 const ring=(mat,rx0,rz0,y0,rx1,rz1,y1,N=48)=>{
  for(let i=0;i<N;i++)face(mat,[pt(i+1,rx0,rz0,y0,N),pt(i,rx0,rz0,y0,N),pt(i,rx1,rz1,y1,N),pt(i+1,rx1,rz1,y1,N)]);
 };
 const fx=52.5,fz=34;
 box(0,0,.03,0,w,.23,d);box(3,0,.27,0,fx*2,.11,fz*2);
 const line=(x,z,L,D)=>face(5,[[x-L/2,.397,z-D/2],[x+L/2,.397,z-D/2],[x+L/2,.397,z+D/2],[x-L/2,.397,z+D/2]]);
 for(const side of [-1,1]){
  line(side*(fx-.4),0,.12,2*fz-.8);line(0,side*(fz-.4),2*fx-.8,.12);
  line(side*(fx-16.5),0,.12,40.3);line(side*(fx-8.25),20.15,16.5,.12);line(side*(fx-8.25),-20.15,16.5,.12);
 }
 line(0,0,.12,2*fz-.8);
 for(let i=0;i<16;i++){const a=i*TAU/16,b=(i+1)*TAU/16;face(5,[[Math.cos(a)*9.15,.403,Math.sin(a)*9.15],[Math.cos(b)*9.15,.403,Math.sin(b)*9.15],[Math.cos(b)*9.03,.403,Math.sin(b)*9.03],[Math.cos(a)*9.03,.403,Math.sin(a)*9.03]])}
 for(const side of [-1,1]){const x=side*(fx-.42);for(const z of [-3.66,3.66])face(5,[[x,.40,z-.06],[x,.40,z+.06],[x,2.44,z+.06],[x,2.44,z-.06]]);face(5,[[x,2.37,-3.72],[x,2.37,3.72],[x,2.44,3.72],[x,2.44,-3.72]])}
 // Three open seating decks with silver concourses and indigo treads.
 const decks=[[53.5,35,.46],[56.9,38.8,3.2],[57.5,39.4,3.2],[60.1,43.0,7.15],[60.7,43.6,7.15],[X-.35,Z-.35,12.0]];
 for(let i=1;i<decks.length;i++)ring(i%2?4:1,...decks[i-1],...decks[i],24);
 // Continuous plinth and set-back indigo glazing, behind real stone piers
 // and arcade spandrels. The upper concourse runs round the full building.
 // Four real facade apertures share the existing cardinal door axis.
 // Cut the plinth and opaque glazing at each straight face midpoint,
 // rather than painting a door over a continuous closed ring.
 const gateHalf=2.8,gateHead=3.9;
 const gateRing=(mat,rx,rz,y0,y1)=>{
  const mix=(A,B,t,y)=>[A[0]+(B[0]-A[0])*t,y,A[2]+(B[2]-A[2])*t];
  for(let i=0;i<48;i++){
   const A=pt(i,rx,rz,0),B=pt(i+1,rx,rz,0),j=i%12,L=Math.hypot(B[0]-A[0],B[2]-A[2]);
   const a=j===5?gateHalf/L:0,b=j===4?1-gateHalf/L:1;
   const panel=(s,t,lo,hi)=>face(mat,[mix(A,B,t,lo),mix(A,B,s,lo),mix(A,B,s,hi),mix(A,B,t,hi)]);
   if(j===4||j===5){panel(a,b,y0,Math.min(y1,gateHead));if(y1>gateHead)panel(0,1,gateHead,y1);}
   else panel(0,1,y0,y1);
  }
 };
 gateRing(0,X,Z,.25,.85);gateRing(4,X-.50,Z-.50,.85,20.7);
 for(let i=0;i<48;i++){
  const A=pt(i,X,Z,0),B=pt(i+1,X,Z,0),q=(t,y,outer=1)=>[(A[0]+(B[0]-A[0])*t)*outer,y,(A[2]+(B[2]-A[2])*t)*outer];
  // The wide central south entrance has its own connected monumental arch.
  if(i<15||i>18){
   const left=i%12===5?gateHead:.85,right=i%12===4?gateHead:.85;
   face(0,[q(0,left),q(.15,left),q(.15,12.2),q(0,12.2)]);
   face(0,[q(.85,right),q(1,right),q(1,12.2),q(.85,12.2)]);
   for(let j=0;j<5;j++){const a=j*Math.PI/5,b=(j+1)*Math.PI/5,P=t=>.5+.35*Math.cos(t),Y=t=>7.8+3.35*Math.sin(t);face(0,[q(P(b),Y(b)),q(P(a),Y(a)),q(P(a),12.2),q(P(b),12.2)])}
  }
  face(0,[q(.455,12.2),q(.545,12.2),q(.545,20.4),q(.455,20.4)]);
 }
 // Visible recessed vestibules, with load-bearing side piers and a
 // differently proportioned stone header on the three secondary facades.
 // Every solid is inside the existing model/collision envelope. The south
 // retains its monumental triple arch; all four approach pockets are intact.
 for(const [nx,nz,header] of [[0,1,0],[0,-1,4.65],[1,0,4.35],[-1,0,4.95]]){
  const R=(nx?w/2:d/2)-.08,P=(u,y,v)=>[u*nz+v*nx,y,-u*nx+v*nz];
  const B=(u,y,v,W,H,D,mat)=>{const a=P(u,y,v);box(mat,...a,nx?D:W,H,nx?W:D)};
  for(const s of [-1,1]){const wall=[P(s*gateHalf,.26,R),P(s*gateHalf,.26,R-1.42),P(s*gateHalf,gateHead,R-1.42),P(s*gateHalf,gateHead,R)];face(0,s<0?wall:wall.reverse());}
  face(1,[P(-gateHalf,gateHead,R-1.42),P(gateHalf,gateHead,R-1.42),P(gateHalf,gateHead,R),P(-gateHalf,gateHead,R)]);
  if(header){
   for(const s of [-1,1])B(s*3.28,.25,R-.58,.96,header-.25,1.08,0);
   B(0,header,R-.58,7.52,.37,1.08,0);
   // A narrow champagne-metal frieze, on the actual stone lintel.
   face(2,[P(-3.52,header+.22,R-.034),P(3.52,header+.22,R-.034),P(3.52,header+.32,R-.034),P(-3.52,header+.32,R-.034)]);
  }
 }
 ring(1,X,Z,12.2,X,Z,12.65);ring(5,X,Z,20.4,X,Z,20.56);
 // Sweeping roof shell: elevated silver ribs, a deep continuous canopy,
 // and a thin illuminated inner edge, leaving the full pitch open.
 const roofY=i=>22.65+1.23*Math.sin(i*TAU/48)**2;
 for(let i=0;i<48;i++){
  const j=i+1,O=k=>pt(k,X+.12,Z+.12,roofY(k)),I=k=>pt(k,X-5.8,Z-5.0,roofY(k)-.54),G=k=>pt(k,X-.30,Z-.30,20.56);
  face(1,[O(i),O(j),I(j),I(i)]);
  // Complete the opaque outer fascia to the next structural bay.
  face(1,[G(i),O(i),O(j),G(j)]);
  face(2,[I(i),I(j),pt(j,X-5.8,Z-5.0,roofY(j)-.70),pt(i,X-5.8,Z-5.0,roofY(i)-.70)]);
 }
 // Grand south gate spans 46m: three masonry arches and a readable name
 // architrave. The actual human-sized powered doors are outside the mesh.
 const front=d/2-.09;
 for(const side of [-1,1]){
  box(0,side*20.8,.24,front-.61,4.1,14.4,1.15);
  box(0,side*10.9,.24,front-.61,1.76,13.4,1.15);
 }
 const arch=(x,r,base,thick,mat,z=front)=>{for(let j=0;j<9;j++){const a=j*Math.PI/9,b=(j+1)*Math.PI/9,P=(t,R)=>[x+R*Math.cos(t),base+R*Math.sin(t),z];face(mat,[P(a,r),P(b,r),P(b,r-thick),P(a,r-thick)])}};
 for(const side of [-1,1]){
  arch(side*15.65,4.95,9.12,.70,0);
  arch(side*15.65,4.24,9.12,.17,2,front+.025);
 }
 arch(0,10.05,8.5,1.12,0);arch(0,8.91,8.5,.22,2,front+.025);
 box(0,0,18.75,front-.64,46,2.18,1.2);
 box(2,0,20.92,front-.64,46.6,.24,1.22);
 // Raised three-moon emblem, anchored to the front parapet and visible
 // above the immense stadium roof (all within the 27 m height envelope).
 for(const x of [-6.4,0,6.4]){
  const cy=25.05+(x===0?.37:0),r=x===0?1.38:1.04,z=front-.05;
  face(0,[[x-.35,23.12,z-.04],[x+.35,23.12,z-.04],[x+.35,cy-.46,z-.04],[x-.35,cy-.46,z-.04]]);
  for(let i=0;i<12;i++){const a=i*TAU/12,b=(i+1)*TAU/12,P=(t,R)=>[x+R*Math.cos(t),cy+R*Math.sin(t),z];face(5,[P(a,r),P(b,r),P(b,r-.33),P(a,r-.33)])}
 }
 return g;
}

// Existing podium/order proportions. A continuous lintel connects the
// columns to the actual podium wall instead of free-standing tips above it.
// No footprint changes; reuses the triangle cost of the old side rails.
export function podiumSupportPlan(b){
 if(!b||['museum','dao','venues','editions'].includes(b.id)||['arena','globe','observatory','fountain','parliament','twin'].includes(b.shape))return null;
 const front=b.depth/2-.17,wall=b.depth*.46,back=wall-.10,outer=Math.min(b.depth/2-.015,Math.max(front+.11,wall+.045));
 return {front,baseY:.34,shaftY:.61,capY:3.12,capHeight:.14,beamY:3.26,beamHeight:.13,beamZ:(back+outer)/2,beamDepth:outer-back,beamSpan:b.w*.92,wall};
}
// Pitched and industrial roofs must sit on their actual upper structural
// mass, not the wider podium. The lower wing already has a closed roof.
export function pitchedRoofSupport(b){
 const kind=roofStyle(b.shape);if(b.id==='editions'||!['gable','sawtooth'].includes(kind))return null;
 const seed=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),side=seed%2?1:-1;
 const wing=['villa','atelier','factory','press','billboard'].includes(b.shape);
 // The chamfered structural top is .55w/.90d (wing) or .72w/.74d (core).
 // Insets keep all four roof corners on that top, allowing shallow eaves.
 return {kind,x:wing?-side*b.w*.18:0,z:wing?0:-b.depth*.09,halfW:b.w*(wing?.24:.325),halfD:b.depth*(wing?.36:.315)};
}
// Original exterior material schedule for the seven canonical arrival-district services.
 // The existing building footprints, aperture plan and triangle budget are untouched.
 // Solid spires use ashlar rather than an uninterrupted painted glass block.
 const arrivalFacades=Object.freeze({
  lia:{stone:[.72,.69,.60],belt:[.60,.56,.47],trim:[.43,.39,.31],glass:[.19,.31,.34],solidCore:false},
  agents:{stone:[.69,.55,.42],belt:[.81,.70,.54],trim:[.32,.29,.26],glass:[.21,.34,.36],solidCore:false},
  command:{stone:[.74,.71,.64],belt:[.67,.61,.49],trim:[.42,.34,.25],glass:[.15,.28,.31],solidCore:true},
  lightning:{stone:[.77,.67,.53],belt:[.55,.47,.36],trim:[.34,.32,.28],glass:[.19,.29,.28],solidCore:true},
  lab:{stone:[.74,.75,.67],belt:[.54,.59,.51],trim:[.36,.40,.34],glass:[.22,.36,.33],solidCore:false},
  simulation:{stone:[.66,.47,.35],belt:[.81,.68,.49],trim:[.42,.31,.24],glass:[.20,.31,.33],solidCore:false},
  entities:{stone:[.60,.66,.57],belt:[.74,.74,.62],trim:[.36,.40,.33],glass:[.18,.32,.32],solidCore:true}
 });
 export function arrivalFacadeMaterials(id){return Object.hasOwn(arrivalFacades,id)?arrivalFacades[id]:null;}
export function signatureBuilding(b){
 if(!b||typeof b.id!=='string'||![b.w,b.depth,b.height].every(v=>Number.isFinite(v)&&v>=6)||b.height>35||(b.id==='venues'?b.w>150||b.depth>120:b.id==='editions'?b.w>32||b.depth>40:b.w>35||b.depth>35))throw Error('Invalid building');
 const p=luxuryProfile(b.group),identity=facadeIdentity(b),heritage=heritageProfile(b.id),blend=(a,c,k)=>a.map((v,i)=>v*(1-k)+c[i]*k),colors=[blend(identity.stone,heritage.stone,.30),p.floor,blend(identity.trim,heritage.accent,.35),identity.glass,identity.wood,(!BESPOKE_EXTERIORS.includes(b.id)&&artDirection(b.id)?.lamp)||[.95,.80,.52]],materials=palette.map(([name,kind,roughness,metallic],i)=>({name,kind,color:colors[i],roughness,metallic}));
 if(b.id==='dao'){materials[0]={name:'Pierre blonde du palais',kind:'limestone',color:[.83,.77,.64],roughness:.76,metallic:0};materials[4]={name:'Ardoise bleue',kind:'stone',color:[.15,.22,.29],roughness:.77,metallic:0};materials[2]={name:'Bronze doré',kind:'metal',color:[.68,.49,.25],roughness:.30,metallic:.82};}
 if(b.id==='venues'){materials[0]={name:'Travertin ivoire',kind:'limestone',color:[.88,.84,.74],roughness:.78,metallic:0};materials[1]={name:'Céramique argentée',kind:'marble',color:[.75,.80,.83],roughness:.65,metallic:0};materials[2]={name:'Bronze champagne',kind:'metal',color:[.62,.45,.26],roughness:.30,metallic:.82};materials[3]={name:'Pelouse',kind:'stone',color:[.17,.40,.22],roughness:.81,metallic:0};materials[4]={name:'Émail indigo et vitrage',kind:'glass',color:[.12,.24,.39],roughness:.24,metallic:.12};materials[5]={name:'Marquages et projecteurs',kind:'light',color:[.96,.94,.77],roughness:.14,metallic:0};}
 if(b.id==='editions'){materials[0]={name:'Pierre bibliothèque',kind:'limestone',color:[.80,.73,.60],roughness:.76,metallic:0};materials[1]={...materials[1],color:[.94,.88,.77]};materials[2]={...materials[2],color:[.62,.49,.30]};materials[3]={...materials[3],color:[.33,.47,.50]};materials[4]={...materials[4],color:[.22,.16,.12]};}
 if(b.id==='museum') materials[0]={name:'Honed limestone',kind:'limestone',color:[.78,.72,.62],roughness:.76,metallic:0};
 // The outdoor engine uses the original packed ashlar relief on selected
 // dressed-stone facades. Dedicated palace, museum and stadium surfaces retain
 // their established stone; glass/industry/research cores stay unchanged.
 if(!['dao','venues','museum','hatom'].includes(b.id)&&['residential','editorial','civic','archive','monumental','arcade','gallery','rotunda'].includes(identity.id)){
  materials[0]={...materials[0],name:'Pierre de taille · ashlar original',kind:'ashlar',roughness:.83,metallic:0};
 }
 if(b.id==='academy'){
  // Sfumato's warm dressed ashlar, bronze/jade glazing and slate roof.
  // Existing local ashlar relief and low-cost shader, no new texture request.
  materials[0]={...materials[0],name:'Pierre claire de Sfumato',color:[.80,.76,.66]};
  materials[1]={...materials[1],color:[.84,.79,.68]};materials[2]={...materials[2],color:[.55,.43,.27]};
  materials[3]={...materials[3],color:[.21,.38,.35]};materials[4]={...materials[4],name:'Ardoise de Sfumato',kind:'stone',color:[.20,.26,.27]};
 }
 const arrival=arrivalFacadeMaterials(b.id);
 if(arrival){
  materials[0]={...materials[0],name:'Pierre de taille · ashlar original',kind:'ashlar',color:arrival.stone,roughness:.83,metallic:0};
  materials[1]={...materials[1],name:'Bandeau minéral · finition mate',kind:'stone',color:arrival.belt,roughness:.77,metallic:0};
  materials[2]={...materials[2],name:'Menuiserie métallique patinée',color:arrival.trim};
  materials[3]={...materials[3],color:arrival.glass};
 }
 const g=geometryBuilder(materials),{box,frustum,arch,chamfer}=g,w=b.w,d=b.depth,h=b.height,front=d/2-.17,seed=[...b.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),round=['arena','globe','observatory','fountain','parliament'].includes(b.shape),tower=['spire','tower','network','exchange','command'].includes(b.shape),top=h*(tower?.78:.72),family=b.group;
 if(b.id==='editions'){
  const id=c=>({3:2,4:3,5:4,6:5,2:1,16:0,18:0}[c.material?.[0]]??0);
  const F=(c,v)=>{if(Math.hypot(...cross(sub(v[1],v[0]),sub(v[2],v[0])))>1e-8)g.face(id(c),v);else if(v.length===4&&Math.hypot(...cross(sub(v[2],v[0]),sub(v[3],v[0])))>1e-8)g.face(id(c),[v[0],v[2],v[3]]);};
  // Canonical library GLB uses the authentic exterior, translated local.
  addLibraryExterior({box(x,y,z,w,h,d,c){g.box(id(c),x,y,z,w,h,d)},quad(a,b,c,d,m){F(m,[a,b,c,d])},tri(a,b,c,m){F(m,[a,b,c])}},{...b,x:0,z:0});
  return g;
 }
 if(b.id==='museum'){museumPavilion(g,w,d,h);addHeritageFacade(g,b);return g;}
 // The palace has its own full bespoke Baroque order, windows and portico.
 // Do not overlay a generic pediment on its hand-authored facade.
 if(b.id==='dao')return parliamentPalace(g,w,d,h);
 if(b.id==='venues')return threeMoonsStadium(g,w,d,h);

 // Preserve original walkable footprint and canonical interaction door.
 box(0,0,.12,0,w,.22,d);
 if(round){frustum(0,0,.34,0,w*.45,top-.34,w*.45,20,d*.45,d*.45)}
 else if(b.shape==='twin'){for(const side of [-1,1])chamfer(0,side*w*.24,.34,0,w*.43,top*(side===1?1:.86)-.34,d*.90);box(2,0,top*.57,0,w*.60,.45,d*.58)}
 else {
  // Articulated footprints: deep setbacks, side wings, stepped towers and
  // offset volumes. The conservative collision envelope and front door stay stable.
  const side=seed%2?1:-1;
  box(0,0,.34,0,w*.92,Math.min(top-.34,3.05),d*.92);
  if(tower){
   chamfer(arrival?.solidCore?0:3,-side*w*.11,3.39,-d*.04,w*.58,top-3.39,d*.80,w*.072);
   box(0,side*w*.27,3.39,-d*.16,w*.33,(top-3.39)*.55,d*.60);
   box(2,-side*w*.38,3.39,0,w*.055,top-3.39,d*.76);
  }else if(['villa','atelier','factory','press','billboard'].includes(b.shape)){
   chamfer(0,-side*w*.18,3.39,0,w*.55,top-3.39,d*.90,w*.075);
   box(0,side*w*.25,3.39,-d*.22,w*.38,(top-3.39)*.70,d*.47);
   box(3,side*w*.23,3.39,d*.19,w*.35,(top-3.39)*.40,d*.32);
  }else{
   chamfer(0,0,3.39,-d*.09,w*.72,top-3.39,d*.74,w*.055);
   for(const s of [-1,1])box(0,s*w*.35,3.39,-d*.18,w*.22,(top-3.39)*.66,d*.56);
   box(1,0,3.39,d*.33,w*.56,(top-3.39)*.44,d*.24);
  }
 }
 // Roof identity follows the building's function, not its district.
 const rise=h-top;
 // A distinct roof silhouette per address within its existing collision envelope.
 const roofKind=roofStyle(b.shape),ridge=(seed%13-6)*.012,roofGain=.90+(seed%7)*.027,drift=(seed%2?1:-1)*(.018+(seed%5)*.006);
 if(roofKind==='dome'){
  frustum(1,0,top,0,w*.43,rise*.14,w*.43,20,d*.43,d*.43);
  const shoulder=.30+(seed%8)*.008;frustum(0,0,top+rise*.14,0,w*.43,rise*.34,w*shoulder,20,d*.43,d*shoulder);
  frustum(2,0,top+rise*.48,0,w*shoulder,rise*.40*roofGain,w*(.055+(seed%5)*.009),20,d*shoulder,d*(.055+(seed%5)*.009));
 }else if(roofKind==='spire'){
  const neck=.20+(seed%8)*.013,stage=.53+(seed%6)*.014;frustum(3,0,top,0,w*.34,rise*stage,w*neck,12,d*.34,d*neck);
  frustum(2,0,top+rise*stage,0,w*neck,rise*(1-stage),.035,8,d*neck,.035);
 }else if(roofKind==='gable'){
  const roof=pitchedRoofSupport(b),L=roof.x-roof.halfW,R=roof.x+roof.halfW,B=roof.z-roof.halfD,F=roof.z+roof.halfD;
  const a=[L,top,B],b0=[R,top,B],c=[R,top,F],e=[L,top,F];
  const r=[L,top+rise*.80*roofGain,roof.z+d*ridge],s=[R,top+rise*.80*roofGain,roof.z+d*ridge];
  g.face(4,[a,r,s,b0]);g.face(4,[e,c,s,r]);g.face(0,[a,e,r]);g.face(0,[b0,s,c]);
 }else if(roofKind==='terraces'){
  for(let i=0;i<3;i++){const scale=1-i*.20;box(i===1?1:0,w*drift*i,top+i*rise/3,d*ridge*i*.35,w*.86*scale,rise/3-.04,d*.80*scale)}
 }else if(roofKind==='sawtooth'){
  const roof=pitchedRoofSupport(b),step=roof.halfW*2/3,B=roof.z-roof.halfD,F=roof.z+roof.halfD;
  for(let i=0;i<3;i++){
   const x=roof.x-roof.halfW+i*step,x1=x+step*.97,y=top+rise*(.42+i*.18)*roofGain;
   g.face(3,[[x,top,B],[x,y,B],[x,y,F],[x,top,F]]);
   g.face(2,[[x,y,B],[x1,top,B],[x1,top,F],[x,y,F]]);
   g.face(0,[[x,top,B],[x1,top,B],[x,y,B]]);
   g.face(0,[[x,top,F],[x,y,F],[x1,top,F]]);
  }
 }else if(roofKind==='twin'){
  for(const side of [-1,1]){const y=side===1?top:top*.86;frustum(2,side*w*.24,y,0,w*.18,(h-y)*.77*roofGain,w*(.06+(seed%5)*.01),8,d*.34,d*.10)}
 }else if(roofKind==='canopy'){
  box(1,0,top,0,w*.92,.18,d*.90);
  frustum(4,0,top+.18,0,w*.43,rise*.38,w*.29,8,d*.43,d*.29);
  frustum(2,0,top+.18+rise*.38,0,w*.29,rise*.30,w*.17,8,d*.29,d*.17);
 }else{
  box(1,0,top,0,w*.91,.20,d*.88);
  const x=w*(drift*2-.08),z=d*(ridge-.06),height=rise*.65*roofGain;
  box(3,x,top+.20,z,w*.48,height,d*.54);
  box(2,x,top+.20+height,z,w*.53,.13,d*.58);
 }
 // Facade orders, side glazing, stone bases and light rails. No invented services.
 const lang=identity.id;
 appendFacadeWindows(g,b,lang);
 const colonnade=['monumental','civic','arcade','gallery','rotunda'].includes(lang),support=podiumSupportPlan(b);
 const columnCount=colonnade?6:4;
 for(let i=0;i<columnCount;i++){
  const x=(i-(columnCount-1)/2)*w*.82/(columnCount-1);
  if(Math.abs(x)<1.50)continue;
  // Cylindrical masonry supports belong to ceremonial architecture; studios
  // have square timber posts and research volumes vertical metallic fins.
  const y=support?support.capY:Math.min(top-.39,5.91),pole=support?support.capY-support.shaftY:Math.min(top-1.0,5.3);
  const localFront=round?d*.45*Math.sqrt(Math.max(.02,1-(x/(w*.45))**2)):front;
  box(1,x,.34,localFront,.36,support?.27:.25,.21);
  if(colonnade)frustum(1,x,.61,localFront-.04,.135,pole,.105,10,.135,.105);
  else box(lang==='residential'?4:2,x,.61,localFront-.04,lang==='research'?.105:.16,pole,.15);
  box(2,x,y,localFront,.34,.14,.20);
 }
 for(const side of [-1,1]){
  if(support){
   // Two half-lintels meet at the centre, atop the order and backed
   // directly by the masonry podium. Replaces two unsupported tall rails.
   box(2,side*support.beamSpan/4,support.beamY,support.beamZ,support.beamSpan/2,support.beamHeight,support.beamDepth);
   box(5,side*w*.39,support.beamY+.045,front,.30,.045,.20);
  }else{
   box(2,side*w*.46,.34,front,.17,Math.max(3,top-.65),.23);
   box(5,side*w*.39,3.55,front,.30,.13,.20);
  }
  box(1,side*1.14,.35,front,.28,2.50,.26);
 }
 if(family==='explore'||family==='finance'||family==='workspace')arch(2,0,2.83,front,1.30,.17,.26);
 else box(2,0,2.88,front,2.74,.19,.27);
 box(3,0,.35,front-.05,1.94,2.45,.12);
 box(2,0,2.79,front,.06, .08,.18);
 addHeritageFacade(g,b);
 return g;
}
export function appendSignatureBuilding(mesh,b){
 const g=signatureBuilding(b),start=mesh.p.length,normals=[];
 for(let j=0;j<g.parts.length;j++){
  const part=g.parts[j],mat=g.materials[j],color=materialColor(mat.color,mat.kind);
  const paneColors=mat.kind==='glass'&&part.paneFinishes?new Map([...part.paneFinishes].map(([i,v])=>[i,architecturalGlassColor(mat.color,v)])):null;
  for(let k=0;k<part.i.length;k+=3){
   const ids=part.i.slice(k,k+3).map(i=>i*3);
   const v=ids.map(i=>[part.p[i]+b.x,part.p[i+1],part.p[i+2]+b.z]);
   mesh.tri(v[0],v[1],v[2],paneColors?.get(part.i[k])||color);
   for(const i of ids)normals.push(...part.n.slice(i,i+3));
  }
 }
 (mesh.normalOverrides??=[]).push({start,normals:new Float32Array(normals)});
 return normals.length/9;
}
const align=n=>(n+3)&~3;
export function glbWriter(){
 const json={asset:{version:'2.0',generator:'xArtists Signature Collection',copyright:'Original project geometry, no third-party media'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 const arrays=[];let total=0;
 function accessor(array,type,componentType,target,minmax=false){
  const components={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type],index=json.bufferViews.length;
  const view={buffer:0,byteOffset:total,byteLength:array.byteLength};if(target)view.target=target;
  json.bufferViews.push(view);arrays.push(array);total+=align(array.byteLength);
  const a={bufferView:index,componentType,count:array.length/components,type};
  if(minmax){a.min=Array(components).fill(Infinity);a.max=Array(components).fill(-Infinity);for(let i=0;i<array.length;i++){const j=i%components;a.min[j]=Math.min(a.min[j],array[i]);a.max[j]=Math.max(a.max[j],array[i])}}
  json.accessors.push(a);return json.accessors.length-1;
 }
 function finish(){
  json.buffers[0].byteLength=total;
  const ascii=JSON.stringify(json).replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
  const j=Uint8Array.from(ascii,c=>c.charCodeAt(0)),size=align(j.length),bytes=new Uint8Array(28+size+total),d=new DataView(bytes.buffer),bin=20+size;
  for(const [offset,value] of [[0,0x46546c67],[4,2],[8,bytes.length],[12,size],[16,0x4e4f534a],[bin,total],[bin+4,0x004e4942]])d.setUint32(offset,value,true);
  bytes.fill(32,20,bin);bytes.set(j,20);
  arrays.forEach((a,i)=>bytes.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),bin+8+json.bufferViews[i].byteOffset));
  return bytes;
 }
 return {json,accessor,finish};
}
export function exportSignatureBuilding(b){
 const g=signatureBuilding(b),{json,accessor,finish}=glbWriter();
 json.materials=g.materials.map(m=>({name:m.name,pbrMetallicRoughness:{baseColorFactor:[...m.color,1],metallicFactor:m.metallic,roughnessFactor:m.roughness},...(m.kind==='light'?{emissiveFactor:m.color.map(v=>v*.65)}:{})}));
 const primitives=[];
 for(let i=0;i<g.parts.length;i++){
  const part=g.parts[i];if(!part.i.length)continue;if(part.p.length/3>=65536)throw Error('Index budget');
  primitives.push({attributes:{POSITION:accessor(new Float32Array(part.p),'VEC3',5126,34962,true),NORMAL:accessor(new Float32Array(part.n),'VEC3',5126,34962)},indices:accessor(new Uint16Array(part.i),'SCALAR',5123,34963),material:i,mode:4});
 }
 json.meshes.push({name:b.id,primitives});json.nodes.push({name:b.id,mesh:0});json.scenes[0].nodes.push(0);
 return finish();
}
