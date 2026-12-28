// XA-0268, original fantasy eye/cube drawn by Nelson Tuduri. Source exact
// roster-6.mjs tile [144,432,144,144]. White perspective cube, red and ink
// marks, independent hovering eye and curving strokes, golden side ribbon.
// Hidden faces are an artistic 3D interpretation, not the physical original.
// The levitation is strictly visual; existing resident ID, route and
// collision anchor never change. The gold ribbon is an artistic ornament.
import {materialColor} from './city-luxury.mjs';
export const XA0268_INDEX=268,XA0268_RESIDENT='local-234',XA0268_FOCUS_HEIGHT=1.61;
export const XA0268_BOUNDS=Object.freeze({radius:.84,minY:.04,maxY:2.03});
export const XA0268_TRIANGLE_LIMIT=1850;
export const isXA0268=p=>(typeof p==='string'?p:p?.id)===XA0268_RESIDENT;
const M=materialColor,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),ivory=M([.94,.90,.80],'marble'),chalk=M([.98,.96,.89],'marble'),slate=M([.11,.07,.07],'stone'),ink=M([.035,.030,.037],'metal'),red=M([.56,.055,.028],'carPaint'),ember=M([.81,.20,.06],'carPaint'),gold=M([.85,.56,.11],'metal'),paleGold=M([.99,.80,.34],'metal'),eyeWhite=M([.94,.91,.85],'glass'),iris=M([.48,.055,.035],'carPaint'),pupil=M([.018,.012,.017],'glass'),glint=M([1,.97,.85],'light');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=n=>{const s=Math.hypot(...n)||1;return n.map(v=>v/s)};
export function xa0268VisualPose(seconds=0,{moving=false,reduced=false,phase=0}={}){const t=(Number.isFinite(seconds)?seconds:0)*(moving?2.3:1.55)+(Number.isFinite(phase)?phase:0);const bob=reduced?0:.055*Math.sin(t),eyeBob=reduced?0:.035*Math.sin(t+.95),ribbon=reduced?0:.045*Math.cos(t*1.35);return {bob,eyeBob,ribbon,focusHeight:XA0268_FOCUS_HEIGHT+bob+eyeBob};}
const cache=new Map();
function compile(detail){const T=[];function tri(a,b,c,material,group='cube',normals=null){const face=cross(sub(b,a),sub(c,a));if(Math.hypot(...face)<1e-8)return;T.push({p:[a,b,c],normal:normals||Array(3).fill(unit(face)),material,group})}
 function quad(a,b,c,d,mat,g,ns){tri(a,b,c,mat,g,ns&&[ns[0],ns[1],ns[2]]);tri(a,c,d,mat,g,ns&&[ns[0],ns[2],ns[3]])}
 function tube(points,r,material,group='cube',sides=detail?6:4){
  const rings=points.map((p,i)=>{const axis=unit(sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]));const u=unit(cross(axis,Math.abs(axis[1])>.86?[1,0,0]:[0,1,0])),v=unit(cross(axis,u));return Array.from({length:sides},(_,k)=>{const a=k*2*Math.PI/sides,n=u.map((x,j)=>x*Math.cos(a)+v[j]*Math.sin(a));return {p:p.map((x,j)=>x+r*n[j]),n}})});
  for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){const a=rings[i-1][k],b=rings[i-1][(k+1)%sides],c=rings[i][(k+1)%sides],d=rings[i][k];quad(a.p,b.p,c.p,d.p,material,group,[a.n,b.n,c.n,d.n])}
 }
 function ellipse(center,scale,mat,g='cube',segments=detail?14:8,rings=detail?7:4){const P=(u,v)=>[center[0]+scale[0]*Math.cos(u)*Math.sin(v),center[1]+scale[1]*Math.cos(v),center[2]+scale[2]*Math.sin(u)*Math.sin(v)];const N=p=>unit(p.map((x,i)=>(x-center[i])/(scale[i]*scale[i])));for(let j=0;j<rings;j++)for(let k=0;k<segments;k++){const a=2*Math.PI*k/segments,b=2*Math.PI*(k+1)/segments,c=j*Math.PI/rings,d=(j+1)*Math.PI/rings,A=P(a,c),B=P(b,c),C=P(b,d),D=P(a,d);quad(A,B,C,D,mat,g,[N(A),N(B),N(C),N(D)])}}
 // Chamfered cubic body with real recess on the source-facing side. The
 // visible perspective drawing becomes an aperture with six actual faces.
 const y=.79,w=.325,h=.328,z=.25;
 const ring=(x,H,Z)=>[[-x,y-H,Z],[x,y-H,Z],[x,y+H,Z],[-x,y+H,Z]];
 const outer=ring(w,h,z),outerBack=ring(w,h,-z),rear=ring(w-.045,h-.045,-z-.042),front=ring(w-.025,h-.025,z+.045),aperture=ring(.113,.143,.092);
 for(let k=0;k<4;k++){
  const j=(k+1)%4;quad(outer[k],outer[j],outerBack[j],outerBack[k],ivory);quad(outerBack[k],outerBack[j],rear[j],rear[k],slate);quad(outer[j],outer[k],front[k],front[j],ink);quad(front[k],front[j],aperture[j],aperture[k],k===0?ivory:k===2?chalk:ivory);tube([front[k],aperture[k]],.012,ink,'cube',4);
 }
 quad(rear[3],rear[2],rear[1],rear[0],ivory);quad(aperture[0],aperture[1],aperture[2],aperture[3],slate);
 // The recessed abstract strokes echo the original; no added text or logo.
 const F=(x,Y)=>[x,y+Y,.103];tube([F(-.095,.055),F(-.046,.102),F(.048,.102),F(.095,.052)],.023,red,'cube',5);tube([F(-.09,-.03),F(.08,-.03)],.024,ivory,'cube',5);tube([F(-.06,-.105),F(.08,-.105)],.020,ember,'speech',5);
 const stripe=ring(.07,.025,z+.051);quad(...stripe,paleGold,'cube');
 const floor=[[-.055,y-.26,z+.029],[.055,y-.26,z+.029],[.033,y-.15,.118],[-.033,y-.15,.118]];quad(...floor,gold,'cube');
 for(const side of [-1,1]){
  const x=side*(w+.006),A=[x,y-.16,-.082],B=[x,y-.02,-.082],C=[x,y-.02,.088],D=[x,y-.16,.088];quad(A,B,C,D,ink,'cube');
  tube([[x,y+.22,-.13],[x,y+.10,-.04],[x,y+.20,.11]],.015,red,'cube',4);
 }
 // An interpreted reverse engraving rather than a second invented face.
 tube([[-.17,y+.17,-z-.046],[0,y+.04,-z-.046],[.17,y+.17,-z-.046]],.016,red,'cube',4);
 tube([[-.13,y-.12,-z-.046],[.13,y-.12,-z-.046]],.023,ink,'cube',4);
 ellipse([0,y+.265,z+.01],[.038,.030,.015],gold,'cube',8,3);
 // Floating eye, genuine sculptural oval surface and almond-shaped outline.
 const E=1.61,orb=detail?18:12;ellipse([0,E,0],[.255,.188,.158],slate,'eye',orb,detail?7:5);
 ellipse([0,E,.082],[.198,.113,.113],eyeWhite,'eye',detail?16:10,detail?6:4);
 ellipse([0,E,.181],[.077,.077,.034],iris,'eye',detail?12:8,5);ellipse([0,E,.21],[.039,.042,.014],pupil,'eye',8,4);
 if(detail)ellipse([-.015,E+.023,.224],[.009,.010,.006],glint,'eye',6,2);
 const almond=Array.from({length:detail?16:12},(_,i)=>{const a=2*Math.PI*i/(detail?16:12);return [.229*Math.cos(a),E+.145*Math.sin(a)*(.75+.25*Math.abs(Math.sin(a))),.157-.035*Math.abs(Math.cos(a))]});
 almond.push(almond[0]);tube(almond,.017,ivory,'eye',detail?6:4);
 const brow=Array.from({length:detail?8:5},(_,i)=>{const a=Math.PI*i/((detail?8:5)-1);return [.27*Math.cos(a),E+.219*Math.sin(a),.045]});tube(brow,.016,ivory,'eye',5);
 const under=Array.from({length:detail?6:4},(_,i)=>{const a=Math.PI+Math.PI*i/((detail?6:4)-1);return [.221*Math.cos(a),E+.138*Math.sin(a),.113]});tube(under,.016,red,'eye',5);
 // Deliberately independent, bent white strokes remain true 3D ribbons.
 for(const [x,phase] of [[-.19,0],[0,.8],[.19,1.6]]){const pts=Array.from({length:detail?7:4},(_,i)=>{const t=i/((detail?7:4)-1);return [x+.037*Math.sin(t*Math.PI*2+phase),1.18+t*.245,.035+.027*Math.cos(t*3+phase)]});tube(pts,.014,ivory,'wisp',detail?5:4)}
 // The gold peripheral line in the original is interpreted as a layered
 // suspended ribbon/ornament, not a held weapon or real physical mechanism.
 const ribbon=Array.from({length:detail?16:10},(_,i)=>{const t=i/((detail?16:10)-1);return [.53+.055*Math.sin(t*Math.PI*1.8),.13+t*1.59,.07+.065*Math.sin(t*Math.PI*2)]});tube(ribbon,.027,gold,'ribbon',detail?6:4);
 const loop=Array.from({length:detail?14:9},(_,i)=>{const a=2*Math.PI*i/((detail?14:9)-1);return [.53+.067*Math.sin(a),1.57+.20*Math.cos(a),.09+.045*Math.cos(a)]});tube(loop,.019,paleGold,'ribbon',detail?6:4);
 // Lower curve and side gestures, all floating around the cube body.
 const baseArc=Array.from({length:detail?9:6},(_,i)=>{const a=Math.PI*i/((detail?9:6)-1);return [.23*Math.cos(a),.39-.105*Math.sin(a),.065]});tube(baseArc,.020,chalk,'cube',5);
 for(const side of [-1,1]){const a=Array.from({length:detail?6:4},(_,i)=>{const f=i/((detail?6:4)-1);return [side*(.35+.072*Math.sin(f*Math.PI)),y-.13+.26*f,.08]});tube(a,.017,ivory,'gesture',4);tube([[side*.18,.36,.065],[side*.21,.19,.075]],.014,red,'cube',4)}
 return T;
}
export function appendXA0268(m,p,seconds=0,{detail=false,reduced=false,mouthOpen=0}={}){
 if(!isXA0268(p)||![p?.x,p?.z].every(Number.isFinite)||!m||typeof m.tri!=='function')return 0;if(!cache.has(!!detail))cache.set(!!detail,compile(!!detail));const model=cache.get(!!detail),pose=xa0268VisualPose(seconds,{moving:p.moving,reduced,phase:p.phase}),yaw=Number.isFinite(p.facing)?p.facing:0,c=Math.cos(yaw),s=Math.sin(yaw),open=clamp(Number.isFinite(mouthOpen)?mouthOpen:0,0,1),start=m.p?.length??0,normals=[];
 const R=([x,y,z])=>[x*c+z*s,y,z*c-x*s],transform=(q,g)=>{let [x,y,z]=q;y+=pose.bob;if(g==='eye')y+=pose.eyeBob;if(g==='ribbon'){x+=pose.ribbon*(1-.35*y);z+=pose.ribbon*.55;}if(g==='wisp'||g==='gesture')x+=pose.ribbon*.25;if(g==='speech')y-=open*.034;const a=R([x,y,z]);return [p.x+a[0],a[1],p.z+a[2]]};
 for(const t of model){m.tri(...t.p.map(q=>transform(q,t.group)),t.material);for(const n of t.normal)normals.push(...R(n));}if(Array.isArray(m.p)&&m.p.length-start===normals.length)(m.normalOverrides??=[]).push({start,normals:new Float32Array(normals)});return model.length;
}
