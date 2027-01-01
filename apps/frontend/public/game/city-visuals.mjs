import {boulevardLoop,pointAlongPath,blockedVehicle} from './city-map.mjs';
// Deterministic procedural visual layer: authored face normals, analytic micro-relief, material response and district lighting.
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
export const vertexSource=`attribute vec3 p;attribute vec3 c;attribute vec3 n;attribute vec3 mat;uniform mat4 v;uniform mat4 proj;uniform vec4 vegetationWind;uniform mat4 solarShadowMatrix;varying mediump vec4 solarShadowClip;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;void main(){
 vec3 position=p,bentNormal=n;
 // Material 21 is tree foliage only. Root stays anchored, crown bends coherently.
 // One vertex branch, no CPU mesh rebuild; adjusted shear normal keeps light stable.
 if(mat.x>20.5&&mat.x<21.5&&vegetationWind.w>.5){
  float h=clamp((p.y-mat.y)/2.4,0.,1.);
  float flutter=.82+.18*sin(vegetationWind.z+dot(p.xz,vec2(.31,.24)));
  float bend=h*h*(3.-2.*h)*mat.z*flutter;
  position.xz+=vegetationWind.xy*bend;
  float slope=6.*h*(1.-h)/2.4*mat.z*flutter;
  bentNormal=normalize(vec3(n.x,n.y-slope*dot(n.xz,vegetationWind.xy),n.z));
 }
 vec4 q=v*vec4(position,1.);gl_Position=proj*q;color=c;worldPos=position;solarShadowClip=solarShadowMatrix*vec4(position,1.);normal=bentNormal;surface=mat;fog=clamp((-q.z-42.)/205.,0.,.78);
}`;
// Sun direction and color vary with the local simulated hour, not a live weather feed.
export function solarLighting(hour,inside=false){
 if(inside)return {direction:[.42,.88,.34],tint:[1,.94,.87]}
 const h=((Number.isFinite(hour)?hour:12)%24+24)%24,angle=(h-6)*Math.PI/12;
 const y=Math.max(.12,Math.sin(angle)),x=Math.cos(angle)*.76,z=.42,l=Math.hypot(x,y,z);
 const daylight=Math.max(0,Math.sin(angle)),warm=1-daylight;
 const tint=h<6||h>=18?[.60,.69,1]:[1,.97-.20*warm,.92-.39*warm];
 return {direction:[x/l,y/l,z/l],tint}
}
export const fragmentSource=`precision mediump float;varying mediump vec4 solarShadowClip;uniform sampler2D solarShadowMap;uniform float solarShadowReady;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;uniform float daylight;uniform vec3 sky;uniform vec3 mood;uniform float interior;uniform vec3 eyePos;uniform vec3 sunDir;uniform vec3 sunTint;uniform float detailLevel;uniform sampler2D interiorAtlas;uniform float atlasReady;uniform sampler2D limestoneMap;uniform float limestoneReady;uniform sampler2D streetAshlarMap;uniform float streetAshlarReady;uniform sampler2D hdrEnvironment;uniform float hdrEnvironmentReady;uniform sampler2D surfacePack;uniform float surfacePackReady;uniform sampler2D canalReflectionMap;uniform float canalReflectionPass;uniform float canalReflectionReady;uniform vec2 canalReflectionViewport;uniform sampler2D starSkyMap;uniform float starSkyReady;uniform mat3 starSkyBasis;uniform float waterMemoryNight;uniform vec4 skyWeather;uniform vec4 shadowCasters[8];uniform float shadowGroundY;uniform float interiorContactReady;uniform vec4 architecturalLights[4];uniform vec4 reflectorBounds[6];uniform vec4 reflectorFacades[6];uniform vec4 trafficLights[4];
float hash(vec3 q){return fract(sin(dot(mod(q,vec3(127.)),vec3(12.9898,31.416,7.23)))*4375.85);}
// Continuous, world-aligned material patterns, with low-order noise only.
// No new textures, downloads, derivatives, time-dependent flicker or geometry.
float materialHash(vec2 q){
 vec3 v=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float materialNoise(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(materialHash(cell),materialHash(cell+vec2(1.,0.)),f.x),mix(materialHash(cell+vec2(0.,1.)),materialHash(cell+vec2(1.)),f.x),f.y);
}
vec2 surfacePlane(vec3 pos,vec3 n){
 vec3 a=abs(n);return a.y>max(a.x,a.z)?pos.xz:(a.x>a.z?pos.zy:pos.xy);
}
// World-aligned relief without derivative extensions or new texture fetches.
// Axes agree with surfacePlane and are projected on the authored normal. This
// is a bounded normal/roughness/cavity approximation, not displacement or SSAO.
vec3 reliefNormal(vec3 n,vec2 slopes,float amount){
 vec3 a=abs(n);
 bool floorFace=a.y>max(a.x,a.z);
 vec3 u=floorFace?vec3(1.,0.,0.):(a.x>a.z?vec3(0.,0.,1.):vec3(1.,0.,0.));
 vec3 v=floorFace?vec3(0.,0.,1.):vec3(0.,1.,0.);
 vec3 t=normalize(u-n*dot(u,n));
 vec3 b=normalize(v-n*dot(v,n)-t*dot(v,t));
 return normalize(n+(t*slopes.x+b*slopes.y)*amount);
}
vec2 jointRelief(vec2 grid){
 vec2 cell=fract(grid),dist=min(cell,1.-cell);
 float edge=min(dist.x,dist.y);
 // Continuous lip slope at both sides of each seam; fades at the tile face.
 float lip=smoothstep(.004,.023,edge)*(1.-smoothstep(.032,.077,edge));
 float alongX=step(dist.x,dist.y);
 return (step(vec2(.5),cell)*2.-1.)*vec2(alongX,1.-alongX)*lip;
}
vec2 fineRelief(vec2 uv,vec2 frequency){
 // Band-limited periodic slopes, wrapped to keep mediump inputs small.
 vec2 p=fract(uv*frequency)*6.2831853;
 float a=cos(p.x+sin(p.y)*.23),b=cos(p.y);
 return vec2(a,b)*.72;
}
float jointOcclusion(vec2 grid){
 vec2 d=min(fract(grid),1.-fract(grid));
 return mix(.61,1.,smoothstep(.009,.058,min(d.x,d.y)));
}
// Original RGBM8 high-dynamic-range radiance texture; analytically generated
// rather than photographic HDRI. The procedural analytic sky remains fallback.
vec3 sampleHdrEnvironment(vec3 r){
 r=normalize(r);
 float u=length(r.xz)>.0001?fract(atan(r.z,r.x)/6.2831853+1.):.5;
 float v=asin(clamp(r.y,-1.,1.))/3.14159265+.5;
 vec4 encoded=texture2D(hdrEnvironment,vec2(u,v));
 return encoded.rgb*(encoded.a*8.);
}
// Directional analytic sky environment, mixed with the complete HDR probe
// only in high-detail outdoor frames.
// Solar/cloud colors used by material reflections also follow the visible sky.
vec3 skyEnvironment(vec3 r,float rough){
 float up=smoothstep(-.16,.65,r.y);
 vec3 ground=mix(vec3(.055,.067,.095),vec3(.26,.235,.20),daylight);
 vec3 zenith=mix(vec3(.018,.03,.075),vec3(.15,.32,.55),daylight);
 vec3 horizon=sky*.86+mix(vec3(.045,.054,.084),vec3(.16,.15,.13),daylight);
 vec3 air=mix(ground,mix(horizon,zenith,smoothstep(.12,.9,r.y)),up);
 float cloud=skyWeather.x*(1.-interior);
 air=mix(air,mix(vec3(.09,.11,.17),vec3(.65,.68,.71),daylight),cloud*.24*up);
 float solar=pow(max(0.,dot(r,normalize(sunDir))),mix(25.,5.,rough));
 air+=sunTint*solar*.16*daylight*(1.-cloud*.68);
 if(hdrEnvironmentReady>.5&&interior<.5&&detailLevel>.5){vec3 radiance=min(sampleHdrEnvironment(r),vec3(3.2));air=mix(air,radiance,mix(.62,.27,clamp(rough,0.,1.)));}
 return air;
}
float marbleDetail(vec2 p,float grain){
 // Domain-warped thin mineral veins crossing diffuse clouded stone.
 float cloud=materialNoise(p*.62),warp=materialNoise(p*1.65+vec2(17.,8.));
 float phase=p.x*.49+p.y*.27+(cloud-.5)*1.8+(warp-.5)*.49;
 float vein=abs(sin(phase*3.14159265));
 float broad=1.-smoothstep(.028,.16,vein),core=1.-smoothstep(.009,.058,vein);
 return 1.015+.105*(cloud-.5)+.055*(warp-.5)-.085*broad-.165*core+.022*(grain-.5);
}
float walnutDetail(vec2 p,float grain){
 // Longitudinal pores, a gently wandering grain and distinct broad growth bands.
 float drift=materialNoise(vec2(p.x*.9,p.y*.16));
 float band=.5+.5*sin(p.x*19.+(drift-.5)*4.3);
 float pores=materialNoise(vec2(p.x*61.,p.y*.83));
 return .93+.115*band+.07*(drift-.5)-.085*smoothstep(.66,.88,pores)+.03*(grain-.5);
}
vec2 groundShadow(vec3 pos,vec3 n,float kind){
 // No extra draw pass and no dark floating mesh. Real ground pixels receive
 // modulated direct illumination; retain indoor legacy receiver limits.
 if(interior>.5){if(interiorContactReady>.5||detailLevel<.5||pos.y>.045||pos.y<-.02)return vec2(1.);}
 else if(pos.y<shadowGroundY-.22||pos.y>shadowGroundY+.075||n.y<.55||abs(kind-8.)<.5)return vec2(1.);
 vec2 shade=vec2(1.);
 float cloud=skyWeather.x*(1.-interior),dayWeight=interior>.5?1.:smoothstep(.04,.40,daylight);
 if(dayWeight<.001)return shade;
 float sunY=max(.24,sunDir.y);
 vec2 slope=-sunDir.xz/sunY;
 // On reduced detail, at most four caster evaluations; a conservative
 // bounding rectangle rejects unaffected ground patches before sqrt/projection.
 for(int i=0;i<8;i++){
  if(detailLevel<.5&&i>=4)break;
  vec4 c=shadowCasters[i];if(c.z<=0.)continue;
  bool actor=c.w<0.;
  float limit=actor?6.:(interior>.5?6.:30.);
  vec2 delta=slope*min(abs(c.w),limit*sunY);
  vec2 offset=pos.xz-c.xy;
  float reach=c.z+(actor?.075+c.z*.15+.16+.21*cloud:.12+c.z*.20+.65+.70*cloud);
  if(any(lessThan(offset,min(vec2(0.),delta)-vec2(reach)))||any(greaterThan(offset,max(vec2(0.),delta)+vec2(reach))))continue;
  float t=clamp(dot(offset,delta)/max(.001,dot(delta,delta)),0.,1.);
  float dist=length(offset-delta*t);
  // Dynamic silhouettes have a tighter foot/contact radius and an expanding,
  // tapered penumbra towards their projected head or roof. Clouds fade direct
  // shade; diffuse/ambient remains intact. No fixed black overlay.
  float radius=actor?c.z*mix(1.,.68,t):c.z;
  float soft=actor?.075+c.z*.15+t*(.16+.21*cloud):.12+c.z*.20+t*(.65+.70*cloud);
  float core=actor?mix(.38,.76,cloud):mix(.53,.73,cloud);
  float v=mix(core,1.,smoothstep(max(.015,radius-soft),radius+soft,dist));
  if(actor)shade.y=min(shade.y,mix(1.,v,dayWeight));
  else shade.x=min(shade.x,interior>.5?v:mix(1.,v,dayWeight));
 }
 return shade;
}

// Soft object/foot contact on the actual room floor. The caster footprint
// is slightly biased away from an actual bound architectural fixture by CPU.
// No fake outdoor sun projection, stacked opaque polygon or extra light pass.
float roomContact(vec3 pos,vec3 n,float kind){
 if(interiorContactReady<.5||pos.y<-.025||pos.y>.085||n.y<.55||abs(kind-6.)<.5)return 1.;
 float shade=1.;
 for(int i=0;i<8;i++){
  if(detailLevel<.5&&i>=4)break;
  vec4 c=shadowCasters[i];if(c.z<=0.)continue;
  vec2 halfSize=vec2(c.z,abs(c.w)),offset=abs(pos.xz-c.xy);
  if(any(greaterThan(offset,halfSize+vec2(.34))))continue;
  float weight;
  if(c.w<0.)weight=1.-smoothstep(.72,1.56,length(offset/max(halfSize,vec2(.03))));
  else weight=1.-smoothstep(.015,.32,length(max(offset-halfSize,0.)));
  shade=min(shade,1.-weight*(c.w<0.?.34:.32));
 }
 return shade;
}

// Local directional depth map, edge-faded into the existing analytic fallback.
// Nine normalized PCF taps preserve a soft edge without darkening sky ambient.
float solarVisibility(vec3 n,vec3 key,float fallback){
 if(solarShadowReady<.5||interior>.5)return fallback;
 vec3 q=solarShadowClip.xyz*.5+.5;
 float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
 if(edge<.015||q.z<0.||q.z>1.)return fallback;
 float bias=.00125+.0018*(1.-max(0.,dot(n,key)));
 float visibility=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 uv=q.xy+vec2(float(i),float(j))*(1.75/1024.);
  vec2 depthRG=texture2D(solarShadowMap,uv).rg;
  // Normalize before multiplication to stay in mediump range.
  float closest=dot(depthRG,vec2(.99610895,.00389105));
  visibility+=step(q.z-bias,closest);
 }
 float strength=1.-skyWeather.x*.48;
 float shade=1.-(1.-visibility/9.)*strength;
 return mix(fallback,shade,smoothstep(.015,.085,edge));
}
// Finite ray-box intersection. These are authored architectural envelope
// proxies, not recursive screen-space reflections or a framebuffer copy.
float facadeHit(vec3 pos,vec3 ray,vec4 rect,float height){
 vec3 center=vec3(rect.x,height*.5,rect.y);
 vec3 halfSize=vec3(rect.z,height*.5,rect.w);
 vec3 inv=1./(mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))*max(abs(ray),vec3(.0001)));
 vec3 a=(center-halfSize-pos)*inv,b=(center+halfSize-pos)*inv;
 vec3 lo=min(a,b),hi=max(a,b);
 float enter=max(lo.x,max(lo.y,lo.z)),leave=min(hi.x,min(hi.y,hi.z));
 return enter>.015&&leave>=enter?enter:1000.;
}
vec3 urbanReflection(vec3 pos,vec3 reflected){
 float horizon=smoothstep(-.18,.34,reflected.y);
 vec3 env=skyEnvironment(reflected,.38);
 float closest=75.;vec3 facadeImage=env;
 for(int i=0;i<6;i++){
  vec4 facade=reflectorFacades[i];if(facade.x<.01)continue;
  vec4 rect=reflectorBounds[i];float t=facadeHit(pos,reflected,rect,facade.x);
  if(t>=closest)continue;
  closest=t;vec3 hit=pos+reflected*t;
  vec2 rel=abs(hit.xz-rect.xy)/max(rect.zw,vec2(.01));
  float axis=rel.x>rel.y?hit.z:hit.x;
  vec2 bay=fract(vec2(axis*.63,hit.y*.49));
  float window=smoothstep(.12,.22,bay.x)*(1.-smoothstep(.76,.88,bay.x))*smoothstep(.16,.27,bay.y)*(1.-smoothstep(.70,.83,bay.y));
  vec3 wall=facade.yzw*(.25+.62*daylight);
  vec3 glass=mix(vec3(.12,.23,.33),sky*.76,daylight)+vec3(.13,.085,.03)*(1.-daylight)*window;
  vec3 image=mix(wall,glass,window*.88);
  facadeImage=image;
 }
 return mix(env,facadeImage,(1.-smoothstep(42.,75.,closest))*.93);
}
float urbanSun(vec3 pos,vec3 ray){
 float shade=1.;
 for(int i=0;i<6;i++){
  vec4 facade=reflectorFacades[i];if(facade.x<.01)continue;
  float t=facadeHit(pos,ray,reflectorBounds[i],facade.x);
  shade=min(shade,mix(.32,1.,smoothstep(35.,65.,t)));
 }
 return shade;
}
float vehicleGround(vec3 pos){
 if(interior>.5||detailLevel<.5||pos.y<-.02||pos.y>.19)return 1.;
 float shade=1.;
 for(int i=0;i<4;i++){
  vec4 v=trafficLights[i];if(dot(v.zw,v.zw)<.5)continue;
  vec2 offset=pos.xz-v.xy;
  vec2 axis=v.zw,forward=vec2(-axis.y,axis.x);
  vec2 local=vec2(dot(offset,axis),dot(offset,forward));
  float contact=length(max(abs(local)-vec2(.89,1.53),0.));
  float tight=mix(.42,1.,smoothstep(.0,.36,contact));
  vec2 sun=-sunDir.xz*min(1.35/max(.24,sunDir.y),4.);
  vec2 delta=vec2(dot(sun,axis),dot(sun,forward));
  float t=clamp(dot(local,delta)/max(.001,dot(delta,delta)),0.,1.);
  float castDistance=length(max(abs(local-delta*t)-vec2(.89,1.53),0.));
  float projected=mix(.68,1.,smoothstep(.03,.38+t*.34,castDistance));
  shade=min(shade,min(tight,mix(1.,projected,daylight)));
 }
 return shade;
}
vec3 trafficPool(vec3 pos){
 if(interior>.5||detailLevel<.5||pos.y<-.02||pos.y>.19||daylight>.71)return vec3(0.);
 vec3 lamps=vec3(0.);
 for(int i=0;i<4;i++){
  vec4 v=trafficLights[i];if(dot(v.zw,v.zw)<.5)continue;
  vec2 offset=pos.xz-v.xy;vec2 axis=v.zw;
  float ahead=dot(offset,vec2(axis.y,-axis.x))-1.55,side=abs(dot(offset,axis));
  float beam=smoothstep(.02,.85,ahead)*(1.-smoothstep(3.,7.5,ahead))*(1.-smoothstep(.30+ahead*.10,.80+ahead*.30,side));
  lamps+=vec3(.24,.27,.32)*beam*(1.-daylight);
 }
 return min(lamps,vec3(.36));
}
vec3 interiorBounce(vec3 pos,vec3 n,vec3 v,vec3 base,float rough){
 vec3 outLight=vec3(0.);
 for(int i=0;i<4;i++){
  vec4 source=architecturalLights[i];float power=abs(source.w);if(power<.01)continue;
  vec3 ray=source.xyz-pos;
  float sq=dot(ray,ray),inv=inversesqrt(max(.05,sq));
  vec3 toward=ray*inv;
  float range=max(1.,power*.52);
  float fade=(1.-smoothstep(19.*range,69.*range,sq))/(1.+sq*.32);
  float lambert=max(0.,dot(n,toward));
  // Shielded fittings wash the wall below them and fade before the next bay.
  float downward=.25+.75*smoothstep(-.40,.55,toward.y);
  float skin=.11+.89*lambert;
  float sparkle=0.;
  if(detailLevel>.5){
   vec3 hf=normalize(toward+v+vec3(.00001));
   // Finite ceiling fittings spread along the floor at grazing angles.
   float gloss=1.-rough;
   float fresnel=.04+.96*pow(1.-clamp(dot(v,hf),0.,1.),5.);
   sparkle=pow(clamp(dot(n,hf),0.,1.),mix(86.,12.,rough))*gloss*lambert*.24;
   if(n.y>.72 && pos.y<.12 && toward.y>.2){
    vec3 mirrored=reflect(-v,n);
    float cone=clamp(dot(mirrored,toward),0.,1.);
    float spread=clamp(.42*inv+.28*rough,.035,.42);
    float highlight=smoothstep(1.-spread*spread,1.,cone);
    sparkle+=highlight*gloss*(.09+.35*fresnel)*lambert;
   }
  }
  vec3 tint=source.w<0.?vec3(.77,.89,1.):vec3(1.,.82,.64);
  outLight+=tint*(base*skin+vec3(sparkle))*fade*downward*power;
 }
 return outLight;
}
void main(){
 if(canalReflectionPass>.5 && (worldPos.y < .0495 ||
   (surface.x>7.5 && surface.x<8.5))) discard;
 if(surface.x>23.5&&surface.x<24.5){
  vec3 lunarDelta=eyePos-worldPos;
  vec3 lunarView=normalize(lunarDelta/max(1.,max(abs(lunarDelta.x),max(abs(lunarDelta.y),abs(lunarDelta.z)))));
  float limb=smoothstep(0.,1.,abs(dot(normalize(normal),lunarView)));
  vec3 moonRadiance=color*(.92+.19*limb)+vec3(.085,.075,.055);
  gl_FragColor=vec4(clamp(moonRadiance,0.,1.),1.);return;
 }
 if(surface.x>12.5&&surface.x<13.5){
  vec3 ray=normalize(worldPos-eyePos);
  float bands=.50+.5*sin(worldPos.z*2.7+.66*sin(worldPos.x*.62));
  float moon=exp(-abs(worldPos.x-109.+sin(worldPos.z*1.1)*.57)*.37);
  float shore=smoothstep(98.,120.,worldPos.z);
  vec3 pool=color*(.50+bands*.11)+vec3(.11,.12,.19)*pow(1.-abs(ray.y),6.);
  pool+=vec3(.25,.36,.53)*moon*shore*(.14+.26*bands);
  gl_FragColor=vec4(pool,1.);return;
 }
 if(surface.x>11.5&&surface.x<12.5){gl_FragColor=vec4(color,1.);return;}
 if(surface.x>8.5&&surface.x<9.5){
  // Scale a distant sky ray before normalize: mediump squared length can
  // overflow for this actual 410m sky prism on WebGL1 implementations.
  vec3 skyDelta=worldPos-eyePos;
  vec3 ray=normalize(skyDelta/max(1.,max(abs(skyDelta.x),max(abs(skyDelta.y),abs(skyDelta.z)))));
  float elevation=clamp(ray.y,0.,1.);
  vec3 zenith=mix(vec3(.015,.023,.064),vec3(.10,.29,.53),daylight);
  vec3 air=mix(sky,zenith,smoothstep(0.,.75,elevation));
  float sun=max(0.,dot(ray,normalize(sunDir)));
  // Horizon aerosol and broad forward scatter approximate a directional
  // lighting environment; this remains an authored procedural sky, not HDRI.
  float hazeBand=exp(-5.*elevation)*daylight;
  air+=mix(vec3(.13,.15,.19),sunTint*.20,pow(sun,4.))*hazeBand*(.28+skyWeather.y*.85);
  air+=sunTint*(pow(sun,11.)*.055+pow(sun,60.)*.10+pow(sun,1200.)*.56)*daylight*(1.-skyWeather.x*.48);
  float starOcclusion=0.;
  // Distant, gently drifting cloud layers. No added geometry or texture fetch.
  if(skyWeather.x>.001){
   vec2 cloudPlane=ray.xz/(.30+max(0.,ray.y))*2.5+skyWeather.zw;
   float cloudNoise=materialNoise(cloudPlane)*.70;
   if(detailLevel>.5)cloudNoise+=materialNoise(cloudPlane*2.7+vec2(4.,8.))*.30;
   else cloudNoise+=.15;
   float threshold=mix(.76,.25,skyWeather.x);
   float cover=smoothstep(threshold-.07,threshold+.12,cloudNoise)*smoothstep(.015,.15,ray.y);
   vec3 cloudLight=mix(vec3(.085,.105,.17),vec3(.69,.73,.77),daylight);
   cloudLight+=sunTint*.15*pow(sun,8.)*daylight;
   starOcclusion=cover*.88;air=mix(air,cloudLight,starOcclusion);
  }
  if(hdrEnvironmentReady>.5&&detailLevel>.5){vec3 radiance=sampleHdrEnvironment(ray);vec3 mapped=radiance/(vec3(.85)+radiance*.57);air=mix(air,clamp(mapped,0.,1.),.43);}
  // Local blue-hour art direction, blended into the existing sky dome.
  float lunar=(1.-smoothstep(27.,48.,length(eyePos.xz-vec2(109.,80.))))*smoothstep(.20,.75,ray.z);
  if(lunar>.001){
   vec3 along=normalize(vec3(109.,34.,140.)-eyePos);
   float lift=smoothstep(-.02,.58,ray.y);
   vec3 dusk=mix(vec3(.32,.33,.47),vec3(.055,.078,.20),lift);
   dusk+=vec3(.26,.26,.44)*exp(-17.*length(ray-along));
   dusk+=vec3(.19,.095,.096)*exp(-9.*abs(ray.y-.018));
   air=mix(air,dusk,lunar);
  }
  // HYG v4.1 J2000 stars: actual directional lookup, never hash dots.
  // Reference sky follows the simulated game hour, not local civil time.
  if(starSkyReady>.5&&daylight<.42&&ray.y>0.){
   vec3 eq=normalize(starSkyBasis*ray);
   vec2 starUV=vec2(fract(atan(eq.y,eq.x)/6.283185307+1.),acos(clamp(eq.z,-1.,1.))/3.141592654);
   vec3 stars=texture2D(starSkyMap,starUV).rgb;
   float darkness=1.-smoothstep(.18,.42,daylight);
   float clearSky=(1.-starOcclusion)*mix(1.,.45,clamp(skyWeather.y,0.,1.));
   float peak=max(stars.r,max(stars.g,stars.b));
   vec3 luminous=stars/max(peak,.0001)*(1.-exp(-peak*4.5));
   air+=luminous*darkness*clearSky*smoothstep(.035,.22,ray.y);
  }
  gl_FragColor=vec4(clamp(air,0.,1.),1.);return;
 }
 vec3 n=normalize(normal);if(!gl_FrontFacing)n=-n;
 vec3 key=normalize(sunDir);vec3 viewDir=normalize(eyePos-worldPos);vec3 halfDir=normalize(key+viewDir);
 float grain=hash(floor(worldPos*24.)),coarse=hash(floor(worldPos*3.));
 float horizontal=clamp(abs(n.y),0.,1.);
 float finish=mix(.92+grain*.12,.91+coarse*.13,.25);
 float metallic=smoothstep(.15,.55,color.b-color.r*.4)*.32;
 float roughness=mix(.78,.32,metallic),kind=surface.x;
 if(kind>.5){roughness=surface.y;metallic=surface.z;}
 float foliage=step(20.5,kind)*(1.-step(21.5,kind));
 float facadeGlass=step(22.5,kind)*(1.-step(23.5,kind));
 if(facadeGlass>.5){metallic=.08;if(detailLevel<.5){roughness=.12;metallic=.12;}}
 if(foliage>.5){roughness=.87;metallic=0.;}
 float streetWear=0.,materialAO=1.;
 if(detailLevel>.5){
  float fineFade=1.-smoothstep(16.,58.,length((eyePos-worldPos).xz));
  if(kind>13.5&&kind<14.5){
   vec2 p=worldPos.xz;
   // Broad continuous patches give worn asphalt a satin sheen, not a mirror.
   streetWear=smoothstep(.24,.78,.50+.25*sin(p.x*.68+p.y*.23)+.20*sin(p.y*.54-p.x*.17));
   roughness=mix(.72,.31,streetWear);
   vec2 repairGrid=p*.36;
   float repaired=step(.82,hash(vec3(floor(repairGrid),17.)));
   vec2 rim=min(fract(repairGrid),1.-fract(repairGrid));
   float patch=repaired*smoothstep(.018,.075,min(rim.x,rim.y));
   finish*=mix(1.,.96+(.15*(grain-.5))-.18*streetWear-.065*patch,fineFade);
   if(fineFade>.01)n=reliefNormal(n,fineRelief(p,vec2(4.5,5.1)),fineFade*(.045-.024*streetWear));
   roughness=clamp(roughness+.09*(coarse-.5)*fineFade,.26,.85);
   materialAO=mix(1.,.91+.09*streetWear-.045*patch,fineFade);
  }else if(kind>14.5&&kind<15.5&&horizontal>.6){
   vec2 tile=worldPos.xz*vec2(1.25,1.66);
   tile.x+=mod(floor(tile.y),2.)*.5;
   vec2 seam=min(fract(tile),1.-fract(tile));
   float joint=smoothstep(.027,.064,min(seam.x,seam.y));
   finish*=mix(1.,mix(.69,.95+hash(vec3(floor(tile),8.))*.11,joint),fineFade);
   if(fineFade>.01)n=reliefNormal(n,jointRelief(tile)*.55+fineRelief(worldPos.xz,vec2(2.6,3.8))*.045,fineFade);
   roughness=mix(roughness,mix(.91,.67+.08*(coarse-.5),joint),fineFade);
   materialAO=mix(1.,jointOcclusion(tile),fineFade);
  }else if(kind>15.5&&kind<16.5){
   vec3 axis=abs(n);
   vec2 surfaceUv=axis.y>max(axis.x,axis.z)?worldPos.xz:(axis.x>axis.z?worldPos.zy:worldPos.xy);
   // One base-colour sample; material value only, with no baked light.
   float stone=limestoneReady>.5?dot(texture2D(limestoneMap,surfaceUv*.44).rgb,vec3(.2126,.7152,.0722)):.74+(coarse-.5)*.11;
   // Analytic micro-relief from mortar edges plus the mip-filtered limestone grain.
   vec2 courses=surfaceUv*vec2(.83,1.57);
   courses.x+=.5*mod(floor(courses.y),2.);
   vec2 joints=min(fract(courses),1.-fract(courses));
   float edge=min(joints.x,joints.y);
   // Cut blocks absorb water differently. Anchor the tide line to the floor.
   float block=materialHash(floor(courses));
   float foot=interior>.5?0.:1.-smoothstep(.08,.72+.26*block,worldPos.y);
   float weather=foot*(1.-horizontal)*(.38+.62*coarse);
   float grout=mix(.81,1.,smoothstep(.009,.030,edge));
   finish*=mix(1.,.945+.11*block-.16*weather,fineFade);
   float bevel=.035*(smoothstep(.016,.038,edge)-smoothstep(.040,.058,edge));
   finish*=mix(1.,(.62+stone*.52)*grout+bevel,.50+.50*fineFade);
   if(fineFade>.01)n=reliefNormal(n,jointRelief(courses)*.36+fineRelief(surfaceUv,vec2(2.1,3.2))*.035,fineFade);
   roughness=mix(roughness,clamp(.65+(1.-stone)*.21+(1.-grout)*.19-.11*weather,.48,.94),fineFade);
   materialAO=mix(1.,jointOcclusion(courses),fineFade);
  }else if(kind>17.5&&kind<18.5&&fineFade>.01){
   vec2 p=surfacePlane(worldPos,n);
   float lime=materialNoise(p*1.4),trowel=materialNoise(p*vec2(3.2,9.1));
   finish*=mix(1.,.96+.12*(lime-.5)+.07*(trowel-.5)+.025*(grain-.5),fineFade);
   if(fineFade>.01)n=reliefNormal(n,fineRelief(p,vec2(1.7,3.6)),.055*fineFade);
   roughness=clamp(roughness+.11*(trowel-.5)*fineFade,.78,.96);
   float runoff=materialNoise(p*vec2(4.7,.39));
   float moisture=(1.-horizontal)*(1.-smoothstep(.07,.55+.28*lime,worldPos.y));
   finish*=1.-fineFade*moisture*(.056+.12*runoff);
   materialAO=mix(1.,.94+.06*lime,fineFade);
  }else if(kind>18.5&&kind<19.5){
   float pores=hash(floor(worldPos*190.));
   finish*=mix(1.,.97+pores*.052,.7*fineFade);
   // Subtle pores only nearby: no plastic-like uniform specular lobe.
   if(fineFade>.01){
    vec2 p=surfacePlane(worldPos,n);
    vec2 drift=vec2(materialNoise(p*.9),materialNoise(p+vec2(13.,9.)))-.5;
    n=reliefNormal(n,fineRelief(p+drift*.27,vec2(8.,7.)),.014*fineFade);
   }
   roughness=clamp(roughness+.10*(coarse-.5)*fineFade,.52,.76);
  }else if(kind>19.5&&kind<20.5){
   vec3 grid=abs(n.x)>abs(n.z)?worldPos.zyx:worldPos.xyz;
   float weave=sin(grid.x*186.+.24*sin(grid.y*129.))*sin(grid.y*160.);
   finish*=mix(1.,.97+.052*weave+.035*grain,fineFade);
   if(fineFade>.01)n=reliefNormal(n,fineRelief(surfacePlane(worldPos,n),vec2(5.,8.)),.065*fineFade);
   roughness=clamp(roughness+.06*weave*fineFade,.83,.97);
   materialAO=mix(1.,.92+.075*abs(weave),fineFade);
  }else if(kind>.5&&kind<1.5&&horizontal<.48){
   vec2 uv=abs(n.x)>abs(n.z)?worldPos.zy:worldPos.xy;
   vec2 grid=uv*vec2(.64,1.21);grid.x+=mod(floor(grid.y),2.)*.5;
   vec2 joint=min(fract(grid),1.-fract(grid));
   finish*=mix(1.,mix(.79,.98+.11*hash(vec3(floor(grid),3.)),smoothstep(.018,.049,min(joint.x,joint.y))),fineFade*.77);
   if(fineFade>.01)n=reliefNormal(n,jointRelief(grid),.33*fineFade);
   roughness=mix(roughness,.67+.24*(1.-jointOcclusion(grid)),fineFade);
   materialAO=mix(1.,jointOcclusion(grid),fineFade);
  }else if(kind>21.5&&kind<22.5&&horizontal<.45&&interior<.5&&fineFade>.01){
   // Original ashlar atlas. One mip-filtered sample packs neutral albedo and
   // tangent-normal slopes; no geometry, displacement or additional samples.
   // A proper oriented normal changes the grazing sun/shadow in the joints.
   bool xwall=abs(n.x)>abs(n.z);
   vec2 uv=xwall?worldPos.zy:worldPos.xy;
   if(streetAshlarReady>.5){
    vec3 packedAshlar=texture2D(streetAshlarMap,uv/vec2(2.4,1.2)).rgb;
    finish*=mix(1.,.51+packedAshlar.r*.64,fineFade);
    vec2 tilt=(packedAshlar.gb*2.-1.)*(fineFade*.82);
    vec3 axis=xwall?vec3(0.,0.,1.):vec3(1.,0.,0.);
    vec3 tangent=normalize(axis-n*dot(axis,n));
    vec3 up=vec3(0.,1.,0.);
    vec3 bitangent=normalize(up-n*dot(up,n)-tangent*dot(up,tangent));
    n=normalize(n*sqrt(max(.18,1.-dot(tilt,tilt)))+tangent*tilt.x+bitangent*tilt.y);
    roughness=mix(roughness,.67+.25*(1.-packedAshlar.r),fineFade);
    // Packed neutral albedo/normal relief supplies a bounded cavity proxy.
    materialAO=mix(1.,.70+.30*packedAshlar.r,fineFade);
   }else{
    // Fail closed on missing texture: the previous inexpensive staggered
    // stone pattern remains, without an uninitialised normal or blank wall.
    vec2 grid=uv*vec2(1.6667,3.3333);grid.x+=mod(floor(grid.y),2.)*.5;
    vec2 joint=min(fract(grid),1.-fract(grid));
    finish*=mix(1.,mix(.76,.98,smoothstep(.017,.055,min(joint.x,joint.y))),fineFade*.77);
    if(fineFade>.01)n=reliefNormal(n,jointRelief(grid),.31*fineFade);
    materialAO=mix(1.,jointOcclusion(grid),fineFade);
   }
  }else if(kind>1.5&&kind<2.5&&fineFade>.01){
   vec2 p=surfacePlane(worldPos,n);finish*=mix(1.,marbleDetail(p,grain),fineFade);
   // Honed stone has softer reflections on the mineral seams.
   float polish=materialNoise(p*.72+vec2(.31,2.1));
   roughness=clamp(roughness+fineFade*(.075*(coarse-.5)+.095*(polish-.5)),.18,.43);
   if(fineFade>.01)n=reliefNormal(n,fineRelief(p,vec2(.65,1.3)),.018*fineFade);
  }
  else if(kind>2.5&&kind<3.5){finish*=1.+fineFade*.032*sin(worldPos.y*61.+coarse*2.);}
  else if(kind>4.5&&kind<5.5&&fineFade>.01){
   vec2 p=surfacePlane(worldPos,n);finish*=mix(1.,walnutDetail(p,grain),fineFade);
   float board=floor(p.x*4.);
   float pore=materialNoise(vec2(p.x*18.,p.y*.61));
   float patina=materialHash(vec2(board,3.));
   finish*=1.+fineFade*(.08*(patina-.5)+.06*(pore-.5));
   roughness=clamp(roughness+fineFade*(.06*(coarse-.5)+.09*(pore-.5)),.48,.76);
   if(fineFade>.01)n=reliefNormal(n,fineRelief(p,vec2(4.,.7)),.045*fineFade);
   materialAO=mix(1.,.95+.045*coarse,fineFade);
  }
  else if(kind>6.5&&kind<7.5){finish*=.96+.06*grain;}
  // A true numeric normal/roughness/cavity texture overlays the authored
  // material only nearby. No texture fetch for glass, paint, skin or sky.
  if(surfacePackReady>.5&&fineFade>.01&&(kind>.5&&kind<1.5||kind>4.5&&kind<5.5||kind>13.5&&kind<16.5||kind>17.5&&kind<18.5||kind>19.5&&kind<20.5)){
   vec2 uv=surfacePlane(worldPos,normalize(normal))*mix(1.7,3.8,step(13.5,kind));
   vec4 surfaceSample=texture2D(surfacePack,uv);
   n=reliefNormal(n,surfaceSample.rg*2.-1.,fineFade*.26);
   roughness=mix(roughness,clamp(roughness+(surfaceSample.b-.76)*.39,.085,1.),fineFade);
   materialAO=min(materialAO,mix(1.,surfaceSample.a,fineFade*.48));
  }
 }
 // Inputs stay finite even with unusual authored material channels.
 roughness=clamp(roughness,.085,1.);metallic=clamp(metallic,0.,1.);
 float ndl=max(0.,dot(n,key)),ndv=max(.001,dot(n,viewDir)),ndh=max(.001,dot(n,halfDir));
 float fill=max(0.,dot(n,normalize(vec3(-.72,.35,-.3))));
 vec3 base=max(vec3(.001),color*finish);
 // Original generated diffuse scans in a 2x2 atlas. Fold coordinates at
 // each edge and inset the sample area to isolate neighbouring mip tiles.
 if(interior>.5 && detailLevel>.5 && atlasReady>.5){
  bool wood=abs(kind-5.)<.48,marble=abs(kind-2.)<.48;
  bool stone=abs(kind-16.)<.48,plaster=abs(kind-18.)<.48;
  if(wood||marble||stone||plaster){
   vec2 quadrant=vec2(marble||plaster?1.:0.,stone||plaster?1.:0.);
   vec2 scale=wood?vec2(1.05,.43):vec2(marble?.31:.57);
   vec2 local=surfacePlane(worldPos,n)*scale;
   vec2 tile=1.-abs(fract(local*.5)*2.-1.);
   vec3 scan=texture2D(interiorAtlas,(quadrant+.035+tile*.93)*.5).rgb;
   vec3 mean=wood?vec3(.54,.34,.21):(stone?vec3(.76,.68,.59):
      (marble?vec3(.95,.93,.91):vec3(.93,.87,.79)));
   vec3 variation=clamp(scan/mean,vec3(.46),vec3(1.55));
   float nearWeight=1.-smoothstep(5.,16.,length(eyePos-worldPos));
   base*=mix(vec3(1.),variation,(wood?.60:.92)*nearWeight);
   roughness=clamp(roughness+.18*(1.-dot(variation,vec3(.25,.65,.10)))*nearWeight,.12,.98);
  }
 }
 // Cook-Torrance microfacet BRDF: GGX distribution, Smith-Schlick visibility,
 // Schlick Fresnel and energy-conserving diffuse, with optional procedural HDR probe.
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
 float cloud=skyWeather.x*(1.-interior);
 if(detailLevel>.5){
  // Separate local micro-cavity attenuation of indirect diffuse; keep direct
  // sunlight unoccluded and avoid double-darkening existing projected shadows.
  vec3 diffuseHue=vec3(1.);
  if(interior<.5){vec3 environment=skyEnvironment(n,.85);diffuseHue=mix(diffuseHue,clamp(environment+.68,.78,1.15),.35);}
  ambient*=diffuseHue*materialAO;
 }
 vec3 direct=(diffuse*2.15+spec*.85)*sunTint*ndl*(.22+.78*daylight)*(1.-cloud*.34)+base*.11*fill;
 float contact=mix(.76,1.,smoothstep(.0,.48,worldPos.y))*mix(1.,.93,1.-horizontal);
 float carPaint=step(16.5,kind)*(1.-step(17.5,kind));
 float buildingOcclusion=1.;
 if(carPaint>.5&&interior<.5&&detailLevel>.5)buildingOcclusion=urbanSun(worldPos,key);
 vec2 projectedShadow=groundShadow(worldPos,n,kind);
 float solarShade=min(solarVisibility(n,key,projectedShadow.x*buildingOcclusion),projectedShadow.y);
 vec3 lit=(ambient*mix(1.,buildingOcclusion,.29)+direct*solarShade)*mood*contact*vehicleGround(worldPos);
 lit+=trafficPool(worldPos);
 // A subtle back-lit crown, not a transmissive or physically exact foliage model.
 if(foliage>.5)lit+=base*max(0.,dot(-n,key))*.16*daylight;
 // Skin and leaf transmission are single-lobe, bounded screen-space-free
 // approximations. No volumetric diffusion, thickness mesh or ray tracing.
 if(detailLevel>.5&&kind>18.5&&kind<19.5){
  float back=max(0.,dot(-n,key)),wrap=max(0.,(dot(n,key)+.34)/1.34)-ndl;
  float transmission=clamp(back*.11+wrap*.15,0.,.16)*(.22+.78*daylight);
  lit+=base*vec3(1.,.48,.28)*transmission*(1.-cloud*.30);
 }
 if(waterMemoryNight>.001&&interior<.5){
  vec2 canal=vec2((-76.-worldPos.z)/1.15,-200.-worldPos.x);
  float dy=min(min(abs(canal.y+8.),abs(canal.y-1.)),min(abs(canal.y-17.3),min(abs(canal.y-24.),abs(canal.y-35.))));
  float bank=abs(abs(canal.x)-4.22)*1.15,pool=exp(-.095*(dy*dy+bank*bank+(worldPos.y-2.7)*(worldPos.y-2.7)))*waterMemoryNight;
  lit+=base*vec3(.62,.31,.095)*pool;
  if(kind>7.5&&kind<8.5){float shimmer=.62+.38*sin(worldPos.z*17.+worldPos.x*6.7);lit+=vec3(.54,.27,.078)*pool*shimmer*pow(1.-ndv,2.);}
 }

 if(interior>.5){
  lit+=base*vec3(.10,.105,.115)*(.69+.31*horizontal);
  lit+=interiorBounce(worldPos,n,viewDir,base,roughness)*contact*mix(1.,materialAO,.28);
  if(kind>1.5&&kind<2.5&&horizontal>.7&&detailLevel>.5){
   float grazing=pow(1.-ndv,4.);
   lit+=base*vec3(.18,.16,.13)*grazing*(1.-roughness)*.45;
  }
  lit*=roomContact(worldPos,n,kind);
 }
 if(kind>16.5&&kind<17.5&&detailLevel>.5){
  float coat=.10+.58*pow(1.-ndv,4.);
  vec3 reflected=reflect(-viewDir,n);
  vec3 reflection=urbanReflection(worldPos,reflected);
  lit+=coat*reflection;
  lit+=sunTint*.18*pow(ndh,74.)*ndl*(.25+.75*daylight)*buildingOcclusion;
 }
 if(streetWear>0.){
  float grazing=pow(1.-ndv,4.);
  vec3 sheen=mix(vec3(.12,.16,.22),vec3(.30,.36,.41),daylight);
  lit+=sheen*(.015+.25*grazing)*streetWear;
 }
 // Reflected dusk light lifts street silhouettes without washing out interiors.
 lit+=base*vec3(.055,.078,.115)*(1.-daylight)*(1.-interior);
 if(facadeGlass>.5&&detailLevel>.5&&interior<.5){
  // A bounded architectural pane model: sky/ground environment at grazing
  // angles and a stable simulated warm interior at dusk. Not a real occupant,
  // ray tracing or a transparent aperture. No ray-box loops or extra textures.
  vec3 reflected=reflect(-viewDir,n);
  float horizon=smoothstep(-.12,.36,reflected.y);
  vec3 reflectedSky=detailLevel>.5?skyEnvironment(reflected,roughness)+vec3(.07):mix(vec3(.15,.16,.17),sky*.95+vec3(.17,.18,.20),horizon);
  float fresnelPane=.21+.66*pow(1.-ndv,4.);
  float night=1.-smoothstep(.25,.62,daylight);
  float warm=step(.58,surface.z);
  vec3 glow=mix(vec3(.92,.56,.24),vec3(.69,.79,.87),step(.90,surface.z));
  vec3 behindGlass=base*.42+vec3(.025,.034,.04)+glow*warm*night*(.29+.18*surface.z);
  lit=mix(behindGlass,reflectedSky,fresnelPane)+spec*sunTint*.20*ndl*daylight;
 }else if((kind>3.5&&kind<4.5)||facadeGlass>.5){
  vec3 reflected=reflect(-viewDir,n);float horizon=smoothstep(-.28,.55,reflected.y);
  vec3 glassEnvironment=detailLevel>.5?skyEnvironment(reflected,roughness):mix(vec3(.12,.13,.16),sky+.12,horizon);
  lit+=glassEnvironment*(.16+.48*pow(1.-ndv,3.));
  lit+=vec3(.35,.25,.12)*(.16*(1.-daylight));
 }
 if(kind>7.5&&kind<8.5){float ripple=.5+.5*sin(worldPos.x*17.+worldPos.z*11.);lit+=mix(vec3(.035,.12,.17),sky*.65,ripple)*(.22+.34*pow(1.-ndv,4.));}
 if(kind>5.5&&kind<6.5)lit+=color*(.40+.42*(1.-daylight));
 if(kind>10.5&&kind<11.5)lit+=base*(.20+.13*fill)*vec3(.78,.87,1.);
 if(kind>18.5&&kind<19.5)lit+=base*vec3(.30,.14,.08)*pow(1.-ndv,2.)*.32;
 lit+=F0*(.06+.04*daylight);
 float vivid=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
 lit+=color*max(0.,vivid-.48)*(.10+.22*(1.-daylight));
 vec3 mapped=lit/(vec3(.69)+lit*.42);
 // This sample is rendered from a true mirrored camera above the same
 // authored water plane. Only the canal top receives the static mirror.
 if(canalReflectionReady>.5 && canalReflectionPass<.5 &&
    kind>7.5 && kind<8.5 && abs(worldPos.y-.0475)<.012 && n.y>.85 &&
    worldPos.x>=-274.01 && worldPos.x<=-173.99 &&
    worldPos.z>=-86.36 && worldPos.z<=-65.64){
  vec2 uv=gl_FragCoord.xy/max(canalReflectionViewport,vec2(1.));
  vec2 ripple=vec2(sin(worldPos.x*2.7+worldPos.z*5.1),
                   cos(worldPos.z*3.4-worldPos.x*4.6))*.0025;
  vec3 mirror=texture2D(canalReflectionMap,clamp(uv+ripple,vec2(.002),vec2(.998))).rgb;
  float reflectance=.025+.78*pow(1.-clamp(ndv,0.,1.),4.);
  mapped=mix(mapped,mirror*vec3(.86,.95,.99),reflectance);
 }
 float distanceFog=fog*fog*(1.-interior*.86);
 distanceFog=clamp(distanceFog+skyWeather.y*fog*(1.-interior),0.,.86);
 vec3 airlight=mix(sky,sky*.89+vec3(.048,.053,.065),1.-interior);
 gl_FragColor=vec4(mix(clamp(mapped,0.,1.),airlight,distanceFog),1.);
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
const loopLength=trafficLoop.reduce((sum,[x,z],i)=>{
 const [nx,nz]=trafficLoop[(i+1)%trafficLoop.length];
 return sum+Math.hypot(nx-x,nz-z);
},0);
const wrapPhase=d=>((d%loopLength)+loopLength)%loopLength;
export const TRAFFIC_HEADWAY=6.5;
const trafficColors=[[.66,.47,.86],[.27,.55,.72],[.75,.72,.68],[.35,.67,.55],[.74,.34,.39],[.38,.42,.55]];
const normalSlots=Array.from({length:12},(_,i)=>i);
const calmSlots=[0,3,6,9];
// Insert eight new agents halfway between existing agents instead of shifting their phases.
const denseOffsets=[0,1,3,4,6,7,9,10].map(i=>i*46+23);
const offsets=normalSlots.map(i=>i*46).concat(denseOffsets);
export const TRAFFIC_MODES=Object.freeze({
 calm:Object.freeze({count:4,speed:3.5,yieldFactor:1}),
 normal:Object.freeze({count:12,speed:5.2,yieldFactor:1}),
 dense:Object.freeze({count:20,speed:4,yieldFactor:1.35})
});
export function normalizeTrafficMode(mode){
 return Object.hasOwn(TRAFFIC_MODES,mode)?mode:'auto';
}
export function resolveTrafficMode(mode,hour){
 const choice=normalizeTrafficMode(mode);
 return choice==='auto'?(hour>=6&&hour<18?'normal':'calm'):choice;
}
export function trafficAt(seconds,delays=[],count=12,speedScale=5.2){
 const t=Number.isFinite(seconds)?seconds:0;
 const speed=Number.isFinite(speedScale)&&speedScale>=0?speedScale:5.2;
 const ids=count===4?calmSlots:Array.from({length:Number.isFinite(count)?Math.max(0,Math.min(20,Math.floor(count))):12},(_,i)=>i);
 return ids.map(id=>({...pointAlongPath(trafficLoop,(t-(delays[id]||0))*speed+offsets[id],true),id,color:trafficColors[id%trafficColors.length]}));
}

// Authoritative fixed-step street positions shared by rendering and contact tests.
// Track accumulated path distance so a mode/speed change never jumps existing agents.
export function createStreetTraffic({vehicleBlocked=blockedVehicle}={}){
 let distance=0,delta=0,time=0,mode='normal',before=[],current=[],order=[];
 const delays=Array(20).fill(0),until=Array(20).fill(0),travel=Array(20).fill(0);
 const brakeUntil=Array(20).fill(0),speedFactor=Array(20).fill(1);
 let active=new Set();
 const phase=id=>wrapPhase(distance-delays[id]+offsets[id]);
 const sample=(id,along)=>({...pointAlongPath(trafficLoop,along,true),id,color:trafficColors[id%trafficColors.length]});
 function advance(nextTime,dt,choice){
  time=nextTime;mode=Object.hasOwn(TRAFFIC_MODES,choice)?choice:'normal';
  delta=dt*TRAFFIC_MODES[mode].speed;
  for(let id=0;id<delays.length;id++){
   const stop=time<brakeUntil[id];
   speedFactor[id]=stop?Math.max(0,speedFactor[id]-dt*10/TRAFFIC_MODES[mode].speed):Math.min(1,speedFactor[id]+dt*.65);
   travel[id]=time<until[id]?0:delta*speedFactor[id];
   delays[id]+=delta-travel[id];
  }
  distance+=delta;
 }
 function restrict(id,limit){
  if(limit>=travel[id])return false;
  delays[id]+=travel[id]-limit;travel[id]=limit;return true;
 }
 function resolveQueue(){
  // Monotonic relaxation propagates a hold backward, including the loop seam.
  // Never push a vehicle backward or advance it farther than its own step.
  for(let pass=0;pass<order.length;pass++){
   let changed=false;
   for(let i=order.length-1;i>=0;i--){
    const a=order[i],b=order[(i+1)%order.length];
    const gap=i===order.length-1?b.phase+loopLength-a.phase:b.phase-a.phase;
    changed=restrict(a.id,Math.max(0,gap-TRAFFIC_HEADWAY+travel[b.id]))||changed;
   }
   if(!changed)break;
  }
  // An immediate late hold also updates the authoritative array consumed by contacts.
  for(let i=0;i<before.length;i++){
   const npc=before[i],id=npc.id;
   current[i]=travel[id]===0?npc:sample(id,distance-delays[id]+offsets[id]);
  }
 }
 return {
  get current(){return current},
  step(nextTime,dt,choice,occupants=[]){
   const profile=TRAFFIC_MODES[Object.hasOwn(TRAFFIC_MODES,choice)?choice:'normal'];
   const candidates=trafficAt(distance,delays,profile.count,1).filter(npc=>!vehicleBlocked(npc.x,npc.z,2.2));
   const selected=candidates.filter(npc=>active.has(npc.id)),waiting=[];
   for(const npc of candidates)if(!active.has(npc.id)){
    if(!occupants.every(p=>Math.hypot(npc.x-p.x,npc.z-p.z)>4.5))continue;
    if(selected.every(other=>{
     const gap=wrapPhase(phase(npc.id)-phase(other.id));
     return Math.min(gap,loopLength-gap)>=TRAFFIC_HEADWAY;
    }))selected.push(npc);else waiting.push(npc.id);
   }
   active=new Set(selected.map(npc=>npc.id));
   before=candidates.filter(npc=>active.has(npc.id));
   order=before.map(npc=>({id:npc.id,phase:phase(npc.id)})).sort((a,b)=>a.phase-b.phase||a.id-b.id);
   advance(nextTime,dt,choice);
   for(const id of waiting)restrict(id,0);
   // Guard the actual path arc at <=0.2m, using the same vehicle world collider.
   for(const {id,phase:from} of order){
    const wanted=travel[id],steps=Math.ceil(wanted/.20);
    for(let i=1;i<=steps;i++){
     const along=wanted*i/steps,p=pointAlongPath(trafficLoop,from+along,true);
     if(vehicleBlocked(p.x,p.z,2.2)){restrict(id,wanted*(i-1)/steps);break}
    }
   }
   current=[];
   resolveQueue();
   return {before,now:current};
  },
  idle(nextTime,dt,choice){
   advance(nextTime,dt,choice);
   before=[];current=[];order=[];active.clear();
  },
  hold(index,seconds=0){
   const npc=before[index];
   if(!npc)return;
   const id=npc.id;
   if(restrict(id,0))resolveQueue();
   const duration=mode==='dense'?Math.max(.35,seconds*TRAFFIC_MODES[mode].yieldFactor):seconds;
   until[id]=Math.max(until[id],time+duration);
  },
  brake(index,seconds){
   const npc=before[index];
   if(!npc||!Number.isFinite(seconds)||seconds<=0)return;
   brakeUntil[npc.id]=Math.max(brakeUntil[npc.id],time+Math.min(2,seconds));
  },
  braking(id){return time<brakeUntil[id]||active.has(id)&&travel[id]<delta-1e-8;},
  // Anticipate a turn ahead on the authored path rather than changing sim state.
  signal(id){
   if(!active.has(id))return 0;
   const along=distance-delays[id]+offsets[id];
   const a=pointAlongPath(trafficLoop,along,true),b=pointAlongPath(trafficLoop,along+3.5,true);
   const angle=Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading));
   return Math.abs(angle)>.23?Math.sign(angle):0;
  },
  reset(){
   delays.fill(0);until.fill(0);travel.fill(0);brakeUntil.fill(0);speedFactor.fill(1);
   active.clear();before=[];current=[];order=[];
  }
 };
}
