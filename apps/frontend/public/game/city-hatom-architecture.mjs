import {materialColor} from './city-luxury.mjs';
// Original institutional architecture, inspired by French stone architecture.
// A static exterior only: no change to the authored building envelope, door,
// collision, room program, sign mounts or financial-service handoff.
export function addHatomArchitecture(m,b){
 if(b?.id!=='hatom')return false;
 const {x,z,w,depth:d,height:h}=b;
 const stone=materialColor([.83,.77,.66],'limestone'),pale=materialColor([.92,.86,.75],'limestone'),shadow=materialColor([.63,.57,.48],'limestone');
 const mortar=materialColor([.69,.63,.54],'limestone'),basement=materialColor([.56,.54,.50],'limestone'),glass=materialColor([.27,.36,.41],'glass'),reveal=materialColor([.19,.22,.24],'metal'),mullion=materialColor([.72,.72,.69],'metal'),slate=materialColor([.22,.27,.32],'stone'),slateLight=materialColor([.29,.34,.39],'stone'),slateDark=materialColor([.18,.22,.27],'stone');
 const front=z+d/2,back=z-d/2,left=x-w/2,right=x+w/2;
 // Core set just behind the physically modelled ashlar face. Ground entry
 // has a deep central shadow reveal; the existing powered gate remains in front.
 m.box(x,0,z,w-.46,.56,d-.46,basement);
 m.box(x,5.25,z,w-.48,4.90,d-.48,mortar);
 const wing=(w-.48-3.1)/2;
 for(const s of [-1,1])m.box(x+s*(1.55+wing/2),.56,z,wing,4.69,d-.48,mortar);
 m.box(x,.56,z-.32,3.10,4.69,d-1.10,mortar);
 // Four outward faces share the building envelope, not the south doorway axis.
 const faces=[{axis:'z',sign:1,length:w,plane:front},{axis:'z',sign:-1,length:w,plane:back},{axis:'x',sign:1,length:d,plane:right},{axis:'x',sign:-1,length:d,plane:left}];
 function box(f,u,y,inset,ww,hh,depth,c){
  if(f.axis==='z')m.box(x+u,y,f.plane-f.sign*inset,ww,hh,depth,c);
  else m.box(f.plane-f.sign*inset,y,z+u,depth,hh,ww,c);
 }
 for(const f of faces){
  const south=f.axis==='z'&&f.sign===1,len=f.length;
  // Actual raised masonry courses, staggered joints, relief wholly inside
  // the conservative collision rectangle; no new sidewalk obstacles.
  for(let row=0;row<10;row++){
   const y=.63+row*.91,step=1.48;
   for(let a=-len/2+.24-(row%2)*step/2;a<len/2-.24;a+=step){
    const l=Math.max(-len/2+.24,a),r=Math.min(len/2-.24,a+step-.037);
    if(r-l<.07)continue;
    const c=(row+Math.round((a+len/2)/step))%5===0?pale:stone;
    // Keep the south lower central entry niche free of protruding stone.
    if(south&&y<3.75&&l<1.53&&r>-1.53){if(l<-1.53)box(f,(l-1.53)/2,y,.16,-1.53-l,.865,.10,c);if(r>1.53)box(f,(r+1.53)/2,y,.16,r-1.53,.865,.10,c);}
    else box(f,(l+r)/2,y,.16,r-l,.865,.10,c);
   }
  }
  // Soubassement, string course, architrave: all four profiles stack.
  for(const [y,hh,depth,c] of [[.06,.16,.28,basement],[.38,.13,.20,shadow],[.53,.11,.21,pale],[5.16,.14,.23,shadow],[5.30,.13,.25,pale],[9.70,.20,.25,shadow],[9.90,.14,.28,pale],[10.04,.18,.29,stone]]){
   if(south&&y<.7){for(const s of [-1,1])box(f,s*(len/2+1.56)/2,y,.15,len/2-1.56,hh,depth,c);}
   else box(f,0,y,.15,len-.04,hh,depth,c);
  }
  // Raised rusticated corner quoins (visible alternate courses).
  for(const s of [-1,1])for(let row=0;row<10;row++)box(f,s*(len/2-.40),.65+row*.91,.073,row%2?.54:.69,.78,.13,row%2?pale:stone);
  function bay(u,y,ww,hh,cap){
   // Dark well lies behind the moulded four edges and true inset mullions.
   box(f,u,y,.070,ww,hh,.045,reveal);
   box(f,u,y+.105,.038,ww-.19,hh-.21,.029,glass);
   for(const s of [-1,1])box(f,u+s*(ww/2+.051),y-.065,.060,.16,hh+.14,.12,pale);
   box(f,u,y-.12,.063,ww+.29,.13,.124,shadow);
   box(f,u,y+hh-.015,.061,ww+.29,.15,.12,pale);
   box(f,u,y+.11,.012,.056,hh-.22,.024,mullion);
   box(f,u,y+hh*.58,.012,ww-.20,.049,.024,mullion);
   if(cap){box(f,u,y+hh+.135,.074,ww+.40,.10,.14,shadow);box(f,u,y+hh+.215,.080,ww+.54,.078,.15,pale);}
  }
  if(south){
   // Central bay on upper level, aligned flank windows on both levels.
   for(const u of [-4.18,-2.62,2.62,4.18])bay(u,3.02,1.08,1.92,false);
   for(const u of [-4.18,-2.62,0,2.62,4.18])bay(u,6.12,u===0?1.52:1.08,2.66,true);
   // South central pair of shallow pilasters frame the upper bay.
   for(const s of [-1,1]){
    box(f,s*1.50,5.49,.082,.34,3.95,.16,stone);
    box(f,s*1.50,5.45,.073,.53,.18,.14,shadow);
    box(f,s*1.50,9.34,.073,.53,.17,.14,pale);
   }
  }else if(f.axis==='z'){
   // Symmetrical rear: wider service bays, no second automatic entrance.
   for(const u of [-4.03,-1.42,1.42,4.03]){bay(u,1.30,1.24,2.86,true);bay(u,6.12,1.24,2.65,false);}
  }else{
   // East: three wider windows each storey. West: two paired narrow bays.
   const us=f.sign===1?[-2.85,0,2.85]:[-3.2,-1.10,1.10,3.2];
   for(const u of us){bay(u,1.30,f.sign===1?1.33:.94,2.86,false);bay(u,6.12,f.sign===1?1.33:.94,2.65,true);}
  }
 }
 // Segmental central roof pediment, full stone tympanum with stepped cornice.
 const pedY=10.05,pedW=5.45,steps=16,pz=front-.025;
 const curve=(i,rise)=>{const u=i/steps;return [x+(u-.5)*pedW,pedY+rise*4*u*(1-u),pz];};
 for(let i=0;i<steps;i++){
  const a=curve(i,1.24),b=curve(i+1,1.24),c=curve(i+1,1.05),e=curve(i,1.05);
  m.quad(e,c,[c[0],pedY-.025,pz],[e[0],pedY-.025,pz],stone);
  m.quad(a,b,c,e,pale);
  m.quad(a,[a[0],a[1],pz-.20],[b[0],b[1],pz-.20],b,shadow);
 }
 m.box(x,9.94,pz-.115,pedW+.04,.15,.22,pale);
 // Mansard: real sloping polygonal roof with layered slate rows, h exactly
 // capped by the authored 15m height. No geometry crosses the footprint.
 function ring(y,ww,dd){return [[x-ww/2,y,z-dd/2],[x+ww/2,y,z-dd/2],[x+ww/2,y,z+dd/2],[x-ww/2,y,z+dd/2]];}
 const a=ring(10.21,w-.05,d-.05),b2=ring(13.45,w-2.95,d-2.80),c2=ring(h-.13,w-4.9,d-5.0);
 const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
 function roofBetween(lo,hi,n){
  for(let f=0;f<4;f++){
   const j=(f+1)%4;
   for(let row=0;row<n;row++){
    const t=row/n,u=(row+1)/n,at=lerp(lo[f],hi[f],t),bt=lerp(lo[j],hi[j],t),ct=lerp(lo[j],hi[j],u),dt=lerp(lo[f],hi[f],u);
    m.quad(at,bt,ct,dt,row%3===0?slateLight:slate);
    const v=Math.min(u,t+.018);
    m.quad(at,bt,lerp(lo[j],hi[j],v),lerp(lo[f],hi[f],v),slateDark);
   }
  }
 }
 roofBetween(a,b2,9);roofBetween(b2,c2,5);
 m.box(x,h-.13,z,w-4.9,.13,d-5.0,slateDark);
 // Roof dormers sit against the slope, each with a small pitched cap.
 for(const s of [-1,1])for(const u of s===1?[-3.5,3.5]:[-3.0,0,3.0]){
  const dz=z+s*(d/2-.98),wy=11.12;
  m.box(x+u,wy,dz,1.12,1.58,.65,stone);
  m.box(x+u,wy+.18,dz+s*.34,.77,1.16,.045,glass);
  m.box(x+u,wy+.18,dz+s*.365,.052,1.12,.025,mullion);
  m.box(x+u,wy+.13,dz+s*.357,.94,.085,.075,pale);
  const a=[x+u-.66,wy+1.57,dz-.38],b=[x+u+.66,wy+1.57,dz-.38],c=[x+u+.66,wy+1.57,dz+.38],e=[x+u-.66,wy+1.57,dz+.38],r=[x+u,wy+1.91,dz-.38],t=[x+u,wy+1.91,dz+.38];
  m.quad(a,r,t,e,slate);m.quad(r,b,c,t,slateDark);m.tri(a,b,r,stone);m.tri(e,t,c,stone);
 }
 return true;
}
