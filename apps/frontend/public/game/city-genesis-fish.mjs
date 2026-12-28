// XA-0267: original fantasy interpretation of Nelson Tuduri's own drawing.
// Source: authorized roster-6.mjs atlas, tile 21 (0,432,144,144).
// Round lemon/olive body, ink markings, triangular tail, vermilion snout,
// indigo pipe and wave-like smoke. This is a sculptural interpretation of a
// small portrait, not a reconstruction of unknown reverse-side details.
// All geometry and its impossible swimming motion are presentation only.
import {materialColor} from './city-luxury.mjs';
export const XA0267_RESIDENT='local-233', XA0267_INDEX=267, XA0267_FOCUS_HEIGHT=1.22;
export const XA0267_BOUNDS=Object.freeze({radius:.84,minY:.55,maxY:1.97});
export const XA0267_TRIANGLE_LIMIT=1900;
export const isXA0267=p=>(typeof p==='string'?p:p?.id)===XA0267_RESIDENT;
const M=materialColor,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
const ink=M([.105,.075,.27],'stone'),indigo=M([.10,.12,.43],'carPaint'),blue=M([.18,.21,.65],'carPaint');
const lemon=M([.94,.83,.09],'carPaint'),olive=M([.42,.51,.08],'carPaint'),lime=M([.75,.79,.10],'carPaint');
const coral=M([.91,.25,.13],'carPaint'),verm=M([.69,.13,.105],'carPaint'),mouth=M([.18,.035,.075],'stone');
const eye=M([.90,.83,.21],'glass'),iris=M([.105,.12,.35],'glass'),pupil=M([.018,.018,.032],'glass'),glint=M([.91,.92,.78],'light');
const vapor=M([.63,.69,.78],'stone'),bronze=M([.55,.40,.22],'metal');
// Closed loft: the lower stripe and green shell cover the ochre body;
// the orange taper is deliberately sculpted, not a human head painted red.
const rows=[[-.50,.035,.055,0],[-.43,.10,.17,.015],[-.34,.19,.29,.025],[-.23,.245,.35,.035],[-.10,.265,.36,.025],[.03,.25,.32,.01],[.14,.20,.27,-.015],[.22,.13,.20,-.045],[.34,.095,.13,-.095],[.44,.075,.08,-.11],[.49,.045,.045,-.12]];
function profile(z){let i=1;while(i<rows.length-1&&rows[i][0]<z)i++;const a=rows[i-1],b=rows[i];return mix(a,b,clamp((z-a[0])/(b[0]-a[0]),0,1));}
function surface(z,a,lift=0){const [,w,h,y]=profile(z);return [(w+lift)*Math.cos(a),y+(h+lift)*Math.sin(a),z];}
// Fin motion is local deformation, never changing the accepted NPC x/z.
export function xa0267VisualPose(seconds=0,{moving=false,reduced=false,phase=0}={}){
 const t=(Number.isFinite(seconds)?seconds:0)*(moving?3.5:2.1)+(Number.isFinite(phase)?phase:0),wave=reduced?0:Math.sin(t),sway=reduced?0:Math.cos(t+.75);
 const center=1.11+(reduced?0:.065*Math.sin(t*.62));return {center,focusHeight:center+.11,tail:.18*wave,fin:.10*sway,roll:.045*sway};
}
const cache=new Map();
function compile(detail){const T=[],n=detail?20:12;
 function tri(a,b,c,material,group='body',normals=null){const face=cross(sub(b,a),sub(c,a));if(Math.hypot(...face)<1e-8)return;T.push({p:[a,b,c],normal:normals||Array(3).fill(unit(face)),material,group});}
 function quad(a,b,c,d,material,group,ns){tri(a,b,c,material,group,ns&&[ns[0],ns[1],ns[2]]);tri(a,c,d,material,group,ns&&[ns[0],ns[2],ns[3]]);}
 const bodyN=(z,a)=>unit(cross(sub(surface(z,a+.005),surface(z,a-.005)),sub(surface(clamp(z+.002,-.5,.49),a),surface(clamp(z-.002,-.5,.49),a))));
 const zs=detail?rows.flatMap((r,i)=>i===rows.length-1?[r[0]]:[r[0],(r[0]+rows[i+1][0])/2]):rows.map(r=>r[0]);
 for(let k=1;k<zs.length;k++)for(let j=0;j<n;j++){
  const z=zs[k-1],Z=zs[k],a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n,theta=(a+b)/2;
  const mat=(z+Z)/2>.175?Math.sin(theta)<-.5?verm:coral:Math.sin(theta)<-.5?olive:Math.sin(theta)>.5?lime:lemon;
  quad(surface(z,a),surface(z,b),surface(Z,b),surface(Z,a),mat,'body',[bodyN(z,a),bodyN(z,b),bodyN(Z,b),bodyN(Z,a)]);
 }
 for(const end of [-.5,.49])for(let j=0;j<n;j++){
  const [,w,h,y]=profile(end),a=2*Math.PI*j/n,b=2*Math.PI*(j+1)/n,center=[0,y,end];
  if(end<0)tri(center,surface(end,b),surface(end,a),olive);else tri(center,surface(end,a),surface(end,b),verm);
 }
 // An actual 3D rounded fin plate: curved center ridge and finite thickness,
 // two colored faces, edge seams. Both sides are visible in a full turn.
 function blade(poly,center,material,group,th=.017){
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],A=[a[0]+th,a[1],a[2]],B=[b[0]+th,b[1],b[2]],C=[center[0]+th*1.6,center[1],center[2]],D=[a[0]-th,a[1],a[2]],E=[b[0]-th,b[1],b[2]],F=[center[0]-th*1.6,center[1],center[2]];
   tri(C,A,B,material,group);tri(F,E,D,material,group);quad(A,D,E,B,ink,group);
  }
 }
 blade([[0,.055,-.43],[0,.35,-.67],[0,.31,-.77],[0,.02,-.70],[0,-.31,-.78],[0,-.29,-.65],[0,-.065,-.43]],[0,.01,-.63],lime,'tail',.026);
 blade([[0,.23,-.27],[0,.40,-.18],[0,.44,-.06],[0,.31,.05]],[0,.34,-.11],blue,'fin');
 for(const side of [-1,1]){
  blade([[side*.18,-.035,.04],[side*.31,-.17,-.09],[side*.29,-.28,-.26],[side*.16,-.15,-.21]],[side*.25,-.155,-.12],olive,'fin');
  blade([[side*.08,-.23,-.12],[side*.15,-.41,-.22],[side*.10,-.34,-.35],[side*.04,-.24,-.31]],[side*.115,-.32,-.24],lime,'fin',.012);
 }
 // Ink curves are raised on the actual curved surface, not flat billboards.
 function line(points,material,width=.013,group='body'){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[1])>.85?[0,0,1]:[0,1,0])),w=unit(cross(v,u));
   const ring=(p,k)=>p.map((x,j)=>x+width*(u[j]*Math.cos(k*Math.PI/2)+w[j]*Math.sin(k*Math.PI/2)));
   for(let j=0;j<4;j++)quad(ring(a,j),ring(b,j),ring(b,j+1),ring(a,j+1),material,group);
  }
 }
 for(const side of [-1,1]){
  const theta=side>0?0:Math.PI;
  for(const z of [-.29,-.13,.025]){
   const pts=Array.from({length:detail?6:4},(_,i)=>{const a=-.80+i*1.60/((detail?6:4)-1);return surface(z+.045*Math.cos(a*2.7),theta+a,.006);});
   line(pts,ink,.010);
  }
  line([-.36,-.23,-.10,.04,.15].map(z=>surface(z,theta-.34+.12*Math.sin(z*12),.009)),olive,.017);
 }
 // Ellipsoids for protruding, colored eyes. Polygon winding and normals
 // belong to the geometry; the back face is never an empty billboard.
 function ellipse(center,scale,material,group='body',segments=detail?12:8,rings=detail?6:4){
  const P=(u,v)=>[center[0]+scale[0]*Math.cos(u)*Math.sin(v),center[1]+scale[1]*Math.cos(v),center[2]+scale[2]*Math.sin(u)*Math.sin(v)];
  const N=p=>unit(p.map((x,i)=>(x-center[i])/(scale[i]*scale[i])));
  for(let j=0;j<rings;j++)for(let k=0;k<segments;k++){
   const a=k*2*Math.PI/segments,b=(k+1)*2*Math.PI/segments,c=j*Math.PI/rings,d=(j+1)*Math.PI/rings,A=P(a,c),B=P(a,d),C=P(b,d),D=P(b,c);
   quad(A,D,C,B,material,group,[N(A),N(D),N(C),N(B)]);
  }
 }
 // Bilateral ink-blue eyes, small dark pupil and real rounded highlights.
 for(const side of [-1,1]){
  ellipse([side*.165,.081,.217],[.045,.060,.056],ink,'body',8,4);
  ellipse([side*.194,.082,.225],[.029,.046,.043],eye,'body',8,4);
  ellipse([side*.212,.083,.237],[.013,.028,.026],iris,'body',8,3);
  if(detail)ellipse([side*.223,.094,.246],[.006,.010,.009],glint,'body',6,3);
 }
 // Mouth seam around the sculpted snout, with small flexible lower jaw.
 line([[-.064,-.127,.445],[-.046,-.131,.481],[0,-.135,.499],[.046,-.131,.481],[.064,-.127,.445]],mouth,.008,'body');
 ellipse([0,-.145,.443],[.063,.025,.060],verm,'jaw',8,3);
 // Bent dark stem and bowl with a true hollow upper ring. No tobacco brand,
 // combustion simulation or advertising; an imaginary art-prop only.
 line([[0,-.115,.482],[0,-.125,.56],[0,-.115,.65],[0,-.076,.69]],indigo,.019);
 const bowlN=detail?14:8,ring=(r,y,k)=>[r*Math.cos(k*2*Math.PI/bowlN),y,.686+r*Math.sin(k*2*Math.PI/bowlN)];
 const bowl=[[-.095,.035],[-.075,.061],[-.019,.067],[.052,.063],[.066,.068]];
 for(let i=1;i<bowl.length;i++)for(let k=0;k<bowlN;k++)quad(ring(bowl[i-1][1],bowl[i-1][0],k),ring(bowl[i][1],bowl[i][0],k),ring(bowl[i][1],bowl[i][0],k+1),ring(bowl[i-1][1],bowl[i-1][0],k+1),i===4?blue:indigo,'body');
 for(let k=0;k<bowlN;k++){
  quad(ring(.068,.066,k),ring(.048,.066,k),ring(.048,.066,k+1),ring(.068,.066,k+1),bronze,'body');
  quad(ring(.048,.066,k),ring(.042,-.011,k),ring(.042,-.011,k+1),ring(.048,.066,k+1),ink,'body');
  tri([0,-.011,.686],ring(.042,-.011,k+1),ring(.042,-.011,k),mouth);
 }
 return T;
}
export function appendXA0267(m,p,seconds=0,{detail=false,reduced=false,mouthOpen=0}={}){
 if(!isXA0267(p)||![p?.x,p?.z].every(Number.isFinite)||!m||typeof m.tri!=='function')return 0;
 const pose=xa0267VisualPose(seconds,{moving:p.moving,reduced,phase:p.phase}),yaw=Number.isFinite(p.facing)?p.facing:0,co=Math.cos(yaw),si=Math.sin(yaw),roll=pose.roll,cr=Math.cos(roll),sr=Math.sin(roll),open=clamp(Number.isFinite(mouthOpen)?mouthOpen:0,0,1);
 if(!cache.has(!!detail))cache.set(!!detail,compile(!!detail));const model=cache.get(!!detail),start=m.p?.length??0,normals=[];
 const rotate=(x,y,z)=>{const X=x*cr-y*sr,Y=x*sr+y*cr;return [X*co+z*si,Y,z*co-X*si]};
 const transform=(q,g)=>{let [x,y,z]=q;if(g==='tail')x+=pose.tail*clamp((-z-.43)/.35,0,1);if(g==='fin')y+=pose.fin*Math.min(1,Math.abs(x)*2);if(g==='jaw')y-=open*.045;const a=rotate(x,y,z);return [p.x+a[0],pose.center+a[1],p.z+a[2]];};
 for(const t of model){m.tri(...t.p.map(q=>transform(q,t.group)),t.material);for(const q of t.normal)normals.push(...rotate(...q));}
 // Small, intentionally stylized ink-wave wisps, not a simulated drug effect.
 // Under reduced motion the sculpture still appears and its prop stays attached.
 let smoke=0;
 if(detail&&!reduced){const time=Number.isFinite(seconds)?seconds:0;for(let i=0;i<2;i++){
  const t=(time*.48+i*.46)%1,h=.10+t*.43,r=.036+t*.04,cx=Math.sin(t*5+i)*.047;
  for(let j=0;j<8;j++){const a=j*Math.PI/4,b=(j+1)*Math.PI/4,point=(v,w)=>[cx+Math.cos(v)*w,h,.686+Math.sin(v)*w];const A=transform(point(a,r),'body'),B=transform(point(b,r),'body'),C=transform(point(b,r+.008*(1-t)),'body'),D=transform(point(a,r+.008*(1-t)),'body');for(const ps of [[A,B,C],[A,C,D]]){const n=unit(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])));if(Math.hypot(...n)<.1)continue;m.tri(...ps,vapor);normals.push(...n,...n,...n);smoke++;}}
 }}
 if(Array.isArray(m.p)&&m.p.length-start===normals.length)(m.normalOverrides??=[]).push({start,normals:new Float32Array(normals)});
 return model.length+smoke;
}
