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
// Sun direction and color vary with the local simulated hour, not a live weather feed.
export function solarLighting(hour,inside=false){
 if(inside)return {direction:[.42,.88,.34],tint:[1,.94,.87]}
 const h=((Number.isFinite(hour)?hour:12)%24+24)%24,angle=(h-6)*Math.PI/12;
 const y=Math.max(.12,Math.sin(angle)),x=Math.cos(angle)*.76,z=.42,l=Math.hypot(x,y,z);
 const daylight=Math.max(0,Math.sin(angle)),warm=1-daylight;
 const tint=h<6||h>=18?[.60,.69,1]:[1,.97-.20*warm,.92-.39*warm];
 return {direction:[x/l,y/l,z/l],tint}
}
export const fragmentSource=`precision mediump float;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying float fog;uniform float daylight;uniform vec3 sky;uniform vec3 mood;uniform float interior;uniform vec3 eyePos;uniform vec3 sunDir;uniform vec3 sunTint;
float hash(vec3 q){return fract(sin(dot(mod(q,vec3(127.)),vec3(12.9898,31.416,7.23)))*4375.85);}
void main(){
 vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;
 vec3 key=normalize(sunDir);vec3 viewDir=normalize(eyePos-worldPos);vec3 halfDir=normalize(key+viewDir);
 float ndl=max(0.,dot(n,key)),ndv=max(.001,dot(n,viewDir)),ndh=max(.001,dot(n,halfDir));
 float fill=max(0.,dot(n,normalize(vec3(-.72,.35,-.3))));
 float grain=hash(floor(worldPos*24.)),coarse=hash(floor(worldPos*3.));
 float horizontal=clamp(abs(n.y),0.,1.);
 float finish=mix(.92+grain*.12,.91+coarse*.13,.25);
 float metallic=smoothstep(.15,.55,color.b-color.r*.4)*.32;
 float roughness=mix(.78,.32,metallic),power=mix(72.,8.,roughness);
 vec3 fresnel=mix(vec3(.045),color,metallic)+(vec3(1.)-mix(vec3(.045),color,metallic))*pow(1.-ndv,5.);
 float spec=pow(ndh,power)*ndl*(.15+metallic*.75);
 vec3 base=max(vec3(.001),color*finish);
 float hemi=.19+.18*max(n.y,0.);
 vec3 ambient=base*hemi*mix(vec3(.66,.73,1.),vec3(1.,.98,.93),daylight);
 vec3 direct=base*sunTint*(.57*ndl+.11*fill)*(.22+.78*daylight);
 float contact=mix(.76,1.,smoothstep(.0,.48,worldPos.y))*mix(1.,.93,1.-horizontal);
 vec3 lit=(ambient+direct)*mood*contact;
 lit+=fresnel*sunTint*spec*(.45+.55*daylight);
 float vivid=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 lit+=color*max(0.,vivid-.48)*(.10+.22*(1.-daylight));
 vec3 mapped=lit/(vec3(.69)+lit*.42);
 float distanceFog=fog*fog*(1.-interior*.86);
 gl_FragColor=vec4(mix(clamp(mapped,0.,1.),sky,distanceFog),1.);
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
