// Original render-only bodywork. Simulation and the established collision radius are untouched.
import {materialColor} from './city-luxury.mjs';
const tire=materialColor([.064,.070,.075],'stone'),trim=materialColor([.54,.59,.63],'metal');
const bright=materialColor([.84,.93,1],'light'),rear=materialColor([.89,.055,.092],'light');
const brakeLight=materialColor([1,.21,.23],'light'),indicator=materialColor([1,.54,.055],'light');
const windshield=materialColor([.088,.151,.194],'glass'),black=materialColor([.028,.034,.039],'stone');
const rubberShoulder=materialColor([.082,.086,.091],'stone'),hub=materialColor([.18,.21,.23],'metal'),lampHousing=materialColor([.18,.20,.23],'metal');
// z, shoulder half-width, bonnet/crown height; the nose points toward negative z.
const profile=[
 [-1.83,.63,.54],[-1.72,.87,.62],[-1.52,.98,.69],[-1.36,1.00,.745],[-1.13,1.02,.765],
 [-.92,1.01,.748],[-.68,.99,.715],[-.31,1.00,.73],[.26,1.00,.745],[.68,1.01,.76],
 [.90,1.025,.765],[1.13,1.031,.76],[1.36,1.018,.74],[1.60,.965,.716],[1.78,.78,.665],[1.84,.68,.59]
];
const compact=[0,1,3,4,6,8,9,11,12,14,15];
const full=[0,1,2,3,4,5,6,8,9,11,12,14,15];
export function vehicleStyle(vehicle,utility=false){return utility?'utility':Number.isInteger(vehicle.id)&&vehicle.id%3===2?'hatch':'touring'}
export function vehicleMesh(mesh,vehicle,body,{detail=true,utility=false,braking=false,signal=0,blink=false}={}){
 const start=mesh.p.length,patchStart=mesh.normalOverrides?.length??0,paint=materialColor(body,'carPaint');
 const style=vehicleStyle(vehicle,utility),hatch=style==='hatch',van=style==='utility';
 const styledProfile=profile.map(([z,w,y])=>{
  // The utility model has a higher belt and broad, upright end panels.
  // The hatchback's shorter rear overhang and lower, narrower nose are genuine silhouette changes.
  if(van){const end=Math.max(0,(Math.abs(z)-1.35)/.50);return [z,Math.min(1.035,w+.11*end),y+.075+.07*end];}
  if(hatch){return [z>.80?.8+(z-.8)*.90:z,w*(z<-.85?.94:1),y+(z>.8?.055:z<-.85?-.018:0)];}
  return [z,w,y];
 });
 const stations=(detail?full:compact).map(i=>styledProfile[i]);
 const shoulderNormals=[];
 const axle=[-1.13,1.13];
 function section([z,w,y]){
  const d=Math.min(...axle.map(a=>Math.abs(a-z))),lift=d<.385?Math.sqrt(.385**2-d*d):0;
  const sill=.22+lift*1.35;
  const pts=[[0,y,z],[w*.73,y-.026,z],[w*.97,y-.11,z],[w,Math.min(y-.045,Math.max(y-.23,sill+.035)),z],[w*.90,Math.min(sill,y-.045),z]];
  return pts;
 }
 const quads=(a,b,c,d,col,flip)=>flip?mesh.quad(d,c,b,a,col):mesh.quad(a,b,c,d,col);
 const sidePt=([x,y,z],sign)=>[sign*x,y,z];
 // Smooth the actual bonnet and side panels across longitudinal stations. The
 // original silhouette and wheel wells are unchanged; only shading is interpolated.
 const sections=stations.map(section);
 function panelNormal(i,j,sign){
  const before=sections[Math.max(0,i-1)][j],after=sections[Math.min(i+1,sections.length-1)][j];
  const a=sections[i][Math.max(0,j-1)],b=sections[i][Math.min(j+1,sections[i].length-1)];
  const u=[sign*(after[0]-before[0]),after[1]-before[1],after[2]-before[2]];
  const v=j===0?[sign,0,0]:[sign*(b[0]-a[0]),b[1]-a[1],0];
  const n=[sign*(u[1]*v[2]-u[2]*v[1]),sign*(u[2]*v[0]-u[0]*v[2]),sign*(u[0]*v[1]-u[1]*v[0])];
  const len=Math.hypot(...n)||1;return n.map(x=>x/len);
 }
 for(let i=1;i<stations.length;i++){
  const a=sections[i-1],b=sections[i];
  for(const sign of [-1,1])for(let j=0;j<a.length-1;j++){
   quads(sidePt(a[j],sign),sidePt(b[j],sign),sidePt(b[j+1],sign),sidePt(a[j+1],sign),paint,sign<0);
   if(detail){
    let n=[panelNormal(i-1,j,sign),panelNormal(i,j,sign),panelNormal(i,j+1,sign),panelNormal(i-1,j+1,sign)];
    if(sign<0)n=n.reverse();shoulderNormals.push(...n[0],...n[1],...n[2],...n[0],...n[2],...n[3]);
   }
  }
 }
 for(const nose of [true,false]){
  const s=section(nose?styledProfile[0]:styledProfile.at(-1)),z=s[0][2],h=s.at(-1)[1];
  for(let i=0;i<s.length-1;i++)quads(sidePt(s[i],-1),sidePt(s[i],1),sidePt(s[i+1],1),sidePt(s[i+1],-1),paint,!nose);
  // Shaped lamp housings, split lenses and a slim EV lower inlet; no floating cuboids.
  const facing=nose?-1:1,faceZ=z+facing*.022;
  const panel=(pts,color,offset=0,mirror=false)=>quads(...pts.map(([x,y])=>[x,y,faceZ+facing*offset]),color,nose!==mirror);
  const grilleW=nose?van?.43:hatch?.30:.36:.29; // EV: narrow low air inlet, no radiator grille
  panel([[-grilleW,.25],[grilleW,.25],[grilleW+.07,nose?.32:.39],[-grilleW-.07,nose?.32:.39]],black);
  if(detail&&nose)for(let k=0;k<2;k++){
   const Y=.27+k*.022;panel([[-.36,Y],[.36,Y],[.36,Y+.008],[-.36,Y+.008]],black,.002);
  }
  for(const sign of [-1,1]){
   const lens=nose?bright:braking?brakeLight:rear;
   const lensY=nose?.42+(van?.10:0):.43+(van?.10:hatch?.045:0);
   const P=(u,y)=>[sign*u,y];
   panel([P(.29,lensY-.035),P(.65,lensY-.019),P(.60,lensY+.074),P(.31,lensY+.045)],lampHousing,.004,sign<0);
   panel([P(.32,lensY-.006),P(.61,lensY+.006),P(.58,lensY+.048),P(.34,lensY+.027)],lens,.007,sign<0);
   if(detail)panel([P(.37,lensY-.017),P(.58,lensY-.009),P(.57,lensY),P(.37,lensY-.006)],lens,.008,sign<0);
  }
  if(blink&&(signal===-1||signal===1)){
   const x=signal*.59,Y=h+.255,Z=z+(nose?-.035:.035);
   quads([x-.06,Y,Z],[x+.06,Y,Z],[x+.06,Y+.045,Z],[x-.06,Y+.045,Z],indicator,nose);
  }
 }
 // Three distinct cabin silhouettes in the same gameplay collision envelope.
 const canopy=van?[[-.80,.79,.79],[-.43,.73,1.31],[-.16,.71,1.38],[.65,.71,1.38],[1.04,.74,1.32],[1.20,.79,.85]]:
  hatch?[[-.83,.77,.71],[-.32,.68,1.18],[-.08,.64,1.30],[.66,.65,1.30],[1.00,.72,1.19],[1.16,.79,.81]]:
  [[-.83,.77,.71],[-.26,.66,1.18],[-.04,.63,1.20],[.57,.62,1.19],[.94,.72,.95],[1.20,.79,.77]];
 for(let i=1;i<canopy.length;i++){
  const [z,w,h]=canopy[i-1],[Z,W,H]=canopy[i];
  const roof=i===2||i===3,paneStart=mesh.p.length;
  // Subtle compound crown on the panoramic glass roof, continuing the slope.
  if(roof&&detail){
   const bump=.035;
   mesh.quad([-w,h,z],[-W,H,Z],[0,H+bump,Z],[0,h+bump,z],windshield);
   mesh.quad([0,h+bump,z],[0,H+bump,Z],[W,H,Z],[w,h,z],windshield);
  }else if(detail&&(i===1||i===4)){
   const a=i===4?.035:0,b=i===1?.035:0;
   mesh.quad([-w,h,z],[-W,H,Z],[0,H+b,Z],[0,h+a,z],windshield);
   mesh.quad([0,h+a,z],[0,H+b,Z],[W,H,Z],[w,h,z],windshield);
  }else mesh.quad([-w,h,z],[-W,H,Z],[W,H,Z],[w,h,z],windshield);
  if(detail&&mesh.p.length-paneStart===36){
   // Continuous optical normal across the paired glass/roof facets.
   // The subtle crown stays geometric; no triangular flat-shaded windshield patches.
   const ny=Z-z,nz=h-H,len=Math.hypot(ny,nz)||1,normal=new Float32Array(36);
   const sin=Math.sin(vehicle.heading),cos=Math.cos(vehicle.heading);
   for(let j=0;j<normal.length;j+=3){normal[j]=-nz/len*sin;normal[j+1]=ny/len;normal[j+2]=nz/len*cos;}
   (mesh.normalOverrides??=[]).push({start:paneStart,normals:normal});
  }
  for(const sign of [-1,1]){
   const sill=(z<0?.707:.749)+(van?.075:hatch&&z>.8?.045:0),next=(Z<0?.707:.749)+(van?.075:hatch&&Z>.8?.045:0);
   const A=[sign*w,h,z],B=[sign*W,H,Z],C=[sign*.84,next,Z],D=[sign*.84,sill,z];
   quads(A,B,C,D,windshield,sign<0);
   if(detail&&i>=2&&i<=4){
    // Surface-conforming B/C pillars (not a box inside the glass).
    const mix=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t);
    const edge=i===2?.18:.09;
    const out=p=>[p[0]+sign*.003,p[1],p[2]];
    quads(out(A),out(mix(A,B,edge)),out(mix(D,C,edge)),out(D),black,sign<0);
   }
  }
 }
 if(detail)for(const sign of [-1,1]){
  // Compact mirror, sculpted side sill and actual door handle highlights.
  const Y=.81+(van?.075:0),A=[sign*.85,Y,-.50],B=[sign*1.0,Y,-.49],C=[sign*.99,Y,-.37],D=[sign*.85,Y,-.38];
  const T=[sign*.98,Y+.075,-.48],U=[sign*.97,Y+.075,-.38];
  quads(A,B,T,[sign*.85,Y+.04,-.50],paint,sign<0);
  quads(B,C,U,T,paint,sign<0);
  quads([sign*.85,Y+.04,-.50],T,U,D,paint,sign<0);
  const skin=(y,z)=>{
   let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;
   const a=sections[i-1],b=sections[i],t=(z-a[0][2])/(b[0][2]-a[0][2]);
   const q=a.map((p,j)=>[p[0]+(b[j][0]-p[0])*t,p[1]+(b[j][1]-p[1])*t]);
   let j=1;while(j<q.length-1&&q[j][1]>y)j++;
   const k=Math.max(0,Math.min(1,(y-q[j-1][1])/(q[j][1]-q[j-1][1]||1)));
   return [sign*(q[j-1][0]+(q[j][0]-q[j-1][0])*k+.004),y,z];
  };
  const handleY=.628+(van?.075:0);
  quads(skin(handleY,.335),skin(handleY,.485),skin(handleY+.024,.485),skin(handleY+.024,.335),trim,sign>0);
  const S=sign*.95;quads([S,.235,-.65],[S,.235,.65],[S,.28,.65],[S,.28,-.65],black,sign>0);
 }
 for(const sign of [-1,1])for(const z of axle){
  // Tire has shoulder bevels and recessed hub face with an annular metal rim.
  // Separate sidewall and tread materials avoid a flat grey cylinder.
  const n=detail?12:8;
  const ring=(r,x,i)=>{const a=2*Math.PI*i/n;return [sign*x,.34+Math.cos(a)*r,z+Math.sin(a)*r]};
  const rings=detail?[[.285,.755],[.34,.81],[.34,.96],[.294,1.012],[.192,1.003]]:[[.32,.755],[.34,.96],[.294,1.012],[.192,1.003]];
  const cols=detail?[rubberShoulder,tire,rubberShoulder,tire]:[tire,rubberShoulder,tire];
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
   const a=ring(...rings[j-1],i),b=ring(...rings[j-1],i+1),c=ring(...rings[j],i+1),d=ring(...rings[j],i);
   quads(a,b,c,d,cols[j-1],sign<0);
  }
  for(let i=0;i<n;i++)mesh.tri([sign*1.003,.34,z],ring(...rings.at(-1),i+(sign<0?1:0)),ring(...rings.at(-1),i+(sign<0?0:1)),hub);
  if(detail)for(let i=0;i<5;i++){
   const a=2*Math.PI*i/5,pt=(r,d)=>[sign*1.007,.34+Math.cos(a+d)*r,z+Math.sin(a+d)*r];
   quads(pt(.045,-.45),pt(.177,-.16),pt(.177,.16),pt(.045,.45),trim,sign<0);
  }
 }
 const co=Math.cos(vehicle.heading),si=Math.sin(vehicle.heading);
 if(shoulderNormals.length){
  for(let i=0;i<shoulderNormals.length;i+=3){const x=shoulderNormals[i],z=shoulderNormals[i+2];shoulderNormals[i]=x*co-z*si;shoulderNormals[i+2]=x*si+z*co;}
  (mesh.normalOverrides??=[]).splice(patchStart,0,{start,normals:new Float32Array(shoulderNormals)});
 }
 for(let i=start;i<mesh.p.length;i+=3){const x=mesh.p[i],z=mesh.p[i+2];mesh.p[i]=vehicle.x+x*co-z*si;mesh.p[i+2]=vehicle.z+x*si+z*co}
 return (mesh.p.length-start)/9;
}
