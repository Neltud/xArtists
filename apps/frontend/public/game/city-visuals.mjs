import {boulevardLoop,pointAlongPath} from './city-map.mjs';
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
export const vertexSource=`attribute vec3 p;attribute vec3 c;attribute vec3 n;attribute vec3 mat;uniform mat4 v;uniform mat4 proj;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;void main(){vec4 q=v*vec4(p,1.);gl_Position=proj*q;color=c;worldPos=p;normal=n;surface=mat;fog=clamp((-q.z-42.)/205.,0.,.78);}`;
// Sun direction and color vary with the local simulated hour, not a live weather feed.
export function solarLighting(hour,inside=false){
 if(inside)return {direction:[.42,.88,.34],tint:[1,.94,.87]}
 const h=((Number.isFinite(hour)?hour:12)%24+24)%24,angle=(h-6)*Math.PI/12;
 const y=Math.max(.12,Math.sin(angle)),x=Math.cos(angle)*.76,z=.42,l=Math.hypot(x,y,z);
 const daylight=Math.max(0,Math.sin(angle)),warm=1-daylight;
 const tint=h<6||h>=18?[.60,.69,1]:[1,.97-.20*warm,.92-.39*warm];
 return {direction:[x/l,y/l,z/l],tint}
}
export const fragmentSource=`precision mediump float;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;uniform float daylight;uniform vec3 sky;uniform vec3 mood;uniform float interior;uniform vec3 eyePos;uniform vec3 sunDir;uniform vec3 sunTint;uniform float detailLevel;uniform vec4 shadowCasters[8];uniform vec4 weather;uniform float weatherTime;uniform float snowCover;
float hash(vec3 q){return fract(sin(dot(mod(q,vec3(127.)),vec3(12.9898,31.416,7.23)))*4375.85);}
float cloudNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(vec3(i,11.)),hash(vec3(i+vec2(1.,0.),11.)),f.x),mix(hash(vec3(i+vec2(0.,1.),11.)),hash(vec3(i+vec2(1.),11.)),f.x),f.y);
}
float groundShadow(vec3 pos){
 if(detailLevel<.5||pos.y>(interior>.5?.045:.19)||pos.y<-.02)return 1.;
 float shade=1.;
 for(int i=0;i<8;i++){
  vec4 c=shadowCasters[i];if(c.z<=0.)continue;
  vec2 delta=-sunDir.xz*min(c.w/max(.24,sunDir.y),interior>.5?6.:30.);
  vec2 offset=pos.xz-c.xy;
  float t=clamp(dot(offset,delta)/max(.001,dot(delta,delta)),0.,1.);
  float dist=length(offset-delta*t),soft=.12+c.z*.20+t*.65;
  shade=min(shade,mix(.58,1.,smoothstep(max(.02,c.z-soft),c.z+soft,dist)));
 }
 return shade;
}
void main(){
 if(surface.x>12.5){
  vec3 ray=normalize(worldPos-eyePos);
  float bands=.50+.5*sin(worldPos.z*2.7+.66*sin(worldPos.x*.62));
  float moon=exp(-abs(worldPos.x-109.+sin(worldPos.z*1.1)*.57)*.37);
  float shore=smoothstep(98.,120.,worldPos.z);
  vec3 pool=color*(.50+bands*.11)+vec3(.11,.12,.19)*pow(1.-abs(ray.y),6.);
  pool+=vec3(.25,.36,.53)*moon*shore*(.14+.26*bands);
  gl_FragColor=vec4(pool,1.);return;
 }
 if(surface.x>11.5){gl_FragColor=vec4(color,1.);return;}
 if(surface.x>8.5&&surface.x<9.5){
  vec3 ray=normalize(worldPos-eyePos);float elevation=clamp(ray.y,0.,1.);
  vec3 zenith=mix(vec3(.015,.023,.064),vec3(.10,.29,.53),daylight);
  vec3 air=mix(sky,zenith,smoothstep(0.,.75,elevation));
  float sun=max(0.,dot(ray,normalize(sunDir)));
  air+=sunTint*(pow(sun,60.)*.10+pow(sun,1600.)*.65)*daylight;
  if(daylight<.24&&detailLevel>.5){float star=hash(floor(ray*320.));air+=vec3(.7,.78,1.)*step(.998,star)*smoothstep(.15,.55,elevation)*(.24-daylight);}
  // Local blue-hour art direction, blended into the existing sky dome.
  float lunar=(1.-smoothstep(27.,48.,length(eyePos.xz-vec2(109.,80.))))*smoothstep(.20,.75,ray.z);
  if(lunar>.001){
   vec3 along=normalize(vec3(109.,34.,140.)-eyePos);
   float lift=smoothstep(-.02,.58,ray.y);
   vec3 dusk=mix(vec3(.32,.33,.47),vec3(.055,.078,.20),lift);
   dusk+=vec3(.26,.26,.44)*exp(-17.*length(ray-along));
   dusk+=vec3(.19,.095,.096)*exp(-9.*abs(ray.y-.018));
   if(detailLevel>.5){
    vec3 grid=ray*310.;
    float star=step(.994,hash(floor(grid)))*(1.-smoothstep(.19,.44,length(fract(grid)-.5)));
    dusk+=vec3(.52,.61,.8)*star*smoothstep(.04,.52,ray.y);
   }
   air=mix(air,dusk,lunar);
  }
  vec2 cloudUV=ray.xz/max(.13,ray.y+.15)*2.5+vec2(weatherTime*.016,weatherTime*.008);
  float cloud=cloudNoise(cloudUV)*.65+cloudNoise(cloudUV*2.7)*.35;
  float cover=smoothstep(1.-weather.x-.12,1.-weather.x+.18,cloud)*smoothstep(-.05,.20,ray.y)*weather.x;
  vec3 vapor=mix(vec3(.12,.15,.23),vec3(.76,.80,.85),daylight)*(1.-weather.y*.35);
  air=mix(air,vapor,cover*.88);air=mix(air,sky,weather.z*(1.-smoothstep(0.,.65,ray.y))*.65);
  gl_FragColor=vec4(clamp(air,0.,1.),1.);return;
 }
 vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;
 vec3 key=normalize(sunDir);vec3 viewDir=normalize(eyePos-worldPos);vec3 halfDir=normalize(key+viewDir);
 float ndl=max(0.,dot(n,key)),ndv=max(.001,dot(n,viewDir)),ndh=max(.001,dot(n,halfDir));
 float fill=max(0.,dot(n,normalize(vec3(-.72,.35,-.3))));
 float grain=hash(floor(worldPos*24.)),coarse=hash(floor(worldPos*3.));
 float horizontal=clamp(abs(n.y),0.,1.);
 float finish=mix(.92+grain*.12,.91+coarse*.13,.25);
 float metallic=smoothstep(.15,.55,color.b-color.r*.4)*.32;
 float roughness=mix(.78,.32,metallic),kind=surface.x;
 if(kind>.5){roughness=surface.y;metallic=surface.z;}
 if(detailLevel>.5){
  if(kind>1.5&&kind<2.5){float vein=abs(sin(worldPos.x*.72+worldPos.z*.46+worldPos.y*.31+1.6*sin(worldPos.z*.41+worldPos.x*.23)));finish*=mix(.72,1.04,smoothstep(.03,.25,vein));}
  else if(kind>2.5&&kind<3.5){finish*=.94+.08*sin(worldPos.y*112.+coarse*2.);}
  else if(kind>4.5&&kind<5.5){finish*=.87+.16*sin(worldPos.x*17.+sin(worldPos.z*.85)*.8);}
  else if(kind>6.5&&kind<7.5){finish*=.96+.06*grain;}
 }
 float wet=weather.w*(1.-interior)*horizontal;
 roughness=mix(roughness,max(.13,roughness*.38),wet*.8);
 vec3 base=max(vec3(.001),color*finish*(1.-wet*.28));
 float snow=snowCover*(1.-interior)*smoothstep(.72,.96,n.y)*smoothstep(.24,.62,coarse);
 if(kind<3.5||(kind>4.5&&kind<5.5))base=mix(base,vec3(.79,.84,.91),snow*.86);
 // Cook-Torrance microfacet BRDF: GGX distribution, Smith-Schlick visibility,
 // Schlick Fresnel, energy-conserving diffuse. Procedural ambient, not an HDR probe.
 float alpha=max(.045,roughness*roughness),a2=alpha*alpha;
 float den=ndh*ndh*(a2-1.)+1.;float D=a2/max(.0001,3.14159265*den*den);
 float k=(roughness+1.)*(roughness+1.)*.125;
 float G=(ndv/max(.001,ndv*(1.-k)+k))*(ndl/max(.001,ndl*(1.-k)+k));
 float vdh=max(0.,dot(viewDir,halfDir));vec3 F0=mix(vec3(.04),base,metallic);
 vec3 fresnel=F0+(vec3(1.)-F0)*pow(1.-vdh,5.);
 vec3 spec=min(vec3(5.),D*G*fresnel/max(.004,4.*ndv*ndl));
 vec3 diffuse=(vec3(1.)-fresnel)*(1.-metallic)*base/3.14159265;
 float hemi=.19+.18*max(n.y,0.);
 vec3 ambient=base*hemi*mix(vec3(.66,.73,1.),vec3(1.,.98,.93),daylight);
 vec3 direct=(diffuse*2.15+spec*.85)*sunTint*ndl*(.22+.78*daylight)+base*.11*fill;
 float contact=mix(.76,1.,smoothstep(.0,.48,worldPos.y))*mix(1.,.93,1.-horizontal);
 vec3 lit=(ambient+direct*groundShadow(worldPos))*mood*contact;
 if(kind>3.5&&kind<4.5){vec3 reflected=reflect(-viewDir,n);float horizon=smoothstep(-.28,.55,reflected.y);lit+=mix(vec3(.12,.13,.16),sky+.12,horizon)*(.16+.48*pow(1.-ndv,3.));lit+=vec3(.35,.25,.12)*(.16*(1.-daylight));}
 if(kind>7.5&&kind<8.5){
  float t=weatherTime;vec2 p=worldPos.xz;
  float wave=sin(p.x*.72+p.y*.41+t*1.4)*.06+sin(p.x*.21-p.y*1.15-t*.95)*.035;
  vec3 waterN=normalize(vec3(wave,1.,sin(p.y*.93+p.x*.15+t*.75)*.055));
  float grazing=pow(1.-clamp(abs(dot(waterN,viewDir)),0.,1.),4.);
  vec3 reflected=reflect(-viewDir,waterN);
  float glint=pow(max(0.,dot(reflected,key)),detailLevel>.5?85.:24.)*daylight*(1.-weather.x*.8);
  lit=mix(lit,mix(base*.65,sky+.08,grazing),.62)+sunTint*glint*.65;
 }
 if(kind>9.5&&kind<10.5){
  float surf=.5+.5*sin(worldPos.z*1.4+worldPos.x*.8+weatherTime*1.2);
  lit=mix(lit,vec3(.62,.77,.81)*(.40+.60*daylight),smoothstep(.2,.8,surf)*.74);
 }
 if(kind>5.5&&kind<6.5)lit+=color*(.40+.42*(1.-daylight));
 if(kind>10.5&&kind<11.5){
  float stratum=.5+.5*sin(worldPos.y*1.8+sin(worldPos.x*.25+worldPos.z*.31));
  float crack=1.-smoothstep(.025,.12,abs(sin(worldPos.x*.73+worldPos.z*.63+worldPos.y*.38+sin(worldPos.y*.29))));
  lit+=base*(.18+.16*stratum+.12*fill)*vec3(.68,.89,1.);
  lit=mix(lit,lit*.68,crack*.42*(1.-horizontal));
 }
 lit+=F0*(.06+.04*daylight);
 float vivid=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 lit+=color*max(0.,vivid-.48)*(.10+.22*(1.-daylight));
 vec3 mapped=lit/(vec3(.69)+lit*.42);
 float distanceFog=clamp(fog*fog*(1.-interior*.86)+fog*weather.z*(1.-interior)*.8,0.,.94);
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
const trafficLoop=boulevardLoop(2.4);
const trafficColors=[[.66,.47,.86],[.27,.55,.72],[.75,.72,.68],[.35,.67,.55],[.74,.34,.39],[.38,.42,.55]];
export function trafficAt(seconds){
 const t=Number.isFinite(seconds)?seconds:0;
 return Array.from({length:12},(_,i)=>({...pointAlongPath(trafficLoop,t*5.2+i*46,true),color:trafficColors[i%trafficColors.length]}));
}
