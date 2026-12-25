// Original skyline sculpture behind the coastal esplanade. The original
// three matching monuments now have a separate pedestrian access extension.
export const silverMoon={id:'silver-moon',name:'La Lune d’argent',door:{x:109,z:80}};
const ink=[.20,.17,.3];
const finish=(color,kind,roughness=.58,metal=0)=>Object.assign(color,{material:[kind,roughness,metal]});
const alabaster=finish([.76,.75,.80],11),crystal=finish([.37,.46,.66],11,.42,.18),gold=finish([.84,.63,.36],4,.31,.76);
const lantern=finish([1,.76,.49],6);
export const lunarTowerOffsets=Object.freeze([-12,0,12]);
// Original redrawing of the descriptive blazon attributed to the name Tuduri,
// catalogue reference 43355. No claim about a specific branch or original seal.
export function addTuduriRelief(m,x,y,z,size=1,axis='z'){
 const P=(u,v,d=0)=>axis==='x'?[x-d*size,y+v*size,z+u*size]:[x+u*size,y+v*size,z-d*size];
 const gold=[.93,.72,.28],gules=[.53,.08,.14],ivory=[.90,.91,.98];
 const quad=(u,v,w,h,d,c)=>m.quad(P(u,v,d),P(u+w,v,d),P(u+w,v+h,d),P(u,v+h,d),c);
 const outline=[[-.5,.51],[.5,.51],[.49,-.05],[.37,-.29],[0,-.55],[-.37,-.29],[-.49,-.05]];
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length];
  m.tri(P(0,0),P(...a),P(...b),gold);
  m.tri(P(0,0,.01),P(a[0]*.91,a[1]*.92,.01),P(b[0]*.91,b[1]*.92,.01),gules);
 }
 for(const u of [-.29,0,.29]){
  quad(u-.074,-.228,.148,.22,.025,gold);
  quad(u-.10,-.04,.20,.067,.025,gold);
  for(const off of [-.10,-.017,.066])quad(u+off,.02,.034,.045,.025,gold);
  quad(u-.016,-.228,.032,.087,.03,gules);
  quad(u-.011,-.06,.022,.032,.03,gules);
 }
 let A=null,B=null;
 for(let i=0;i<=12;i++){
  const u=(i/6-1),k=Math.sqrt(Math.max(0,1-u*u));
  const C=P(u*.179,.357-k*.16,.028),D=P(u*.179,.357-k*.070,.028);
  if(A)m.quad(A,C,D,B,ivory);
  A=C;B=D;
 }
}
// Repeat the same crenellated silhouette, opening and arrow slit across all
// three towers, as on the game's reconstruction of the attributed coat of arms.
export function addLunarTower(m,x,z){
 const stone=finish([.90,.73,.47],11),band=finish([.95,.80,.58],11);
 const mortar=finish([.56,.43,.29],11),recess=finish([.14,.085,.081],11);
 const depth=6.9,w=6.85,front=z-depth/2,y0=2.8;
 // Keep the exact original outer silhouette. Split only the entrance end
 // into stone side masses and lintel; the arch is a real 1.7m recess.
 const recessDepth=1.7,shaftTop=y0+15.55;
 m.box(x,y0,z+recessDepth/2,w,15.55,depth-recessDepth,stone);
 for(const side of [-1,1])m.box(x+side*(w/4+.60),y0,front+recessDepth/2,w/2-1.20,15.55,recessDepth,stone);
 m.box(x,7.30,front+recessDepth/2,2.4,shaftTop-7.30,recessDepth,stone);
 // A real inset mineral back wall and warm lintel light provide depth
 // cues at the threshold; nothing fills the exterior arch opening.
 m.box(x,y0,front+1.65,2.28,4.42,.06,mortar);
 m.box(x,6.75,front+1.44,.58,.12,.19,lantern);
 m.box(x,y0,z+recessDepth/2,w+.32,.37,depth+.34-recessDepth,band);
 for(const side of [-1,1])m.box(x+side*((w+.32)/4+.60),y0,front+(recessDepth-.34)/2,(w+.32)/2-1.20,.37,recessDepth+.34,band);
 m.box(x,18.35,z,w+.32,.25,depth+.32,band);
 m.box(x,18.60,z,w+.98,.55,depth+.98,stone);
 m.box(x,19.15,z,w+1.06,1.30,depth+1.06,stone);
 m.box(x,20.45,z,w+1.10,.24,depth+1.10,band);
 const roof=20.69;
 for(const u of [-2.99,0,2.99]){
  for(const a of [-1,1]){
   m.box(x+u,roof,z+a*3.39,1.65,1.36,1.25,stone);
   m.box(x+u,roof+1.36,z+a*3.39,1.77,.16,1.37,band);
  }
  if(u===0)for(const a of [-1,1]){
   m.box(x+a*3.38,roof,z,1.25,1.36,1.64,stone);
   m.box(x+a*3.38,roof+1.36,z,1.37,.16,1.76,band);
  }
 }
 // Fine masonry and small bracket shadows; the sash stays below the roofline.
 for(let i=0;i<13;i++){
  const y=3.45+i*1.12;
  const l=x-w/2+.05,r=x+w/2-.05,f=front-.013,hi=y+.030;
  if(y<7.30){m.quad([l,y,f],[x-1.2,y,f],[x-1.2,hi,f],[l,hi,f],mortar);m.quad([x+1.2,y,f],[r,y,f],[r,hi,f],[x+1.2,hi,f],mortar);}
  else m.quad([l,y,f],[r,y,f],[r,hi,f],[l,hi,f],mortar);
  for(const a of [-1,1]){
   const edge=x+a*(w/2+.013),near=front+.05,far=z+depth/2-.05;
   m.quad([edge,y,near],[edge,y,far],[edge,hi,far],[edge,hi,near],mortar);
  }
 }
 for(const u of [-2.75,-1.38,0,1.38,2.75])m.box(x+u,17.92,front-.075,.26,.45,.28,band);
 const D=(u,y,raise=0)=>[x+u,y,front-.055-raise];
 // True open arch ring, not an opaque decorative doorway plate. Fill the
 // small spandrel behind the ring while preserving its curved opening.
 for(let i=0;i<12;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12,P=(t,r)=>D(Math.cos(t)*r,6.1+Math.sin(t)*r,.024);
  m.quad(P(a,1.57),P(b,1.57),P(b,1.20),P(a,1.20),band);
  const A=P(a,1.2),B=P(b,1.2);m.quad([A[0],A[1],front],[B[0],B[1],front],[B[0],7.30,front],[A[0],7.30,front],stone);
 }
 for(const u of [-1.46,1.46])m.box(x+u,3.13,front-.16,.19,2.99,.18,stone);
 m.box(x,6.10+1.38,front-.16,.30,.31,.20,band);
 m.box(x,12.7,front-.045,.91,2.22,.10,band);
 m.box(x,13.03,front-.114,.42,1.58,.075,recess);
 m.box(x,12.73,front-.162,1.09,.23,.23,band);
 for(const side of [-1,1]){
  const tx=x+side*2.35;
  m.box(tx,2.88,front-.37,.32,.82,.32,mortar);
  m.box(tx,3.70,front-.37,.19,.28,.19,lantern);
  m.box(tx,3.98,front-.37,.33,.13,.33,band);
 }
}
export function addSilverMoon(m){
 const {x,z}=silverMoon.door;
 const bank=z+47,waterY=-.16;
 const flat=(x0,x1,y,z0,z1,col)=>m.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],col);
 // Travertine terrace: every decorative detail on the walkable portion is flush.
 m.box(x,-.09,z+1.6,18,.13,13,ink);
 m.box(x,.042,z+1.6,16,.014,11,alabaster);
 for(let i=0;i<8;i++)m.box(x,.057,z-3.52+i*1.43,15.85,.004,.022,ink);
 for(const dx of [-7.65,7.65]){
  m.box(x+dx,.062,z+1.6,.083,.012,10.6,gold);
  m.box(x+dx*.94,.061,z+1.6,.035,.01,10.6,gold);
 }
 for(const dz of [-3.61,6.81])m.box(x,.061,z+dz,15.38,.014,.078,gold);
 // Inlaid celestial compass; geometry follows the terrace instead of obscuring play.
 const ring=(r,w,y,col)=>{
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18,b=(i+1)*Math.PI/18,p=(t,R)=>[x+Math.cos(t)*R,y,z+1.3+Math.sin(t)*R];
   m.quad(p(a,r),p(b,r),p(b,r-w),p(a,r-w),col);
  }
 };
 ring(3.13,.052,.074,gold);ring(2.84,.021,.073,ink);ring(.50,.055,.075,gold);
 for(let i=0;i<8;i++){
  const t=i*Math.PI/4,P=(r,d=0)=>[x+r*Math.cos(t)-d*Math.sin(t),.077,z+1.3+r*Math.sin(t)+d*Math.cos(t)];
  m.tri(P(.52),P(1.05,.17),P(i%2?2.16:2.73),i%2?crystal:gold);
  m.tri(P(.52),P(i%2?2.16:2.73),P(1.05,-.17),ink);
 }
 m.box(x+5.5,.068,z+2.55,1.35,1.23,.25,ink);
 m.box(x+5.5,1.30,z+2.55,1.42,.066,.31,gold);
 addTuduriRelief(m,x+5.5,.99,z+2.40,.98);

 // The terrace leads visually into the embankment instead of a bare ground strip.
 flat(x-6.1,x+6.1,.050,z+7.13,z+17.9,crystal);
 for(const side of [-1,1])flat(x+side*5.45-.038,x+side*5.45+.038,.054,z+7.14,z+17.9,gold);
 for(let i=0;i<5;i++)flat(x-6.09,x+6.09,.053,z+8+i*2.08,z+8.025+i*2.08,ink);
 // Tidal pool and low, warm embankment lights, all beyond the playable city.
 flat(x-37,x+37,waterY,z+18.3,bank+12,finish([.055,.16,.29],13));
 for(let k=0;k<38;k++){
  const q=(k*43%97)/97,t=(k*31%97)/97,zz=z+18.6+27*q,dx=Math.sin(k*2.39)*25;
  const length=1.5+5*t,xx=x+dx;
  flat(xx-length/2,xx+length/2,waterY+.008,zz,zz+.05+t*.10,k%5===0?finish([.37,.32,.29],13):finish([.13,.25,.37],13));
 }
 for(let i=0;i<3;i++){
  m.box(x,-.2+i*.14,z+18.6+i*.7,39,.14,2.1,i%2?crystal:ink);
 }
 for(const sign of [-1,1]){
  const tx=x+sign*21;
  m.box(tx,-.2,bank-5,3.8,.46,15,alabaster);
  for(let j=0;j<4;j++){
   const q=bank-11+j*3;
   m.prism(tx,.25,q,.55,.26,gold,8);
   m.prism(tx,.51,q,.20,1.2,ink,8,.16);
   m.prism(tx,1.71,q,.34,.23,lantern,8);
   m.prism(tx,1.94,q,.37,.15,gold,8,.24);
  }
 }
 m.box(x,-.33,bank,42,1.95,21,ink);
 m.box(x,1.60,bank,41,.16,20,alabaster);
 m.box(x,1.77,bank,39,.28,18,crystal);
 for(let i=0;i<3;i++)m.box(x,1.32+i*.134,bank-10.2,7+i*.40,.12,.52,alabaster);
 const plinth=(at,w)=>{
  m.box(at,1.94,bank,w,.86,w,alabaster);
  m.box(at,2.20,bank,w+.15,.085,w+.15,gold);
 };
 // The crest defines the massing: three matching gold-toned towers in one row.
 for(const offset of lunarTowerOffsets){
  plinth(x+offset,8.35);
  addLunarTower(m,x+offset,bank);
 }
 const cy=39,cz=bank+13,R=8.5,n=46;
 const p=(a,flatten=1)=>[x+Math.cos(a)*R,cy+Math.sin(a)*R*flatten,cz];
 const core=finish([.90,.92,1],12),edge=finish([.60,.72,.92],12);
 for(let i=0;i<n;i++){
  const a=Math.PI+i*Math.PI/n,b=Math.PI+(i+1)*Math.PI/n;
  m.quad(p(a,.96),p(b,.96),p(b,.45),p(a,.45),core);
  m.quad(p(a),p(b),p(b,.96),p(a,.96),edge);
 }

}
