// Original XA-0037 skin. Measured from the approved packed avatar's
// weighted geometry; these visual pivots are not claimed as source rig metadata.
// The pose only activates when a deterministic actual path-distance is supplied.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=a=>mul(a,1/(Math.hypot(...a)||1));
const quat=(a,b)=>{const u=unit(a),v=unit(b),d=clamp(dot(u,v),-1,1);if(d<-.9999)return [...unit(cross(u,Math.abs(u[0])<.9?[1,0,0]:[0,1,0])),0];return unit([...cross(u,v),1+d]);};
function affine(out,j,from,to,q){
 const [x,y,z,w]=q,r=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
 const t=to.map((v,i)=>v-dot(r.slice(i*3,i*3+3),from));
 out.set([r[0],r[3],r[6],0,r[1],r[4],r[7],0,r[2],r[5],r[8],0,...t,1],j*16);
}
export const BRAISE_GAIT=Object.freeze({cycleMetres:.86,stanceFraction:.58,halfWidth:.111,lift:.072});
// Both feet are stationary in world space during stance: local -distance.
// On swing, a smooth curve advances between the previous and next contacts.
export function braiseFootAt(distance,side,speed,total=Infinity){
 const {cycleMetres:L,stanceFraction:S,halfWidth:w,lift}=BRAISE_GAIT;
 const d=Math.max(0,distance),u=((d/L+(side===1?.5:0))%1+1)%1;
 const start=clamp(d/.22,0,1),stop=Number.isFinite(total)?clamp((total-d)/.22,0,1):1,blend=smooth(Math.min(start,stop)),front=L*S*.5;
 let z,y,planted;
 if(u<S){z=front-u*L;y=0;planted=true;}
 else{const v=(u-S)/(1-S);z=lerp(-front,front,smooth(v));y=lift*Math.sin(Math.PI*v)**1.4;planted=false;}
 return {x:side*w,z:z*blend,lift:y*blend,planted:planted&&blend===1,phase:u,blend};
}
function leg(hip,ankle,bindHip,bindKnee,bindAnkle){
 const a=sub(bindKnee,bindHip),b=sub(bindAnkle,bindKnee),l1=Math.hypot(...a),l2=Math.hypot(...b),delta=sub(ankle,hip),actual=Math.hypot(...delta),d=clamp(actual,Math.abs(l1-l2)+.001,l1+l2-.001),dir=unit(delta);
 const pole=[0,0,1],normal=unit(sub(pole,mul(dir,dot(pole,dir)))),along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along)),knee=add(hip,add(mul(dir,along),mul(normal,height))),end=add(hip,mul(dir,d));
 return {knee,end,q1:quat(a,sub(knee,hip)),q2:quat(b,sub(end,knee)),error:Math.abs(actual-d)};
}
export function braiseGaitPose({distance,speed,total},idle,walk,out=new Float32Array(320)){
 const d=Math.max(0,distance),feet=[braiseFootAt(d,-1,speed,total),braiseFootAt(d,1,speed,total)],blend=feet[0].blend,u=d/BRAISE_GAIT.cycleMetres*Math.PI*2;
 // Keep the original character/head/coat animation in the upper body, but
 // progressively reduce its exaggerated swing and add small lateral transfer.
 const arm=.55*blend;for(let i=0;i<320;i++)out[i]=lerp(idle[i],walk[i],arm);
 const root=[.018*Math.sin(u)*blend,-.046*blend+.008*Math.cos(2*u)*blend,0];
 // Preserve idle stance at start/end, close the broad existing silhouette
 // progressively, and never move the actual cinematic path or player collider.
 for(let j=0;j<20;j++){out[j*16+12]+=root[0];out[j*16+13]+=root[1];}
 const errors=[];
 for(let k=0;k<2;k++){
  const side=k===0?-1:1,idx=k===0?14:17,foot=feet[k];
  const H=[side*.125,.908,-.013],K=[side*.205,.448,-.0045],A=[side*.240,.076,0];
  const target=[lerp(A[0],foot.x,blend),A[1]-.003+foot.lift,foot.z];
  const hip=add(H,root),s=leg(hip,target,H,K,A);errors.push(s.error);
  affine(out,idx,H,hip,s.q1);affine(out,idx+1,K,s.knee,s.q2);affine(out,idx+2,A,s.end,[0,0,0,1]);
 }
 return {matrices:out,feet,root,errors};
}
