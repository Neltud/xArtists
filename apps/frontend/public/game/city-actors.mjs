// Procedural articulated characters and contact shadows. No remote asset dependency.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const shade=(c,k)=>c.map(x=>clamp(x*k,0,1));
export function actorPose(seconds,speed=0,phase=0){
 const s=clamp(Number.isFinite(speed)?speed:0,0,11),t=seconds*(s>7?11:7.8)+phase,weight=Math.min(1,s/3);
 const bob=weight*Math.abs(Math.sin(t))*.035,hip=.91+bob;
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const swing=weight?Math.sin(t)*side*weight:0,lift=weight?Math.max(0,Math.cos(t)*side)*.13*weight:0;
  legs.push({hip:[side*.115,hip,0],knee:[side*.125,.48+lift*.5+bob,swing*.17+.055],ankle:[side*.135,.115+lift,swing*.29]});
  arms.push({shoulder:[side*.245,1.43+bob,0],elbow:[side*.285,1.12+bob,-swing*.15],wrist:[side*.28,.87+bob,-swing*.25+.045]});
 }
 return {bob,hip,legs,arms};
}
function tube(m,a,b,r1,r2,color,n){
 const axis=unit(b.map((v,i)=>v-a[i])),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
 const point=(p,r,k)=>p.map((x,i)=>x+r*(Math.cos(k)*u[i]+Math.sin(k)*v[i]));
 for(let i=0;i<n;i++){const t=i*2*Math.PI/n,s=(i+1)*2*Math.PI/n;const a0=point(a,r1,t),a1=point(a,r1,s),b0=point(b,r2,t),b1=point(b,r2,s);m.quad(a0,a1,b1,b0,color);m.tri(a,a1,a0,color);m.tri(b,b0,b1,color)}
}
function ellipsoid(m,center,radii,color,n=10,bands=5){
 const point=(i,j)=>{const a=Math.PI*i/bands,b=2*Math.PI*j/n;return [center[0]+radii[0]*Math.sin(a)*Math.cos(b),center[1]+radii[1]*Math.cos(a),center[2]+radii[2]*Math.sin(a)*Math.sin(b)]};
 for(let i=0;i<bands;i++)for(let j=0;j<n;j++){const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);if(i===0)m.tri(a,c,d,color);else if(i===bands-1)m.tri(a,b,d,color);else m.quad(a,b,c,d,color)}
}
export function buildCharacter(m,x,z,color,{seconds=0,speed=0,phase=0,facing=0,detail=true,skin=[.72,.53,.42],ground=0}={}){
 const start=m.p.length,pose=actorPose(seconds,speed,phase),{bob,hip}=pose,n=detail?8:5,pants=shade(color,.38),shoes=[.08,.09,.13];
 ellipsoid(m,[0,hip+.28,0],[.255,.32,.15],color,n,detail?5:3);
 ellipsoid(m,[0,hip,0],[.21,.13,.14],pants,n,3);
 tube(m,[0,1.40+bob,0],[0,1.56+bob,0],.075,.07,skin,n);
 ellipsoid(m,[0,1.64+bob,0],[.122,.16,.12],skin,n,detail?6:3);
 ellipsoid(m,[0,1.733+bob,-.015],[.125,.078,.115],shoes,n,3);
 for(const l of pose.legs){tube(m,l.hip,l.knee,.087,.07,pants,n);tube(m,l.knee,l.ankle,.071,.052,pants,n);ellipsoid(m,[l.ankle[0],l.ankle[1]-.045,l.ankle[2]+.045],[.075,.067,.135],shoes,n,3)}
 for(const a of pose.arms){tube(m,a.shoulder,a.elbow,.078,.055,color,n);tube(m,a.elbow,a.wrist,.055,.038,shade(color,.85),n);ellipsoid(m,a.wrist,[.048,.078,.043],skin,n,3)}
 if(detail){for(const side of [-1,1])ellipsoid(m,[side*.045,1.66+bob,.109],[.016,.01,.009],shoes,6,3);m.box(0,1.26+bob,.144,.082,.045,.009,shade(color,1.5))}
 const co=Math.cos(facing),si=Math.sin(facing);for(let i=start;i<m.p.length;i+=3){const dx=m.p[i],dz=m.p[i+2];m.p[i]=x+dx*co+dz*si;m.p[i+1]+=ground;m.p[i+2]=z-dx*si+dz*co}
 return pose;
}
// Soft contact shadows in three non-overlapping annuli. Alpha encoded as vertex color.r.
export function contactShadow(m,x,z,rx,rz,y,angle=0,opacity=.28){
 const co=Math.cos(angle),si=Math.sin(angle),n=20;
 const point=(r,k)=>{const t=k*Math.PI*2/n,a=Math.cos(t)*r*rx,b=Math.sin(t)*r*rz;return [x+a*co-b*si,y,z+a*si+b*co]};
 for(const [inner,outer,alpha] of [[0,.45,opacity],[.45,.75,opacity*.55],[.75,1,opacity*.19]])for(let k=0;k<n;k++){const c=[alpha,0,0],a=point(inner,k),b=point(outer,k),d=point(outer,k+1),e=point(inner,k+1);if(inner===0)m.tri(a,b,d,c);else m.quad(a,b,d,e,c)}
}
