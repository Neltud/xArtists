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
// Explicit per-vertex roughness, metallic and emission. Analytic lighting, not a full IBL pipeline.
export const vertexSource=`attribute vec3 p;attribute vec3 c;attribute vec3 n;attribute vec3 s;uniform mat4 v;uniform mat4 proj;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;void main(){vec4 q=v*vec4(p,1.);gl_Position=proj*q;color=c;worldPos=p;normal=n;surface=s;fog=clamp((-q.z-42.)/205.,0.,.78);}`;
export const fragmentSource=`precision mediump float;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;uniform float daylight;uniform vec3 sky;uniform vec3 mood;uniform float interior;uniform vec3 eyePos;uniform float shadowPass;
void main(){
 if(shadowPass>.5){gl_FragColor=vec4(.025,.018,.045,color.r);return;}
 vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;
 vec3 key=normalize(vec3(.42,.88,.34)),v=normalize(eyePos-worldPos),h=normalize(key+v);
 float nl=max(dot(n,key),0.),nv=max(dot(n,v),.025),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 float r=clamp(surface.x,.14,1.),metallic=clamp(surface.y,0.,1.),emission=max(surface.z,0.);
 vec3 q=floor(worldPos*28.);
 float grain=fract(sin(dot(mod(q,vec3(127.)),vec3(12.9898,31.416,7.23)))*4375.85);
 float brushed=.94+.06*sin(worldPos.y*64.+worldPos.x*3.);
 float finish=mix(1.+(grain-.5)*.16*r,brushed,metallic*.6);
 vec3 base=pow(clamp(color*finish,0.,1.),vec3(2.2));
 // Schlick Fresnel, bounded GGX distribution and Smith visibility.
 vec3 f0=mix(vec3(.04),base,metallic);
 vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 float a=r*r,a2=a*a,den=nh*nh*(a2-1.)+1.;
 float D=a2/max(3.14159*den*den,.0008);
 float k=(r+1.)*(r+1.)*.125;
 float G=(nl/max(nl*(1.-k)+k,.001))*(nv/max(nv*(1.-k)+k,.001));
 vec3 spec=min(F*D*G/max(4.*nl*nv,.01),vec3(2.));
 vec3 diffuse=(1.-F)*(1.-metallic)*base;
 float fill=max(0.,dot(n,normalize(vec3(-.72,.35,-.3))));
 vec3 reflected=mix(vec3(.12,.09,.16),vec3(.44,.55,.72),max(n.y*.5+.5,0.));
 vec3 lit=(diffuse*(.7+1.6*nl+.28*fill)+spec*nl*.8+reflected*f0*(1.-r*.65))*(.36+.64*daylight)*mood;
 lit+=base*emission*(.7+1.2*(1.-daylight));
 vec3 mapped=pow(clamp(lit/(1.+lit*.45),0.,1.),vec3(.4545));
 gl_FragColor=vec4(mix(mapped,sky,fog*(1.-interior*.8)),1.);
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
