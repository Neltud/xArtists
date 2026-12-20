import {boulevardLoop,pointAlongPath,blockedVehicle} from './city-map.mjs';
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
export const fragmentSource=`precision mediump float;varying vec3 color;varying vec3 worldPos;varying vec3 normal;varying vec3 surface;varying float fog;uniform float daylight;uniform vec3 sky;uniform vec3 mood;uniform float interior;uniform vec3 eyePos;uniform vec3 sunDir;uniform vec3 sunTint;uniform float detailLevel;uniform vec4 shadowCasters[8];
float hash(vec3 q){return fract(sin(dot(mod(q,vec3(127.)),vec3(12.9898,31.416,7.23)))*4375.85);}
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
 vec3 base=max(vec3(.001),color*finish);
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
 if(kind>7.5&&kind<8.5){float ripple=.5+.5*sin(worldPos.x*17.+worldPos.z*11.);lit+=mix(vec3(.035,.12,.17),sky*.65,ripple)*(.22+.34*pow(1.-ndv,4.));}
 if(kind>5.5&&kind<6.5)lit+=color*(.40+.42*(1.-daylight));
 if(kind>10.5&&kind<11.5)lit+=base*(.20+.13*fill)*vec3(.78,.87,1.);
 lit+=F0*(.06+.04*daylight);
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
const trafficLoop=boulevardLoop(2.4);
const loopLength=trafficLoop.reduce((sum,[x,z],i)=>{
 const [nx,nz]=trafficLoop[(i+1)%trafficLoop.length];
 return sum+Math.hypot(nx-x,nz-z);
},0);
const wrapPhase=d=>((d%loopLength)+loopLength)%loopLength;
// 3.65m body plus clearance, including the tight boulevard turnarounds.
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
 let active=new Set();
 const phase=id=>wrapPhase(distance-delays[id]+offsets[id]);
 const sample=(id,along)=>({...pointAlongPath(trafficLoop,along,true),id,color:trafficColors[id%trafficColors.length]});
 function advance(nextTime,dt,choice){
  time=nextTime;mode=Object.hasOwn(TRAFFIC_MODES,choice)?choice:'normal';
  delta=dt*TRAFFIC_MODES[mode].speed;
  for(let id=0;id<delays.length;id++){
   travel[id]=time<until[id]?0:delta;
   delays[id]+=delta-travel[id];
  }
  distance+=delta;
 }
 function restrict(id,limit){
  if(limit>=travel[id])return false;
  delays[id]+=travel[id]-limit;travel[id]=limit;return true;
 }
 function resolveQueue(){
  // Monotonic relaxation propagates a stopped leader's constraint backward,
  // even across the loop seam. At most N passes, no pushes or reverse travel.
  for(let pass=0;pass<order.length;pass++){
   let changed=false;
   for(let i=order.length-1;i>=0;i--){
    const a=order[i],b=order[(i+1)%order.length];
    const gap=i===order.length-1?b.phase+loopLength-a.phase:b.phase-a.phase;
    changed=restrict(a.id,Math.max(0,gap-TRAFFIC_HEADWAY+travel[b.id]))||changed;
   }
   if(!changed)break;
  }
  // Update the same array so a caller holding now sees late player-induced yields.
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
   // Existing agents take priority. A newly enabled slot must clear occupants
   // and the live queue; it waits offscreen rather than spawning inside a car.
   const selected=candidates.filter(npc=>active.has(npc.id)),waiting=[];
   for(const npc of candidates)if(!active.has(npc.id)){
    if(!occupants.every(p=>Math.hypot(npc.x-p.x,npc.z-p.z)>4.5))continue;
    if(selected.every(other=>{
     const gap=wrapPhase(phase(npc.id)-phase(other.id));
     return Math.min(gap,loopLength-gap)>=TRAFFIC_HEADWAY;
    }))selected.push(npc);
    else waiting.push(npc.id);
   }
   active=new Set(selected.map(npc=>npc.id));
   before=candidates.filter(npc=>active.has(npc.id));
   order=before.map(npc=>({id:npc.id,phase:phase(npc.id)})).sort((a,b)=>a.phase-b.phase||a.id-b.id);
   advance(nextTime,dt,choice);
   // A congested inactive slot waits while the live lane advances past it.
   for(const id of waiting)restrict(id,0);
   // Guard the actual path arc, not a straight chord across a bend. A blocked
   // segment stops at the last free sample; the queue follows, never reroutes.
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
   // Dense traffic is more cautious after a contact; no extra force or damage.
   const duration=mode==='dense'?Math.max(.35,seconds*TRAFFIC_MODES[mode].yieldFactor):seconds;
   until[id]=Math.max(until[id],time+duration);
  },
  reset(){
   delays.fill(0);until.fill(0);travel.fill(0);active.clear();before=[];current=[];order=[];
  }
 };
}
