// Source-specific, original XA-0264 sculpture. Authorized roster-6.mjs
// tile [576,288,144,144] preserves the original ocre-spotted bird, green
// outline, golden wings, indigo eye-mask/cap, yellow beak and little feet.
// A stylized fantasy bird, not a zoological species identification or a copy
// of an unknown back view. All pose changes are presentation-only.
import {materialColor} from './city-luxury.mjs';
export const XA0264_INDEX=264,XA0264_RESIDENT='local-230',XA0264_FOCUS_HEIGHT=1.30;
export const XA0264_BOUNDS=Object.freeze({radius:.72,minY:0,maxY:1.9});
export const XA0264_TRIANGLE_LIMIT=2350;
export const isXA0264=p=>(typeof p==='string'?p:p?.id)===XA0264_RESIDENT;
const M=materialColor,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ochre=M([.82,.48,.18],'carPaint'),gold=M([.94,.76,.10],'carPaint'),yellow=M([.97,.86,.12],'carPaint');
const moss=M([.17,.49,.21],'stone'),teal=M([.12,.52,.36],'carPaint'),ink=M([.115,.10,.39],'stone'),indigo=M([.11,.16,.56],'carPaint'),violet=M([.20,.24,.68],'carPaint');
const chestSpot=M([.35,.20,.21],'stone'),pale=M([.81,.80,.41],'glass'),black=M([.025,.035,.065],'glass'),glint=M([.96,.96,.83],'light'),feet=M([.48,.46,.17],'stone'),beakShade=M([.91,.56,.07],'stone');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=n=>{const s=Math.hypot(...n)||1;return n.map(v=>v/s)};
function transformAxis(p,angle){const c=Math.cos(angle),s=Math.sin(angle);return [p[0]*c+p[1]*s,p[1]*c-p[0]*s,p[2]];}
export function xa0264VisualPose(seconds=0,{moving=false,reduced=false,phase=0}={}){
 const t=(Number.isFinite(seconds)?seconds:0)*(moving?7.2:1.8)+(Number.isFinite(phase)?phase:0),stride=reduced||!moving?0:Math.sin(t),bob=reduced?0:moving?Math.max(0,Math.sin(t*2))*.038:.012*Math.sin(t),wing=reduced?0:moving?.055*Math.cos(t):.014*Math.cos(t);
 return {stride,bob,wing,focusHeight:XA0264_FOCUS_HEIGHT+bob};
}
const cache=new Map();
function compile(detail){const T=[],n=detail?16:10;
 function tri(a,b,c,material,group='body',normals=null){const face=cross(sub(b,a),sub(c,a));if(Math.hypot(...face)<1e-8)return;T.push({p:[a,b,c],normal:normals||Array(3).fill(unit(face)),material,group})}
 function quad(a,b,c,d,material,group,ns){tri(a,b,c,material,group,ns&&[ns[0],ns[1],ns[2]]);tri(a,c,d,material,group,ns&&[ns[0],ns[2],ns[3]])}
 function ellipsoid(center,scale,material,group='body',segments=n,rings=detail?9:6,angle=0){
  const P=(u,v)=>{const a=transformAxis([scale[0]*Math.cos(u)*Math.sin(v),scale[1]*Math.cos(v),scale[2]*Math.sin(u)*Math.sin(v)],angle);return a.map((x,i)=>x+center[i])};
  const N=(u,v)=>unit(transformAxis([Math.cos(u)*Math.sin(v)/scale[0],Math.cos(v)/scale[1],Math.sin(u)*Math.sin(v)/scale[2]],angle));
  for(let j=0;j<rings;j++)for(let k=0;k<segments;k++){
   const a=k*2*Math.PI/segments,b=(k+1)*2*Math.PI/segments,c=j*Math.PI/rings,d=(j+1)*Math.PI/rings,mid=(P(a,c)[1]+P(b,d)[1])/2;
   const mat=typeof material==='function'?material((a+b)/2,(c+d)/2,mid):material;
   quad(P(a,c),P(b,c),P(b,d),P(a,d),mat,group,[N(a,c),N(b,c),N(b,d),N(a,d)]);
  }
 }
 // Ovoid chest and round owl-like head, freestanding from the wings.
 ellipsoid([0,.66,0],[.345,.445,.255],(u,v)=>Math.sin(u)<-.18?moss:v>2.65?ink:ochre,'body',detail?18:10,detail?9:6);
 ellipsoid([0,1.235,.015],[.285,.325,.235],(u,v)=>Math.sin(u)<-.26?teal:v<.32?indigo:ochre,'head',detail?16:10,detail?8:6);
 // The back and underbelly are sculpted rather than an image silhouette.
 // Source feathers are continued conservatively around the sides; its
 // hidden reverse wasn't recorded in the source and remains interpretation.
 function feather(root,tip,width,material,group='body',ridge=.027){
  const v=unit(sub(tip,root)),h=unit(cross(v,[0,0,1]));if(Math.hypot(...h)<.1)return;
  const p=(t,w,z=0)=>root.map((x,i)=>x+(tip[i]-x)*t+h[i]*w+(i===2?z:0));
  const L=p(.38,width),R=p(.38,-width),U=p(.74,width*.70),V=p(.74,-width*.70),C=p(.43,0,ridge),D=p(.43,0,-ridge*.7);
  for(const [a,b] of [[root,L],[L,U],[U,tip],[tip,V],[V,R],[R,root]]){tri(C,a,b,material,group);tri(D,b,a,material,group)}
 }
 for(const side of [-1,1]){
  const g=side<0?'wingL':'wingR'; // independent thick wing lobes and layered feather tips
  ellipsoid([side*.278,.69,-.007],[.145,.355,.175],moss,g,detail?10:8,detail?6:4,side*.18);
  ellipsoid([side*.333,.69,.038],[.125,.317,.14],gold,g,detail?10:8,detail?5:4,side*.18);
  // Layer overlapping tapered primaries, each with a front and reverse face.
  for(let k=0;k<(detail?6:4);k++){
   const t=k/((detail?6:4)-1),r=[side*(.29+.09*t),.96-.10*t,.105+.032*t],tip=[side*(.33+.14*t),.40-.07*t,-.005+.08*t];
   feather(r,tip,.033+(1-t)*.008,k%3===0?yellow:gold,g,.020);
  }
  // Inner feather contour and rounded individual feet. No human arms.
  const foot=side<0?'legL':'legR';
  ellipsoid([side*.125,.173,.035],[.034,.112,.038],feet,foot,detail?8:6,detail?4:3);
  for(const dx of [-.045,.0,.045])ellipsoid([side*.125+dx,.065,.09+Math.abs(dx)*.24],[.021,.031,.064],feet,foot,detail?6:5,detail?3:2,dx*2);
  ellipsoid([side*.125,.067,-.024],[.021,.026,.062],feet,foot,detail?6:5,detail?3:2);
 }
 // Small, complete tail fan on the reverse, low-swept like the lower wing.
 for(let k=-2;k<=2;k++)feather([k*.025,.45,-.195],[k*.060,.235,-.34],.047,k%2?teal:moss,'tail',.022);
 // Front face: actual raised indigo orbital forms and bilateral eyes. Eye
 // shells show volume from the sides, not pupils painted onto a quad.
 for(const side of [-1,1]){
  ellipsoid([side*.124,1.295,.175],[.108,.113,.057],ink,'head',detail?10:8,detail?4:3,side*.09);
  ellipsoid([side*.124,1.295,.220],[.077,.080,.045],pale,'head',8,detail?4:3);
  ellipsoid([side*.124,1.294,.257],[.042,.048,.019],indigo,'head',8,3);
  ellipsoid([side*.124,1.294,.273],[.024,.029,.012],black,'head',6,3);
  if(detail)ellipsoid([side*.136,1.313,.280],[.009,.011,.006],glint,'head',6,2);
  feather([side*.05,1.402,.18],[side*.215,1.423,.130],.036,indigo,'head',.025);
 }
 // The drawing's dark blue V-shaped beak mask is a sculpted breastplate
 // of plumage tapering around a golden hooked beak.
 const A=[-.09,1.30,.234],B=[.09,1.30,.234],C=[.10,1.10,.208],D=[0,.923,.245],E=[-.10,1.10,.208],F=[0,1.16,.283];
 for(const [a,b] of [[A,B],[B,C],[C,D],[D,E],[E,A]])tri(F,a,b,indigo,'head');
 const l=[-.068,1.244,.267],r=[.068,1.244,.267],top=[0,1.291,.291],tip=[0,1.115,.365],base=[0,1.16,.275];
 tri(l,top,tip,yellow,'head');tri(top,r,tip,gold,'head');tri(r,base,tip,beakShade,'jaw');tri(base,l,tip,beakShade,'jaw');tri(l,r,top,gold,'head');
 // The distinctive indigo cap/crest and small yellow emblem are volumetric.
 ellipsoid([0,1.487,-.012],[.237,.082,.211],teal,'head',detail?12:8,4);
 ellipsoid([0,1.521,.045],[.244,.060,.210],indigo,'head',detail?12:8,4);
 const cap=[[-.118,1.535,.04],[.118,1.535,.04],[.075,1.68,-.015],[0,1.731,.005],[-.075,1.65,-.04]];
 for(let k=0;k<cap.length;k++){const a=cap[k],b=cap[(k+1)%cap.length];tri([0,1.58,.126],a,b,indigo,'head');tri([0,1.59,-.116],b,a,ink,'head');}
 tri([-.041,1.56,.129],[.045,1.56,.129],[0,1.663,.075],yellow,'head');
 // A golden curved brim stripe. Thick lofted elements, not a flat emblem.
 for(let k=0;k<4;k++){const u=(k+.5)/4,ang=(u-.5)*1.8;ellipsoid([Math.sin(ang)*.19,1.478,.177+Math.cos(ang)*.027],[.035,.018,.018],gold,'head',6,2)}
 // Individual dark ink flecks on the curved chest: the source's speckled
 // orange/gold plumage, not a generic tiled procedural texture.
 for(let row=0;row<(detail?5:3);row++){
  const nr=detail?5:4,y=.46+(row+.5)*(detail?.102:.16),v=(y-.66)/.445;
  for(let k=0;k<nr;k++){
   const u=(k-(nr-1)/2+(row%2?.28:0))*.105;if((u/.345)**2+v*v>.81)continue;
   const z=.255*Math.sqrt(Math.max(0,1-(u/.345)**2-v*v));const yy=y+.015*Math.sin(k*2+row);
   // Dark petite diamond strokes conform to the visible breast surface.
   const b=[u,yy,z+.008],a=[u-.012,yy+.023,z+.006],c=[u+.015,yy-.020,z+.006],d=[u+.011,yy+.014,z+.010],e=[u-.012,yy-.013,z+.010];
   tri(a,d,b,chestSpot);tri(d,c,b,chestSpot);tri(c,e,b,chestSpot);tri(e,a,b,chestSpot);
  }
 }
 return T;
}
export function appendXA0264(m,p,seconds=0,{detail=false,reduced=false,mouthOpen=0}={}){
 if(!isXA0264(p)||![p?.x,p?.z].every(Number.isFinite)||!m||typeof m.tri!=='function')return 0;
 if(!cache.has(!!detail))cache.set(!!detail,compile(!!detail));const model=cache.get(!!detail),pose=xa0264VisualPose(seconds,{moving:p.moving,reduced,phase:p.phase}),yaw=Number.isFinite(p.facing)?p.facing:0,c=Math.cos(yaw),s=Math.sin(yaw),open=clamp(Number.isFinite(mouthOpen)?mouthOpen:0,0,1),start=m.p?.length??0,normals=[];
 const R=([x,y,z])=>[x*c+z*s,y,z*c-x*s];
 const W=(p,g)=>{const side=g==='wingL'?-1:g==='wingR'?1:0;return side?transformAxis(p,side*pose.wing):p;};
 const transform=(q,g)=>{let a=q.slice();if(g==='legL'||g==='legR'){const d=g==='legL'?1:-1;a[2]+=pose.stride*d*.065;a[1]+=Math.max(0,d*pose.stride)*.045;}else{a[1]+=pose.bob;if(g==='jaw')a[1]-=open*.035;if(g==='wingL'||g==='wingR'){const side=g==='wingL'?-1:1,center=[side*.24,.89,0];a=W(sub(a,center),g).map((v,i)=>v+center[i]);}}const t=R(a);return [p.x+t[0],t[1],p.z+t[2]];};
 for(const q of model){m.tri(...q.p.map(a=>transform(a,q.group)),q.material);for(const n of q.normal)normals.push(...R(W(n,q.group)));}
 if(Array.isArray(m.p)&&m.p.length-start===normals.length)(m.normalOverrides??=[]).push({start,normals:new Float32Array(normals)});
 return model.length;
}
