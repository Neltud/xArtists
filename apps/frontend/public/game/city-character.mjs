// Original procedural character mesh, articulated in local space.
// Low-detail NPCs and high-detail close actors share the same gait and proportions.
const TAU=Math.PI*2
const shade=(c,k)=>c.map(v=>Math.max(0,Math.min(1,v*k)))
export function gait(seconds,speed=0,phase=0){
 const s=Math.max(0,Math.min(1,Number.isFinite(speed)?speed:0)),t=(Number.isFinite(seconds)?seconds:0)*(6+3*s)+phase
 const wave=Math.sin(t),lift=Math.max(0,Math.cos(t))
 return {stride:wave*.23*s,lift:lift*.10*s,oppositeLift:Math.max(0,-Math.cos(t))*.10*s,bob:s*Math.abs(wave)*.028,arm:wave*.20*s}
}
// Per-vertex normals remove the angular appearance without increasing polygon count.
function smoothSurface(m,start,normals){if(normals.length)(m.normalOverrides??=[]).push({start,normals:new Float32Array(normals)})}
function oval(m,center,radii,color,segments,rings){
 const [x,y,z]=center,[rx,ry,rz]=radii,start=m.p.length,normals=[];
 const normal=p=>{const v=[(p[0]-x)/(rx*rx),(p[1]-y)/(ry*ry),(p[2]-z)/(rz*rz)],len=Math.hypot(...v)||1;return v.map(n=>n/len)};
 const tri=(a,b,c)=>{m.tri(a,b,c,color);normals.push(...normal(a),...normal(b),...normal(c))};
 const point=(j,i)=>{const a=j*Math.PI/rings,b=i*TAU/segments;return [x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)]}
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
  const a=point(j,i),b=point(j+1,i),c=point(j+1,i+1),d=point(j,i+1)
  if(j===0)tri(a,c,b);else if(j===rings-1)tri(a,d,b);else{tri(a,c,b);tri(a,d,c)}
 }
 smoothSurface(m,start,normals)
}
function limb(m,a,b,ra,rb,color,n){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||1
 const axis=[dx/len,dy/len,dz/len],helper=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0]
 const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
 const q=cross(axis,helper),l=Math.hypot(...q)||1,u=q.map(v=>v/l),v=cross(axis,u)
 const start=m.p.length,normals=[],radial=i=>u.map((x,k)=>x*Math.cos(i*TAU/n)+v[k]*Math.sin(i*TAU/n));
 const ring=(p,r,i)=>p.map((x,k)=>x+r*radial(i)[k]);
 for(let i=0;i<n;i++){
  m.quad(ring(a,ra,i),ring(a,ra,i+1),ring(b,rb,i+1),ring(b,rb,i),color);
  const A=radial(i),B=radial(i+1);normals.push(...A,...B,...B,...A,...B,...A)
 }
 smoothSurface(m,start,normals)
}
export function characterMesh(m,{x,z,color,seconds=0,speed=0,phase=0,facing=0,detail=true,skin=[.70,.47,.34],ground=0}){
 const start=m.p.length,normalStart=m.normalOverrides?.length||0,segments=detail?10:6,rings=detail?6:3
 const pose=gait(seconds,speed,phase),{stride,lift,oppositeLift,arm}=pose;
 const breath=detail&&speed<.1?Math.sin(seconds*2.15+phase)*.007:0,bob=pose.bob+breath;
 const pants=shade(color,.38),shoes=[.09,.085,.12],hair=[.12,.09,.10],trim=shade(color,1.3)
 const body=(p,r,c)=>oval(m,p,r,c,segments,rings)
 const joint=(p,r,c)=>oval(m,p,[r,r,r],c,detail?8:6,detail?4:3)
 body([0,.88+bob,0],[.24,.15,.15],pants)
 body([0,1.14+bob,0],[.275,.305,.165],color)
 limb(m,[0,1.33+bob,0],[0,1.47+bob,0],.09,.08,skin,segments)
 body([0,1.59+bob,0],[.155,.205,.145],skin)
 body([0,1.71+bob,-.018],[.16,.10,.15],hair)
 if(detail){
  body([0,1.565+bob,.137],[.034,.047,.028],skin)
  for(const sign of [-1,1]){
   body([sign*.15,1.59+bob,0],[.024,.055,.036],skin)
   body([sign*.052,1.628+bob,.132],[.025,.009,.009],hair)
   m.box(sign*.18,1.17+bob,.151,.08,.08,.028,trim)
  }
  m.box(0,1.02+bob,.17,.018,.34,.018,shade(color,.57))
  // Tailored collar and lapels, small original details within body silhouette.
  for(const sign of [-1,1]){
   m.tri([0,1.36+bob,.158],[sign*.12,1.34+bob,.157],[sign*.06,1.20+bob,.183],trim);
   m.tri([sign*.09,1.34+bob,.159],[sign*.20,1.29+bob,.146],[sign*.07,1.18+bob,.181],shade(color,.74));
  }
  m.box(0,1.48+bob,.11,.13,.025,.04,shade(color,.6))
 }
 for(const sign of [-1,1]){
  const offset=sign*stride,stepLift=sign===1?lift:oppositeLift
  const hip=[sign*.125,.85+bob,0],knee=[sign*.13,.47+stepLift*.45,offset*.58],ankle=[sign*.13,.13+stepLift,offset]
  limb(m,hip,knee,.115,.086,pants,segments);joint(knee,.087,pants);limb(m,knee,ankle,.084,.063,pants,segments)
  body([ankle[0],.09+stepLift,offset+.055],[.10,.075,.17],shoes)
  const shoulder=[sign*.285,1.33+bob,0],elbow=[sign*.33,1.07+bob,-sign*arm*.55],wrist=[sign*.30,.83+bob,-sign*arm]
  joint(shoulder,.097,color);limb(m,shoulder,elbow,.093,.069,color,segments);joint(elbow,.07,color);limb(m,elbow,wrist,.069,.049,color,segments);joint(wrist,.058,skin)
 }
 const co=Math.cos(facing),si=Math.sin(facing)
 for(const item of (m.normalOverrides||[]).slice(normalStart))for(let i=0;i<item.normals.length;i+=3){const dx=item.normals[i],dz=item.normals[i+2];item.normals[i]=dx*co+dz*si;item.normals[i+2]=dz*co-dx*si}
 for(let i=start;i<m.p.length;i+=3){const dx=m.p[i],dz=m.p[i+2];m.p[i]=x+dx*co+dz*si;m.p[i+1]+=ground;m.p[i+2]=z-dx*si+dz*co}
 return (m.p.length-start)/9
}
// Ground contact disc is an approximation, not a ray-traced shadow.
// Only close actors use it; no collisions or physics are introduced.
export function contactShadow(m,x,z,ground,color,r=.40){
 const center=[x,ground+.006,z],n=12
 for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;m.tri(center,[x+Math.cos(b)*r,center[1],z+Math.sin(b)*r*.64],[x+Math.cos(a)*r,center[1],z+Math.sin(a)*r*.64],color)}
}
