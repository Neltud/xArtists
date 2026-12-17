// Original 17-joint humanoid rig. CPU skinning for the player, glTF clips for
// standard viewers. Uses our existing original stylized geometry, not a scan.
import {characterMesh} from './city-character.mjs';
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
export function signatureAvatarGeometry(color=[.82,.64,.98],skin=[.70,.47,.34],style='explorer'){
 const key=[style,...color,...skin].join(',');
 if(cache.has(key))return cache.get(key);
 const m={p:[],c:[],tri(a,b,c,col){this.p.push(...a,...b,...c);this.c.push(...col,...col,...col)},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)},box(x,y,z,w,h,d,col){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],T=p=>[p[0],p[1]+h,p[2]],A=T(a),B=T(b),C=T(c),E=T(e);for(const q of [[b,a,A,B],[c,b,B,C],[e,c,C,E],[a,e,E,A],[E,C,B,A],[a,b,c,e]])this.quad(...q,col)}};
 characterMesh(m,{x:0,z:0,color,skin,style,seconds:0,speed:0,facing:0,detail:true,ground:0});
 const p=new Float32Array(m.p),c=new Float32Array(m.c),n=faceNormals(p),j=new Uint16Array(p.length/3*4),w=new Float32Array(j.length);
 for(const override of m.normalOverrides||[])n.set(override.normals,override.start);
 for(let i=0;i<p.length/3;i++){const a=weightsAt(p[i*3],p[i*3+1],p[i*3+2]);j.set(a.j,i*4);w.set(a.w,i*4)}
 const result={p,c,n,j,w};if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
export function skinSignatureAvatar(geometry,pose){
 const jointRot=[],jointPos=[];
 for(let i=0;i<signatureJoints.length;i++){
  const b=signatureJoints[i],parent=b.parent,q=pose.rotation[i];
  jointRot[i]=parent<0?q:qmul(jointRot[parent],q);
  jointPos[i]=parent<0?pose.root:add(jointPos[parent],rotate(jointRot[parent],sub(b.bind,signatureJoints[parent].bind)));
 }
 const p=new Float32Array(geometry.p.length),n=new Float32Array(p.length);
 let low=Infinity;
 for(let i=0;i<p.length/3;i++){
  const k=i*3,base=Array.from(geometry.p.subarray(k,k+3)),normal=Array.from(geometry.n.subarray(k,k+3));
  for(let j=0;j<2;j++){const bone=geometry.j[i*4+j],weight=geometry.w[i*4+j];if(weight<=0)continue;
   const q=jointRot[bone],v=add(jointPos[bone],rotate(q,sub(base,signatureJoints[bone].bind))),nn=rotate(q,normal);
   for(let a=0;a<3;a++){p[k+a]+=v[a]*weight;n[k+a]+=nn[a]*weight}
  }
  const len=Math.hypot(n[k],n[k+1],n[k+2])||1;for(let a=0;a<3;a++)n[k+a]/=len;
  low=Math.min(low,p[k+1]);
 }
 return {p,n,low};
}
export function appendSignatureAvatar(mesh,{x,z,color,skin,seconds=0,speed=0,phase=0,facing=0,ground=0,style='explorer'}){
 const g=signatureAvatarGeometry(color,skin,style),pose=skinSignatureAvatar(g,rigPose(seconds,speed,phase)),start=mesh.p.length,co=Math.cos(facing),si=Math.sin(facing),normals=new Float32Array(g.p.length);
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
