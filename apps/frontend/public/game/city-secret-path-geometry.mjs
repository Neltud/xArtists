// Original low-budget rural geometry. Open road, poles and cables grow with
// the same daily state used by collision. Future lane is fenced rough soil.
// The decorative lunar horizon is beyond the playable boundary.
import {secretPathSite,secretPathCenter,secretPathSession,secretPathFixtures,secretPathClosedRect,SECRET_PATH_HALF_WIDTH,SECRET_PATH_STEP,SECRET_PATH_SEGMENTS} from './city-secret-path.mjs';
import {materialColor,foliageColor} from './city-luxury.mjs';
const M=materialColor,grass=M([.26,.34,.19],'stone'),grassDark=M([.19,.28,.15],'stone'),soil=M([.42,.34,.24],'stone'),gravel=M([.43,.42,.35],'paving'),road=M([.29,.29,.26],'asphalt'),wood=M([.30,.23,.17],'wood'),wire=M([.13,.14,.13],'metal'),iron=M([.35,.35,.30],'metal'),bar=M([.76,.55,.31],'wood'),moon=M([.95,.90,.70],'light');
function strip(m,a,b,lo,hi,y,c){
 const A=secretPathCenter(a),B=secretPathCenter(b);
 m.quad([a,y,A+lo],[b,y,B+lo],[b,y,B+hi],[a,y,A+hi],c);
}
function tube(m,a,b,r,c,sides=5){
 const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d);if(l<1e-6)return;const u=d.map(v=>v/l),ref=Math.abs(u[1])>.9?[1,0,0]:[0,1,0],
 v=[u[1]*ref[2]-u[2]*ref[1],u[2]*ref[0]-u[0]*ref[2],u[0]*ref[1]-u[1]*ref[0]],n=Math.hypot(...v),V=v.map(x=>x/n),W=[u[1]*V[2]-u[2]*V[1],u[2]*V[0]-u[0]*V[2],u[0]*V[1]-u[1]*V[0]];
 const P=(p,i)=>{const t=i*2*Math.PI/sides;return p.map((x,j)=>x+r*(V[j]*Math.cos(t)+W[j]*Math.sin(t)))};
 for(let i=0;i<sides;i++)m.quad(P(a,i),P(a,i+1),P(b,i+1),P(b,i),c);
}
function tree(m,q){
 const h=q.index===0?5.0:3.0+(q.index%3)*.65,r=q.index===0?1.40:1.04+(q.index%2)*.24,x=q.x,z=q.z;
 m.prism(x,.05,z,.22,h*.75,wood,7,.10);
 for(let i=0;i<4;i++){const a=i*2.39+q.index,b=[x+r*.62*Math.cos(a),h*.82,z+r*.62*Math.sin(a)];
  tube(m,[x,h*.46,z],b,.058,wood,5);
  if(q.index===0)for(const s of [-1,1])tube(m,b,[b[0]+s*.43*Math.cos(a+.9),b[1]+.67,b[2]+s*.43*Math.sin(a+.9)],.026,wood,4);
  const c=foliageColor([.17+i*.017,.30+i*.018,.16],h*.45,.86);
  m.prism(b[0],h*.68,b[2],r*.50,h*.31,c,8,r*.77);m.prism(b[0],h*.99,b[2],r*.77,h*.21,c,8,r*.16);
 }
 m.prism(x,h*.83,z,r*.58,h*.37,foliageColor([.23,.38,.20],h*.45,1),9,r*.15);
}
export function addSecretPath(m,state=secretPathSession){
 const {startX,endX}=secretPathSite;
 // Small existing-ground entrance apron joins the first daily section.
 strip(m,startX+2,startX,-2.8,2.8,.044,gravel);strip(m,startX+2,startX,-SECRET_PATH_HALF_WIDTH,SECRET_PATH_HALF_WIDTH,.065,road);
 // Unpaved rural fields, in front of existing edge terrain, not a new city grid.
 for(let i=0;i<SECRET_PATH_SEGMENTS;i++){
  const a=startX-i*SECRET_PATH_STEP,b=a-SECRET_PATH_STEP;
  strip(m,a,b,-5.7,10.6,.018,i%2?grass:grassDark);
  for(let k=0;k<4;k++)strip(m,a-.3,b+.3,5.1+k*1.25,5.22+k*1.25,.021,grassDark);
  if(i>=state.open){strip(m,a,b,-SECRET_PATH_HALF_WIDTH,SECRET_PATH_HALF_WIDTH,.040,soil);continue}
  for(let j=0;j<4;j++){
   const A=a-j*SECRET_PATH_STEP/4,B=A-SECRET_PATH_STEP/4;
   strip(m,A,B,-2.8,2.8,.044,gravel);strip(m,A,B,-SECRET_PATH_HALF_WIDTH,SECRET_PATH_HALF_WIDTH,.065,road);
   strip(m,A,B,-2.18,-1.98,.067,gravel);strip(m,A,B,1.98,2.18,.067,gravel);
  }
  // Right hedge mass is below eye height; trunks are separately collidable.
  for(let j=0;j<4;j++){
   const x=a-1.1-j*1.85,z=secretPathCenter(x)-3.4;
   m.prism(x,.04,z,.53,.44,foliageColor([.20,.34,.18],.08,.40),7,.67);
   m.prism(x,.48,z,.67,.40+(j%2)*.12,foliageColor([.23,.38,.18],.12,.53),7,.14);
  }
 }
 const fixtures=secretPathFixtures(state),poles=fixtures.filter(q=>q.kind==='pole');
 for(const q of fixtures){
  if(q.kind==='tree'){tree(m,q);continue}
  if(q.kind==='bollard'){m.prism(q.x,.045,q.z,.14,.65,wood,8,.13);continue}
  const h=4.4-(q.index%3)*.12;m.prism(q.x,.04,q.z,.19,h,wood,8,.10);
  m.box(q.x,h-.18,q.z,.12,.14,1.0,iron);
  for(const s of [-1,0,1])m.prism(q.x,h-.07,q.z+s*.39,.055,.12,iron,6,.035);
 }
 for(let i=1;i<poles.length;i++)for(const s of [-1,0,1]){
  const a=poles[i-1],b=poles[i],p=t=>[a.x+(b.x-a.x)*t,4.4-((a.index%3)*.12)*(1-t)-((b.index%3)*.12)*t-.58*Math.sin(Math.PI*t),a.z+(b.z-a.z)*t+s*.39];
  for(let j=0;j<10;j++)tube(m,p(j/10),p((j+1)/10),.018,wire,4);
 }
 const closed=secretPathClosedRect(state);
 if(closed){
  const [x0,z0,x1,z1]=closed;
  // A low wooden perimeter follows the exact reserved rectangle. Rails sit
  // just inside its collision boundary; no fence or blocked land outside it.
  function fence(ax,az,bx,bz,height=.62){
   const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),posts=Math.max(1,Math.ceil(length/4));
   if(length<.1)return;
   for(let j=0;j<=posts;j++){const t=j/posts;m.box(ax+dx*t,.04,az+dz*t,.12,height+.18,.12,wood)}
   m.box((ax+bx)/2,height,(az+bz)/2,Math.max(.09,Math.abs(dx)),.09,Math.max(.09,Math.abs(dz)),bar);
  }
  const inset=.08,xFront=x1-inset,xBack=x0+inset,zNorth=z0+inset,zSouth=z1-inset,z=secretPathCenter(x1);
  // Side fields and lane all share the same visible frontier. The central
  // double rail keeps the construction gate identifiable along the road.
  fence(xFront,zNorth,xFront,z-2.2);fence(xFront,z+2.2,xFront,zSouth);
  fence(xFront,z-2.2,xFront,z+2.2,.88);
  m.box(xFront,.40,z,.11,.11,4.4,bar);
  fence(xBack,zNorth,xFront,zNorth);fence(xBack,zSouth,xFront,zSouth);fence(xBack,zNorth,xBack,zSouth);
 }
 // Warm circular moon, a scenic authored object rather than sky-data claim.
 const mx=endX-30,my=9.0,mz=secretPathCenter(endX)-3.0,R=3.9;
 for(let i=0;i<40;i++){const a=i*Math.PI/20,b=(i+1)*Math.PI/20;m.tri([mx,my,mz],[mx,my+R*Math.cos(a),mz+R*Math.sin(a)],[mx,my+R*Math.cos(b),mz+R*Math.sin(b)],moon);}
}
