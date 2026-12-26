// Original exhibition: Galerie des matières, a different architectural family
// from the Archive nave. Real geometry; no images or third-party assets loaded.
import {materialColor} from './city-luxury.mjs';
export const materialGalleryId='museum-material-gallery';
const C=Object.freeze({
 floor:materialColor([.25,.285,.31],'marble'),stone:materialColor([.82,.77,.68],'limestone'),
 ivory:materialColor([.94,.89,.81],'marble'),walnut:materialColor([.26,.15,.09],'wood'),
 bronze:materialColor([.78,.53,.27],'metal'),teal:materialColor([.12,.52,.62],'glass'),
 cerulean:materialColor([.18,.34,.52],'glass'),light:materialColor([1,.88,.68],'light'),
 dark:materialColor([.10,.14,.18],'metal'),patina:materialColor([.33,.49,.40],'metal')
});
export function materialGalleryRoom(room){
 return {...room,height:4.55,materialScene:materialGalleryId,title:'Salle des matières · Galerie des transformations',desk:'Galerie des transformations',
  terminal:{x:0,z:-4.3},
  objects:[
   {kind:'material-confluence',x:-3.9,z:-.85,w:2.30,d:2.30,h:3.05},
   {kind:'material-prism',x:3.8,z:-.9,w:2.28,d:2.10,h:2.78},
   {kind:'material-patina',x:-4.7,z:-4.9,w:2.15,d:1.04,h:2.8}
  ],stationLabels:['Confluence · la taille du marbre','Prisme · matière et lumière','Patine · mémoire du bronze'],
  stationLocations:[{x:-1.9,z:-.85},{x:1.8,z:-.9},{x:-2.75,z:-4.9}]};
}
const P=(x,y,z)=>[x,y,z];
function band(m,x0,x1,y,z0,z1,color){m.quad(P(x0,y,z0),P(x0,y,z1),P(x1,y,z1),P(x1,y,z0),color);}
function rib(m,z,radius,base,depth,thick,c){
 // Flattened elliptic art-deco ribs, smoothed with 32 real sections.
 const n=32,point=(a,r,d)=>P(radius*Math.cos(a)*r,base+(radius*.23)*Math.sin(a)*r,z+d);
 for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n;
  const r=1-thick/radius;
  m.quad(point(a,1,-depth/2),point(b,1,-depth/2),point(b,r,-depth/2),point(a,r,-depth/2),c);
  m.quad(point(a,r,-depth/2),point(b,r,-depth/2),point(b,r,depth/2),point(a,r,depth/2),c);
  m.quad(point(a,r,depth/2),point(b,r,depth/2),point(b,1,depth/2),point(a,1,depth/2),c);
 }
}
export function addMaterialGalleryArchitecture(m,room){
 const {width:w,depth:d,height:h}=room,X=w/2,Z=d/2;
 m.box(0,-.15,0,w,.15,d,C.floor);
 // Large dark marble slabs with polished gold and ivory inlays.
 for(let x=-X+1;x<X;x+=2)band(m,x-.018,x+.018,.004,-Z+.12,Z-.12,C.bronze);
 for(let z=-Z+1;z<Z;z+=2)band(m,-X+.12,X-.12,.004,z-.018,z+.018,C.bronze);
 for(const side of [-1,1]){
  const x=side*X;
  band(m,side*1.35,side*1.39,.008,-Z+.20,Z-.20,C.bronze);
  band(m,side*1.43,side*1.76,.008,-Z+.20,Z-.20,C.ivory);
  m.box(x,0,0,.24,h,d,C.stone);
  m.box(x-side*.15,.06,0,.13,.45,d,C.walnut);
  m.box(x-side*.19,.51,0,.10,.045,d,C.bronze);
  m.box(x-side*.18,h-.55,0,.24,.14,d,C.bronze);
  // Art deco recessed bays and strip-lit panels behind sculptures.
  for(const z of [-5.4,-1.8,1.8,5.4]){
   m.box(x-side*.14,.55,z,.08,Math.min(3.55,h-.94),3.3,C.walnut);
   m.box(x-side*.20,.68,z,.06,Math.min(3.30,h-1.10),3.0,C.stone);
   for(const dz of [-1.52,1.52]){
    m.box(x-side*.25,.6,z+dz,.10,3.45,.055,C.bronze);
    m.box(x-side*.25,.72,z+dz*.91,.06,3.15,.095,C.light);
   }
   for(let j=0;j<5;j++){
    const inner=x-side*.26,off=(j-2)*.34;
    m.box(inner,1.08+Math.abs(j-2)*.17,z+off,.055,2.38-Math.abs(j-2)*.24,.045,C.bronze);
   }
  }
 }
 m.box(0,0,-Z,w,h,.18,C.stone);
 m.box(0,.1,-Z+.16,w,.38,.12,C.walnut);
 m.box(0,h-.3,-Z+.16,w,.09,.13,C.bronze);
 // Complete curved roof with two light slots; no missing black exterior wall.
 const roofX=X-.25,base=h-roofX*.23-.12;
 for(let j=0;j<40;j++){const a=Math.PI*j/40,b=Math.PI*(j+1)/40;
  const A=(q,z)=>P(roofX*Math.cos(q),base+roofX*.23*Math.sin(q),z);
  m.quad(A(a,-Z),A(b,-Z),A(b,Z),A(a,Z),j>=17&&j<=22?C.light:C.stone);
 }
 for(const z of [-6.6,-3.3,0,3.3,6.6]){
  rib(m,z,roofX,base,.20,.14,C.ivory);
  rib(m,z-.13,roofX,base,.045,.045,C.bronze);
 }
 // Front vestibule remains open at the door; the existing real swinging
 // door geometry is appended by the continuous museum world.
 const sideW=(w-2.6)/2;
 for(const s of [-1,1])m.box(s*(1.3+sideW/2),0,Z-.14,sideW,1.0,.22,C.stone);
 m.box(0,3.28,Z-.14,2.88,.18,.33,C.bronze);
 // Three suspended geometric hollow light frames, detailed and finite.
 for(const z of [-3.9,0,3.9]){
  const y=h-.78;
  m.box(0,y+.04,z,.06,.60,.06,C.bronze);
  for(let k=0;k<8;k++){const a=k*Math.PI/4,b=(k+1)*Math.PI/4,r=1.1;
   const a0=P(Math.cos(a)*r,y,z+Math.sin(a)*r),b0=P(Math.cos(b)*r,y,z+Math.sin(b)*r),
    a1=P(Math.cos(a)*(r-.09),y,z+Math.sin(a)*(r-.09)),b1=P(Math.cos(b)*(r-.09),y,z+Math.sin(b)*(r-.09));
   m.quad(a0,b0,b1,a1,C.light);
  }
  m.prism(0,y-.04,z,.22,.07,C.bronze,12,.18);
 }
}
function pedestal(m,o,h=.63){
 m.box(o.x,0,o.z,o.w*.92,h,o.d*.91,C.ivory);
 m.box(o.x,.04,o.z,o.w*.97,.075,o.d*.95,C.bronze);
 m.box(o.x,h,o.z,o.w*.97,.07,o.d*.95,C.walnut);
}
function ribbonSculpture(m,o){
 pedestal(m,o);
 // A real smooth sculptural ribbon given thickness, two intersecting spirals
 // around one vertical axis. All faces fit inside the collision envelope.
 const N=78,W=.44,T=.055,H=2.24,base=.70;
 const v=(i,side,face,phase)=>{
  const t=i/N,a=t*Math.PI*2.7+phase,r=.55+.23*Math.sin(Math.PI*t),half=W*.5*(.72+.28*Math.sin(Math.PI*t));
  const radial=r+half*side;
  return P(o.x+Math.cos(a)*radial+Math.sin(a)*T*face,base+H*t+side*.12*Math.sin(a),o.z+Math.sin(a)*radial-Math.cos(a)*T*face);
 };
 for(const phase of [0,Math.PI])for(let i=0;i<N;i++){
  for(const face of [-1,1])m.quad(v(i,-1,face,phase),v(i+1,-1,face,phase),v(i+1,1,face,phase),v(i,1,face,phase),C.ivory);
  for(const side of [-1,1])m.quad(v(i,side,-1,phase),v(i+1,side,-1,phase),v(i+1,side,1,phase),v(i,side,1,phase),C.stone);
 }
 for(let i=0;i<36;i++){const a=i*Math.PI/18,b=(i+1)*Math.PI/18,r=.82;const p=(q,t)=>P(o.x+Math.cos(q)*t,.777,o.z+Math.sin(q)*t);m.quad(p(a,r),p(b,r),p(b,r-.04),p(a,r-.04),C.bronze);}
}
function crystalSculpture(m,o){
 pedestal(m,o,.58);
 // Five individually cut, irregular crystal prisms with top facets, metal
 // collar and base. Actual shape not a translucent screenshot.
 const crystals=[[-.42,-.22,.31,1.80,0],[.28,-.35,.27,1.45,.29],[.43,.20,.34,1.32,.68],[-.27,.37,.31,1.13,.14],[.04,.02,.38,2.10,.42]];
 for(const [dx,dz,r,H,rot] of crystals){
  const n=6,base=.66,y=base+H,top=y-.37;
  const p=(j,R,Y)=>P(o.x+dx+R*Math.cos(rot+j*Math.PI*2/n),Y,o.z+dz+R*Math.sin(rot+j*Math.PI*2/n));
  for(let i=0;i<n;i++){
   const col=(i+Math.round(rot*5))%3===0?C.cerulean:C.teal;
   m.quad(p(i,r,base),p(i+1,r,base),p(i+1,r,top),p(i,r,top),col);
   m.tri(p(i,r,top),p(i+1,r,top),P(o.x+dx+.10,y,o.z+dz-.045),col);
  }
  m.prism(o.x+dx,base,o.z+dz,r*1.04,.055,C.bronze,n,r*.97);
 }
}
function patinaSculpture(m,o){
 pedestal(m,o,.38);
 m.box(o.x,.45,o.z-.24,o.w*.89,2.24,.15,C.walnut);
 m.box(o.x,2.68,o.z-.22,o.w*.95,.08,.23,C.bronze);
 const x0=o.x-o.w*.40,y0=.58,cols=10,rows=12,sx=o.w*.8/cols,sy=2.02/rows;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=x0+(col+.5)*sx,y=y0+(row+.5)*sy,phase=col*.83+row*.53,h=.08+.09*(.5+.5*Math.sin(phase));
  const z=o.z-.12,c=(row+col)%5===0?C.patina:C.bronze,
   a=P(x-sx*.46,y-sy*.46,z),b=P(x+sx*.46,y-sy*.46,z),d=P(x+sx*.46,y+sy*.46,z),e=P(x-sx*.46,y+sy*.46,z),q=P(x,y,z+h);
  m.tri(a,b,q,c);m.tri(b,d,q,c);m.tri(d,e,q,c);m.tri(e,a,q,c);
 }
 for(const s of [-1,1])m.box(o.x+s*o.w*.473,.44,o.z-.22,.075,2.30,.19,C.bronze);
}
export function addMaterialGalleryObject(m,object){
 switch(object?.kind){
  case 'material-confluence':ribbonSculpture(m,object);return true;
  case 'material-prism':crystalSculpture(m,object);return true;
  case 'material-patina':patinaSculpture(m,object);return true;
  default:return false;
 }
}
