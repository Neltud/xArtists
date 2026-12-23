// Original render-only bodywork. Simulation and the established collision radius are untouched.
import {materialColor} from './city-luxury.mjs';
const tire=materialColor([.064,.070,.075],'stone'),trim=materialColor([.54,.59,.63],'metal');
const bright=materialColor([.84,.93,1],'light'),rear=materialColor([.89,.055,.092],'light');
const brakeLight=materialColor([1,.21,.23],'light'),indicator=materialColor([1,.54,.055],'light');
const windshield=materialColor([.115,.20,.26],'glass'),black=materialColor([.045,.055,.064],'stone');
// z, shoulder half-width, bonnet/crown height; the nose points toward negative z.
const profile=[
 [-1.83,.63,.54],[-1.72,.87,.62],[-1.52,.98,.67],[-1.36,1.00,.69],[-1.13,1.02,.71],
 [-.92,1.01,.71],[-.68,.99,.715],[-.31,1.00,.73],[.26,1.00,.745],[.68,1.01,.76],
 [.90,1.025,.765],[1.13,1.031,.76],[1.36,1.018,.74],[1.60,.965,.716],[1.78,.78,.665],[1.84,.68,.59]
];
const compact=[0,1,3,4,5,6,8,9,10,11,12,14,15];
export function vehicleMesh(mesh,vehicle,body,{detail=true,utility=false,braking=false,signal=0,blink=false}={}){
 const start=mesh.p.length,paint=materialColor(body,'carPaint');
 const stations=detail?profile:compact.map(i=>profile[i]);
 const shoulderNormals=[];
 const axle=[-1.13,1.13],wheelRadius=.34;
 function section([z,w,y]){
  const d=Math.min(...axle.map(a=>Math.abs(a-z))),lift=d<.385?Math.sqrt(.385**2-d*d):0;
  const sill=Math.max(.24,.34+lift*.84);
  const pts=[[0,y,z],[w*.73,y-.026,z],[w*.97,y-.11,z],[w,Math.min(y-.045,Math.max(y-.23,sill+.035)),z],[w*.90,Math.min(sill,y-.12),z]];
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
  const s=section(nose?profile[0]:profile.at(-1)),z=s[0][2],h=s.at(-1)[1];
  for(let i=0;i<s.length-1;i++)quads(sidePt(s[i],-1),sidePt(s[i],1),sidePt(s[i+1],1),sidePt(s[i+1],-1),paint,!nose);
  mesh.box(0,.27,z+(nose?-.013:.013),1.08,.105,.032,black);
  for(const sign of [-1,1])mesh.box(sign*.48,h+.19,z+(nose?-.026:.026),.27,!nose&&braking?.079:.052,.025,nose?bright:braking?brakeLight:rear);
  if(blink&&(signal===-1||signal===1)){
   const x=signal*.59,Y=h+.255,Z=z+(nose?-.035:.035);
   quads([x-.06,Y,Z],[x+.06,Y,Z],[x+.06,Y+.045,Z],[x-.06,Y+.045,Z],indicator,nose);
  }
 }
 // Slanted screen and rear glass, narrower roof and continuous window belt.
 const canopy=[[-.78,.76,.71],[-.48,.67,utility?1.13:1.04],[.06,.64,utility?1.38:1.20],[.59,.63,utility?1.36:1.17],[.97,.72,utility?1.15:.89],[1.18,.79,.77]];
 for(let i=1;i<canopy.length;i++){
  const [z,w,h]=canopy[i-1],[Z,W,H]=canopy[i];
  mesh.quad([-w,h,z],[-W,H,Z],[W,H,Z],[w,h,z],i===2||i===3?paint:windshield);
  for(const sign of [-1,1]){
   const sill=z<0?.707:.749,next=Z<0?.707:.749;
   quads([sign*w,h,z],[sign*W,H,Z],[sign*.84,next,Z],[sign*.84,sill,z],windshield,sign<0);
   if(detail&&i===2){
    mesh.box(sign*.935,.69,-.45,.16,.085,.20,paint);
    mesh.box(sign*.985,.59,.43,.018,.036,.16,trim);
   }
  }
 }
 for(const sign of [-1,1])for(const z of axle){
  const at=mesh.p.length;
  mesh.prism(0,-.11,0,wheelRadius,.23,tire,detail?16:9,wheelRadius*.96);
  mesh.prism(0,.122,0,.233,.025,trim,detail?12:7,.213);
  if(detail)for(let k=0;k<5;k++){
   const a=k*Math.PI*2/5,xy=(r,dt)=>[Math.cos(a+dt)*r,.154,Math.sin(a+dt)*r];
   mesh.quad(xy(.057,-.40),xy(.204,-.12),xy(.204,.12),xy(.057,.40),black);
  }
  for(let i=at;i<mesh.p.length;i+=3){const x=mesh.p[i],y=mesh.p[i+1],q=mesh.p[i+2];mesh.p[i]=sign*(.88+y);mesh.p[i+1]=wheelRadius+x;mesh.p[i+2]=z+q}
 }
 const co=Math.cos(vehicle.heading),si=Math.sin(vehicle.heading);
 if(shoulderNormals.length){
  for(let i=0;i<shoulderNormals.length;i+=3){const x=shoulderNormals[i],z=shoulderNormals[i+2];shoulderNormals[i]=x*co-z*si;shoulderNormals[i+2]=x*si+z*co;}
  (mesh.normalOverrides??=[]).push({start,normals:new Float32Array(shoulderNormals)});
 }
 for(let i=start;i<mesh.p.length;i+=3){const x=mesh.p[i],z=mesh.p[i+2];mesh.p[i]=vehicle.x+x*co-z*si;mesh.p[i+2]=vehicle.z+x*si+z*co}
 return (mesh.p.length-start)/9;
}
