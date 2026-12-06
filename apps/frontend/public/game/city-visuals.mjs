// Deterministic procedural visual layer: flat normals, surface grain and district lighting.
export function faceNormals(positions,normals=new Float32Array(positions.length)){
 for(let i=0;i<positions.length;i+=9){
  const ax=positions[i+3]-positions[i],ay=positions[i+4]-positions[i+1],az=positions[i+5]-positions[i+2];
  const bx=positions[i+6]-positions[i],by=positions[i+7]-positions[i+1],bz=positions[i+8]-positions[i+2];
  let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z);
  if(l>1e-8){x/=l;y/=l;z/=l}else{x=0;y=1;z=0}
  for(let j=0;j<9;j+=3){normals[i+j]=x;normals[i+j+1]=y;normals[i+j+2]=z}
 }
 return normals;
}
const moods={explore:[1,.88,.72],create:[.85,.94,1],intelligence:[.68,.88,1],finance:[1,.92,.72],workspace:[.88,1,.87]};
export function districtLight(group){return moods[group]||[1,.96,.93]}
export function walkPose(seconds,moving,phase=0){
 const t=seconds*8+phase;
 return {stride:moving?Math.sin(t)*.18:0,bob:moving?Math.abs(Math.cos(t))*.045:Math.sin(seconds*2+phase)*.012};
}
export const vertexSource=`attribute vec3 p;attribute vec3 c;attribute vec3 n;uniform mat4 v;uniform mat4 proj;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying float fog;void main(){vec4 q=v*vec4(p,1.);gl_Position=proj*q;color=c;worldPos=p;normal=n;fog=clamp((-q.z-42.)/205.,0.,.78);}`;
export const fragmentSource=`precision mediump float;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying float fog;uniform float daylight;uniform vec3 sky;uniform vec3 mood;uniform float interior;uniform vec3 eyePos;uniform float shadowPass;void main(){
 if(shadowPass>.5){gl_FragColor=vec4(.025,.018,.045,color.r);return;}
 vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;
 vec3 key=normalize(vec3(.42,.88,.34));vec3 viewDir=normalize(eyePos-worldPos);
 float ndl=max(0.,dot(n,key));float fill=max(0.,dot(n,normalize(vec3(-.72,.35,-.3))));
 vec3 q=floor(worldPos*24.);float grain=fract(sin(dot(mod(q,vec3(127.)),vec3(12.9898,31.416,7.23)))*4375.85);
 float stripe=.94+.06*sin(worldPos.y*33.+worldPos.x*3.);
 float finish=mix(.92+grain*.16,stripe,.35);
 float metallic=smoothstep(.15,.55,color.b-color.r*.4)*.35;float roughness=mix(.76,.27,metallic);float sheen=pow(max(0.,dot(n,normalize(key+viewDir))),mix(58.,10.,roughness))*(.08+metallic*.25);
 float rim=pow(1.-max(0.,dot(n,viewDir)),3.)*.06;
 float skyFill=.12+.15*max(n.y,0.);vec3 lit=color*finish*(skyFill+.20+.62*ndl+.16*fill)*(.42+.58*daylight)*mood;
 lit+=mix(vec3(.78,.87,1.),color,metallic)*(sheen+rim)*(.4+.6*daylight);
 float vivid=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 lit+=color*max(0.,vivid-.45)*(.10+.2*(1.-daylight));
 vec3 mapped=lit/(vec3(.88)+lit*.28);gl_FragColor=vec4(mix(clamp(mapped,0.,1.),sky,fog*(1.-interior*.8)),1.);
}`;

const interiors={
 explore:{floor:[.47,.43,.38],wall:[.35,.32,.31],trim:[.88,.75,.53],light:[.97,.88,.71],style:'gallery'},
 create:{floor:[.25,.27,.31],wall:[.22,.25,.30],trim:[.56,.64,.76],light:[.74,.90,1],style:'workshop'},
 intelligence:{floor:[.15,.20,.27],wall:[.13,.19,.28],trim:[.38,.56,.73],light:[.38,.82,1],style:'lab'},
 finance:{floor:[.26,.24,.25],wall:[.24,.23,.27],trim:[.76,.64,.41],light:[.96,.79,.51],style:'stone'},
 workspace:{floor:[.44,.36,.29],wall:[.32,.29,.26],trim:[.63,.65,.56],light:[.88,.95,.77],style:'civic'}
};
export function roomFinish(group){return interiors[group]||interiors.workspace}

// Decorative city traffic follows a closed boulevard loop. Not a real driving simulation.
const trafficLoop=[[-138,-27],[138,-27],[138,21],[-138,21]];
const trafficColors=[[.66,.47,.86],[.27,.55,.72],[.75,.72,.68],[.35,.67,.55],[.74,.34,.39],[.38,.42,.55]];
export function trafficAt(seconds){
 const t=Number.isFinite(seconds)?seconds:0,total=648;
 return Array.from({length:12},(_,i)=>{
  let distance=((t*5.2+i*total/12)%total+total)%total;
  for(let n=0;n<trafficLoop.length;n++){const a=trafficLoop[n],b=trafficLoop[(n+1)%trafficLoop.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(distance<l||n===trafficLoop.length-1)return {x:a[0]+dx*distance/l,z:a[1]+dz*distance/l,heading:Math.atan2(dx,-dz),color:trafficColors[i%trafficColors.length]};distance-=l}
 })
}
