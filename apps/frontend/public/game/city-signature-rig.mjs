// Original 17-joint humanoid rig. CPU skinning for the player, glTF clips for
// standard viewers. Uses our existing original stylized geometry, not a scan.
import {characterMesh,facePose,poseFeatures} from './city-character.mjs';
import {faceNormals} from './city-visuals.mjs';
import {glbWriter} from './city-signature.mjs';
export const signatureJoints=Object.freeze([
 ['Hips',-1,[0,.88,0]],['Spine',0,[0,1.02,0]],['Chest',1,[0,1.29,0]],['Neck',2,[0,1.45,0]],['Head',3,[0,1.57,0]],
 ['LeftUpperArm',2,[-.285,1.33,0]],['LeftForearm',5,[-.33,1.07,0]],['LeftHand',6,[-.30,.83,0]],
 ['RightUpperArm',2,[.285,1.33,0]],['RightForearm',8,[.33,1.07,0]],['RightHand',9,[.30,.83,0]],
 ['LeftThigh',0,[-.125,.85,0]],['LeftShin',11,[-.13,.47,0]],['LeftFoot',12,[-.13,.13,0]],
 ['RightThigh',0,[.125,.85,0]],['RightShin',14,[.13,.47,0]],['RightFoot',15,[.13,.13,0]]
].map(([name,parent,bind])=>Object.freeze({name,parent,bind:Object.freeze(bind)})));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=2*Math.PI;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const qmul=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b-x*c+y*d+z*a,w*c+x*b-y*a+z*d,w*d-x*a-y*b-z*c];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const rotate=(q,v)=>{const a=cross(q,v).map(x=>2*x),b=cross(q,a);return v.map((x,i)=>x+q[3]*a[i]+b[i])};
const rx=a=>[Math.sin(a/2),0,0,Math.cos(a/2)],rz=a=>[0,0,Math.sin(a/2),Math.cos(a/2)];
const ry=a=>[0,Math.sin(a/2),0,Math.cos(a/2)];
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),scale=(a,k)=>a.map(v=>v*k),unit=a=>scale(a,1/(Math.hypot(...a)||1));
const conjugate=([x,y,z,w])=>[-x,-y,-z,w];
function between(a,b){
 const u=unit(a),v=unit(b),d=clamp(dot(u,v),-1,1);
 if(d<-.99999){const axis=unit(cross(u,Math.abs(u[0])<.7?[1,0,0]:[0,0,1]));return [...axis,0]}
 return unit([...cross(u,v),1+d]);
}
// Solve an explicit two-bone target using the actual bind leg lengths and a
// forward knee pole. Return the target error so tests can prove reachable
// stance positions rather than guessing from an animation clip.
export function solveSignatureLeg(hip,ankle,side){
 const i=side===-1?11:14,b1=sub(signatureJoints[i+1].bind,signatureJoints[i].bind),b2=sub(signatureJoints[i+2].bind,signatureJoints[i+1].bind),
  l1=Math.hypot(...b1),l2=Math.hypot(...b2),delta=sub(ankle,hip),actual=Math.hypot(...delta),d=clamp(actual,Math.abs(l1-l2)+.002,l1+l2-.001),dir=unit(actual>.001?delta:[0,-1,0]);
 const pole=[0,0,1],projection=sub(pole,scale(dir,dot(pole,dir))),normal=unit(Math.hypot(...projection)>.001?projection:[side,0,0]);
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along)),knee=add(hip,add(scale(dir,along),scale(normal,height))),end=add(hip,scale(dir,d));
 const thigh=between(b1,sub(knee,hip)),shinWorld=between(b2,sub(end,knee)),shin=qmul(conjugate(thigh),shinWorld);
 return {thigh,shin,shinWorld,knee,ankle:end,error:Math.abs(actual-d)};
}
// Foot rolls around the heel or toe of the actual shoe on the planted axis.
// The ankle offset makes the chosen sole contact stay fixed while rotating.
// Coat/helmet geometry and the exported GLB joint hierarchy are unchanged.
export function signatureSoleTarget(foot,style='explorer'){
 const soleY=.027-.13,heel=style==='astral'||style==='eagle'?-.11484:-.09,toe=style==='astral'||style==='eagle'?.21084:.186;
 const pitch=foot.pitch||0,anchor=pitch>0?toe:heel,rotatedY=soleY*Math.cos(pitch)-anchor*Math.sin(pitch),rotatedZ=soleY*Math.sin(pitch)+anchor*Math.cos(pitch);
 const shift=anchor-rotatedZ,yaw=foot.yaw||0;
 return {ankle:[foot.x+Math.sin(yaw)*shift,.027-rotatedY+(foot.lift||0),foot.z+Math.cos(yaw)*shift],rotation:qmul(ry(yaw),rx(pitch)),contact:[foot.x+Math.sin(yaw)*anchor,.027+(foot.lift||0),foot.z+Math.cos(yaw)*anchor]};
}
// A live player pose is solved from its accepted displacement and persistent
// stance anchors. The old time-based rigPose stays as a compatibility export
// for ordinary LODs, air/stair fallback and standard-viewer GLB animations.
export function locomotionRigPose(motion,style='explorer'){
 if(!motion?.feet||motion.feet.length!==2)return rigPose(0,0);
 const speed=clamp(motion.speed||0,0,6),intensity=clamp(speed/2.5,0,1),cycle=motion.counter||0,targets=motion.feet.map(f=>signatureSoleTarget(f,style));
 const rotation=signatureJoints.map(()=>[0,0,0,1]),lean=.08*intensity;
 rotation[1]=rx(lean);rotation[2]=qmul(ry(-cycle*.085*intensity),rz(cycle*.018*intensity));rotation[4]=qmul(rx(-lean*.7),ry(cycle*.045*intensity));
 const rootX=.020*cycle*intensity,rootZ=0,baseY=.88-.085*clamp(speed/.85,0,1)-.023*clamp((speed-1.8)/2,0,1)+.012*Math.sin(Math.PI*(motion.phase||0))*intensity;
 let rootY=baseY;
 for(const [k,target] of targets.entries()){
  const i=k===0?11:14,hip=signatureJoints[i].bind,bindLen=Math.hypot(...sub(signatureJoints[i+1].bind,hip))+Math.hypot(...sub(signatureJoints[i+2].bind,signatureJoints[i+1].bind))-.008;
  const h=Math.hypot(target.ankle[0]-(hip[0]+rootX),target.ankle[2]-hip[2]);
  const vertical=Math.sqrt(Math.max(0,bindLen*bindLen-h*h));
  rootY=Math.min(rootY,target.ankle[1]+vertical+.03);
 }
 rootY=clamp(rootY,.61,.90);const root=[rootX,rootY,rootZ],errors=[];
 for(const side of [-1,1]){
  const arm=side===-1?5:8,leg=side===-1?11:14,k=side===-1?0:1,hip=add(root,sub(signatureJoints[leg].bind,signatureJoints[0].bind));
  const swing=side*cycle*intensity;
  rotation[arm]=qmul(rz(-side*.045),rx(-swing*.28));rotation[arm+1]=rx(-(.06*intensity+Math.max(0,-swing)*.24));
  const solved=solveSignatureLeg(hip,targets[k].ankle,side);errors.push(solved.error);
  rotation[leg]=solved.thigh;rotation[leg+1]=solved.shin;rotation[leg+2]=qmul(conjugate(solved.shinWorld),targets[k].rotation);
 }
 return {rotation,root,errors,targets};
}

export function rigPose(seconds,speed=0,phase=0){
 const s=clamp(Number.isFinite(speed)?speed:0,0,1),t=(Number.isFinite(seconds)?seconds:0)*TAU*(s<.1?.5:1.10+.90*s)+(Number.isFinite(phase)?phase:0),wave=Math.sin(t),a=s*(.25+.42*s);
 const rotation=signatureJoints.map(()=>[0,0,0,1]);
 rotation[1]=rx(s*.09);rotation[2]=qmul(rx(.014*Math.sin(t)),rz(s*.035*wave));rotation[4]=rx(-s*.045);
 for(const side of [-1,1]){
  const arm=side===-1?5:8,leg=side===-1?11:14,u=side*wave,flex=Math.max(0,side*Math.cos(t))*s;
  rotation[arm]=qmul(rz(-side*.045),rx(-u*a*.74));rotation[arm+1]=rx(-(.06*s+Math.max(0,-u)*.43*s));
  rotation[leg]=rx(u*a);rotation[leg+1]=rx(-flex*(.36+.56*s));rotation[leg+2]=rx(flex*.22-u*a*.32);
 }
 const root=add(signatureJoints[0].bind,[0,s*.035*Math.abs(wave),0]);
 return {rotation,root};
}
// Airborne harness pose is joint-driven at both detail levels. A downbeat
// lowers both arms with the wing hinges; an upbeat raises them. Legs remain
// in a relaxed flight posture, never a walking animation in mid-air.
export function eagleRigPose(flightPose){
 const pose=rigPose(0,0),deploy=clamp(flightPose?.deploy||0,0,1),elevation=clamp(flightPose?.armElevation||.045,.045,2.1);
 const bank=clamp(Number(flightPose?.bank)||0,-.25,.25),pitch=clamp(Number(flightPose?.pitch)||0,-.18,.18);
 pose.rotation[1]=qmul(rx(.065*deploy+pitch*.45),rz(bank*.50));pose.rotation[2]=qmul(rx(-.09*deploy),rz(bank*.25));pose.rotation[4]=qmul(rx(.03*deploy-pitch*.35),rz(-bank*.35));
 for(const side of [-1,1]){
  const arm=side===-1?5:8,leg=side===-1?11:14;
  pose.rotation[arm]=qmul(rz(side*clamp(elevation-side*bank*.42,.045,2.1)),rx(-.10*deploy));
  pose.rotation[arm+1]=qmul(rz(side*.14*deploy),rx(-.23*deploy));
  pose.rotation[arm+2]=rx(.04*deploy);
  pose.rotation[leg]=rx(-.12*deploy);pose.rotation[leg+1]=rx(.21*deploy);pose.rotation[leg+2]=rx(-.09*deploy);
 }
 return pose;
}
function weightsAt(x,y,z){
 // Smooth interpolation around the principal anatomical transitions.
 const side=x<0?-1:1,arm=side<0?5:8,leg=side<0?11:14;
 const blend=(a,b,t)=>({j:[a,b,0,0],w:[1-clamp(t,0,1),clamp(t,0,1),0,0]});
 if(y<.77){if(y<.18)return blend(leg+2,leg+1,(y-.09)/.14);if(y<.50)return blend(leg+1,leg,(y-.38)/.18);return blend(leg,0,(y-.72)/.18)}
 if(Math.abs(x)>.245&&y<1.46){
  if(y<.94)return blend(arm+2,arm+1,(y-.79)/.18);
  if(y<1.15)return blend(arm+1,arm,(y-.98)/.19);
  return blend(arm,2,(y-1.26)/.25);
 }
 if(y>1.47)return blend(3,4,(y-1.46)/.11);
 if(y>1.30)return blend(2,3,(y-1.35)/.19);
 if(y>1.02)return blend(1,2,(y-1.08)/.22);
 return blend(0,1,(y-.88)/.20);
}
const cache=new Map();
export function signatureAvatarGeometry(color=[.82,.64,.98],skin=[.70,.47,.34],style='explorer',detail=true){
 const key=[style,detail,...color,...skin].join(',');
 if(cache.has(key))return cache.get(key);
 const m={p:[],c:[],faceChannels:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.c.push(...col,...col,...col)},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)},box(x,y,z,w,h,d,col){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],T=p=>[p[0],p[1]+h,p[2]],A=T(a),B=T(b),C=T(c),E=T(e);for(const q of [[b,a,A,B],[c,b,B,C],[e,c,C,E],[a,e,E,A],[E,C,B,A],[a,b,c,e]])this.quad(...q,col)}};
 characterMesh(m,{x:0,z:0,color,skin,style,seconds:0,speed:0,facing:0,detail,ground:0});
 const p=new Float32Array(m.p),c=new Float32Array(m.c),n=faceNormals(p),j=new Uint16Array(p.length/3*4),w=new Float32Array(j.length);
 for(const override of m.normalOverrides||[])n.set(override.normals,override.start);
 for(let i=0;i<p.length/3;i++){const a=weightsAt(p[i*3],p[i*3+1],p[i*3+2]);j.set(a.j,i*4);w.set(a.w,i*4)}
 const result={p,c,n,j,w,faceChannels:m.faceChannels};if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
export function skinSignatureAvatar(geometry,pose){
 const jointRot=[],jointPos=[];
 for(let i=0;i<signatureJoints.length;i++){
  const b=signatureJoints[i],parent=b.parent,q=pose.rotation[i];
  jointRot[i]=parent<0?q:qmul(jointRot[parent],q);
  jointPos[i]=parent<0?pose.root:add(jointPos[parent],rotate(jointRot[parent],sub(b.bind,signatureJoints[parent].bind)));
 }
 // Precompute each joint transform once, rather than allocating and
 // rotating temporary vectors for every weighted vertex. This makes the
 // mobile (600-triangle) player skin feasible as well as the detail mesh.
 const transforms=jointRot.map(([x,y,z,w],i)=>{
  const xx=x*x,yy=y*y,zz=z*z,xy=x*y,xz=x*z,yz=y*z,wx=w*x,wy=w*y,wz=w*z;
  const r=[1-2*(yy+zz),2*(xy-wz),2*(xz+wy),2*(xy+wz),1-2*(xx+zz),2*(yz-wx),2*(xz-wy),2*(yz+wx),1-2*(xx+yy)];
  const [bx,by,bz]=signatureJoints[i].bind,[px,py,pz]=jointPos[i];
  return [...r,px-r[0]*bx-r[1]*by-r[2]*bz,py-r[3]*bx-r[4]*by-r[5]*bz,pz-r[6]*bx-r[7]*by-r[8]*bz];
 });
 const p=new Float32Array(geometry.p.length),n=new Float32Array(p.length);
 let low=Infinity;
 for(let i=0,k=0;i<geometry.p.length/3;i++,k+=3){
  const x=geometry.p[k],y=geometry.p[k+1],z=geometry.p[k+2],nx=geometry.n[k],ny=geometry.n[k+1],nz=geometry.n[k+2];
  let px=0,py=0,pz=0,a=0,b=0,c=0;
  for(let j=0;j<2;j++){
   const weight=geometry.w[i*4+j];if(weight<=0)continue;
   const r=transforms[geometry.j[i*4+j]];
   px+=(r[0]*x+r[1]*y+r[2]*z+r[9])*weight;py+=(r[3]*x+r[4]*y+r[5]*z+r[10])*weight;pz+=(r[6]*x+r[7]*y+r[8]*z+r[11])*weight;
   a+=(r[0]*nx+r[1]*ny+r[2]*nz)*weight;b+=(r[3]*nx+r[4]*ny+r[5]*nz)*weight;c+=(r[6]*nx+r[7]*ny+r[8]*nz)*weight;
  }
  const len=Math.hypot(a,b,c)||1;p[k]=px;p[k+1]=py;p[k+2]=pz;n[k]=a/len;n[k+1]=b/len;n[k+2]=c/len;
  low=Math.min(low,p[k+1]);
 }
 return {p,n,low};
}
export function appendSignatureAvatar(mesh,{x,z,color,skin,seconds=0,speed=0,phase=0,facing=0,ground=0,style='explorer',detail=true,locomotion=null,flightPose=null,expressive=false,gesture,speechMouth}){
 const bind=signatureAvatarGeometry(color,skin,style,detail);
 let g=bind;
 if(expressive&&detail){
  g={...bind,p:bind.p.slice()};
  poseFeatures(g.p,g.faceChannels,facePose(seconds,phase,gesture,speechMouth));
 }
 const pose=skinSignatureAvatar(g,flightPose?eagleRigPose(flightPose):locomotion?locomotionRigPose(locomotion,style):rigPose(seconds,speed,phase)),start=mesh.p.length,co=Math.cos(facing),si=Math.sin(facing),normals=new Float32Array(g.p.length);
 const offset=ground-Math.min(0,pose.low);
 for(let i=0;i<g.p.length;i+=9){
  const vertices=[];for(let j=i;j<i+9;j+=3){const a=pose.p[j],b=pose.p[j+2],nx=pose.n[j],nz=pose.n[j+2];vertices.push([x+a*co+b*si,pose.p[j+1]+offset,z+b*co-a*si]);normals.set([nx*co+nz*si,pose.n[j+1],nz*co-nx*si],j)}
  mesh.tri(...vertices,Array.from(g.c.subarray(i,i+3)));
 }
 (mesh.normalOverrides??=[]).push({start,normals});return g.p.length/9;
}
export function exportSignatureAvatar(style='explorer'){
 const g=signatureAvatarGeometry(undefined,undefined,style),{json,accessor,finish}=glbWriter();
 const attrs={POSITION:accessor(g.p,'VEC3',5126,34962,true),NORMAL:accessor(g.n,'VEC3',5126,34962),COLOR_0:accessor(g.c,'VEC3',5126,34962),JOINTS_0:accessor(g.j,'VEC4',5123,34962),WEIGHTS_0:accessor(g.w,'VEC4',5126,34962)};
 json.materials=[{name:'Signature tailored outfit',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.78}}];
 json.meshes=[{name:'Signature citizen',primitives:[{attributes:attrs,material:0,mode:4}]}];
 json.nodes=signatureJoints.map(b=>({name:b.name,translation:b.parent<0?b.bind:sub(b.bind,signatureJoints[b.parent].bind),children:[]}));
 for(let i=0;i<signatureJoints.length;i++){const parent=signatureJoints[i].parent;if(parent>=0)json.nodes[parent].children.push(i)}
 for(const node of json.nodes)if(!node.children.length)delete node.children;
 const meshNode=json.nodes.length;json.nodes.push({name:'Signature citizen',mesh:0,skin:0});json.scenes[0].nodes=[0,meshNode];
 const inv=new Float32Array(signatureJoints.length*16);
 signatureJoints.forEach((b,i)=>inv.set([1,0,0,0,0,1,0,0,0,0,1,0,-b.bind[0],-b.bind[1],-b.bind[2],1],i*16));
 json.skins=[{name:'Humanoid',skeleton:0,joints:signatureJoints.map((_,i)=>i),inverseBindMatrices:accessor(inv,'MAT4',5126)}];
 json.animations=[];
 for(const [name,speed] of [['Idle',0],['Walk',.45],['Run',1]]){
  const duration=1/(speed<.1?.5:1.10+.90*speed),times=Float32Array.from({length:25},(_,i)=>duration*i/24),input=accessor(times,'SCALAR',5126,undefined,true),poses=Array.from(times,t=>rigPose(t,speed)),samplers=[],channels=[];
  for(let i=0;i<signatureJoints.length;i++){const out=Float32Array.from(poses.flatMap(p=>p.rotation[i]));samplers.push({input,output:accessor(out,'VEC4',5126),interpolation:'LINEAR'});channels.push({sampler:i,target:{node:i,path:'rotation'}})}
  samplers.push({input,output:accessor(Float32Array.from(poses.flatMap(p=>p.root)),'VEC3',5126),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:0,path:'translation'}});
  json.animations.push({name,samplers,channels});
 }
 return finish();
}
