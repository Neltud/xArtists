// Local, decorative wheel-surface detail. Samples accepted simulation poses
// after movement/traffic holds; no friction, damage, control or network changes.
// The world has no rain simulation today: wet=true is an explicit opt-in only.
export const WHEEL_CONTACTS=Object.freeze([
 Object.freeze({id:'front-left',x:-.90,z:-1.12}),
 Object.freeze({id:'front-right',x:.90,z:-1.12}),
 Object.freeze({id:'rear-left',x:-.90,z:1.10}),
 Object.freeze({id:'rear-right',x:.90,z:1.10}),
]);
export const WHEEL_FX_BUDGET=Object.freeze({
 vehicles:5,performanceVehicles:2,tracks:160,particles:80,
 tracksPerFrame:16,particlesPerFrame:20,performanceTracksPerFrame:8,
 renderTracks:80,renderParticles:64,performanceRenderTracks:24,
 radius:28,performanceRadius:15,trackLife:5.0,particleLife:.70,
});
const B=WHEEL_FX_BUDGET,TRACK_SPACING=.36,PARTICLE_SPACING=.52;
const ROAD=[.265,.278,.287],DRY_TRACK=[.063,.070,.076],WET_TRACK=[.105,.122,.136];
const DRY_DUST=[.44,.43,.39],WET_DROPLET=[.58,.69,.75];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const pose=v=>finite(v)&&Number.isFinite(v.heading);
const headingDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const key=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
const wheelPoint=(v,w)=>{
 const c=Math.cos(v.heading),s=Math.sin(v.heading);
 return {x:v.x+w.x*c-w.z*s,z:v.z+w.x*s+w.z*c};
};
export function wheelContactPoints(vehicle){
 if(!pose(vehicle))return [];
 return WHEEL_CONTACTS.map(w=>({id:w.id,...wheelPoint(vehicle,w)}));
}
// Match the authored asphalt strips and their original y offsets rather
// than treating every walkable place as a dusty road. Conservative inset
// avoids painting gutters or extrapolating beyond segment end points.
export function createWheelSurfaceSampler(roads){
 const cells=new Map();
 for(const [index,r] of (Array.isArray(roads)?roads:[]).entries()){
  if(!Array.isArray(r.path)||!Number.isFinite(r.width)||r.width<=.40)continue;
  const half=r.width*.5-.16;
  for(let i=1;i<r.path.length;i++){
   const a=r.path[i-1],b=r.path[i];if(!Array.isArray(a)||!Array.isArray(b)||![...a,...b].every(Number.isFinite))continue;
   const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;if(l2<1e-8)continue;
   const section={id:r.id,index,a,dx,dz,l2,half,y:.074+index*.00055};
   for(let x=Math.floor((Math.min(a[0],b[0])-half)/12);x<=Math.floor((Math.max(a[0],b[0])+half)/12);x++)
    for(let z=Math.floor((Math.min(a[1],b[1])-half)/12);z<=Math.floor((Math.max(a[1],b[1])+half)/12);z++){
     const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(section);
    }
  }
 }
 return (p,{wet=false}={})=>{
  if(!finite(p))return null;
  let best=null;
  for(const s of cells.get(key(p.x,p.z))||[]){
   const t=((p.x-s.a[0])*s.dx+(p.z-s.a[1])*s.dz)/s.l2;if(t<0||t>1)continue;
   if(Math.hypot(p.x-s.a[0]-t*s.dx,p.z-s.a[1]-t*s.dz)>s.half)continue;
   if(!best||s.index>best.index)best=s;
  }
  return best?{id:best.id,index:best.index,y:best.y,kind:wet===true?'wet':'dry'}:null;
 };
}
function rectangle(a,b,width,y){
 const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);if(l<1e-6)return null;
 const nx=-dz/l*width*.5,nz=dx/l*width*.5;
 return [[a.x+nx,y,a.z+nz],[b.x+nx,y,b.z+nz],[b.x-nx,y,b.z-nz],[a.x-nx,y,a.z-nz]];
}
function distanceTo(a,b){return finite(a)&&finite(b)?Math.hypot(a.x-b.x,a.z-b.z):Infinity;}
function stampPose(a,b,t){
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,heading:a.heading+headingDelta(a.heading,b.heading)*t};
}
function clippedTrack(contact,dx,dz,sample,wet,strength){
 // Short patches follow the accepted direction, not accelerator request.
 // Verify all four corners on the same road, so no tracks cross a curb.
 const surface=sample(contact,{wet});if(!surface)return null;
 const length=.32,width=.14+.025*strength;
 const a={x:contact.x-dx*length,z:contact.z-dz*length},b={x:contact.x+dx*.045,z:contact.z+dz*.045};
 const corners=rectangle(a,b,width,surface.y+.0025);
 if(!corners||corners.some(([x,,z])=>sample({x,z},{wet})?.index!==surface.index))return null;
 return {a,b,x:contact.x,z:contact.z,width,y:surface.y+.0025,kind:surface.kind,strength};
}
function noise(n,k){
 // Bounded integer-independent pseudo-random seed, deterministic per stamp.
 const x=Math.sin((n+1)*127.1+(k+1)*311.7)*43758.5453;
 return x-Math.floor(x);
}
function particle(contact,dx,dz,surface,sequence,wheel,speed,strength){
 const side=wheel%2?1:-1,r=noise(sequence,wheel);
 // Tiny particles shed from the actual contact patch, behind motion and
 // laterally outward; never engines/exhaust or decorative static wheel smoke.
 const drift=.18+.30*r,back=.65+.65*noise(sequence,wheel+4);
 const size=.026+.028*r+.018*strength;
 return {x:contact.x,z:contact.z,y:surface.y+.035,kind:surface.kind,wheel:WHEEL_CONTACTS[wheel].id,
  vx:-dx*back-dz*side*drift,vz:-dz*back+dx*side*drift,
  rise:.36+.25*r+.012*Math.min(speed,18),size,life:.43+.24*noise(sequence,wheel+8)};
}
function emission(prev,dist,spacing,limit){
 const total=prev+dist,count=Math.min(limit,Math.floor(total/spacing));
 return {points:Array.from({length:count},(_,i)=>clamp((spacing-prev+i*spacing)/dist,0,1)),remainder:total%spacing};
}
export function createWheelSurfaceFX(roads){
 const sample=createWheelSurfaceSampler(roads);
 let baselines=new Map(),tracks=[],particles=[],lastTime=null,sequence=0;
 const stats=(spawnTracks=0,spawnParticles=0,playerSpawnTracks=0,playerSpawnParticles=0)=>({tracks:tracks.length,particles:particles.length,spawnTracks,spawnParticles,playerSpawnTracks,playerSpawnParticles});
 function prune(now){
  tracks=tracks.filter(t=>now>=t.at&&now-t.at<B.trackLife);
  particles=particles.filter(t=>now>=t.at&&now-t.at<t.life);
 }
 function suspend(){baselines.clear();lastTime=null}
 function reset(){suspend();tracks=[];particles=[];sequence=0}
 function observe(now,vehicles,{focus=null,reduced=false,performance=false,overview=false,wet=false}={}){
  if(!Number.isFinite(now))return stats();
  if(reduced){reset();return stats()}
  if(lastTime!==null&&now<lastTime){reset()}
  prune(now);
  if(overview||!finite(focus)){suspend();return stats()}
  // Never create history from paused redraws; rendering is a separate read.
  if(lastTime===now)return stats();
  const dt=lastTime===null?0:now-lastTime;lastTime=now;
  const radius=performance?B.performanceRadius:B.radius;
  const maxVehicles=performance?B.performanceVehicles:B.vehicles;
  const valid=(Array.isArray(vehicles)?vehicles:[]).filter(v=>pose(v)&&(typeof v.id==='string'||Number.isInteger(v.id))&&distanceTo(v,focus)<=radius);
  const selected=valid.sort((a,b)=>distanceTo(a,focus)-distanceTo(b,focus)||String(a.id).localeCompare(String(b.id))).slice(0,maxVehicles);
  const updated=new Map();
  let spawnedTracks=0,spawnedParticles=0,playerTracks=0,playerParticles=0;
  for(const v of selected){
   if(updated.has(v.id))continue;
   const old=baselines.get(v.id);
   const next={x:v.x,z:v.z,heading:v.heading,grounded:v.grounded===true,trackCarry:0,particleCarry:0};
   updated.set(v.id,next);
   if(!old||!old.grounded||!next.grounded||dt<=0||dt>.18)continue;
   const x=v.x-old.x,z=v.z-old.z,dist=Math.hypot(x,z),speed=dist/dt;
   // Ignore static and pure rotations, activation jumps, resets, or stale
   // observations. The upper bound exceeds legitimate arcade road speed.
   if(dist<1e-5||dist>Math.min(3.9,dt*30+.06)||speed<.40)continue;
   const dx=x/dist,dz=z/dist,h=v.heading;
   const lateral=Math.abs(x*Math.cos(h)+z*Math.sin(h))/dt;
   const turn=Math.abs(headingDelta(old.heading,h))/dt;
   const slip=(v.braking===true&&speed>2.3)||(speed>3.5&&(lateral>1.3||turn>.58));
   const strength=clamp(.24+speed/24+(slip?.20:0),.24,.95);
   // Asphalt does not gain black skid marks from gentle cruising. Merely
   // rolling rapidly can shed subtle grit, not exhaust; wet requires opt-in.
   const trackAllowed=slip;
   const particleAllowed=!performance&&(slip||speed>6.0||wet===true&&speed>3);
   if(trackAllowed){
    const remaining=Math.floor(((performance?B.performanceTracksPerFrame:B.tracksPerFrame)-spawnedTracks)/4);
    const marks=emission(old.trackCarry,dist,TRACK_SPACING,remaining);
    next.trackCarry=marks.remainder;
    for(const t of marks.points){
     const at=stampPose(old,next,t);
     for(const [i,w] of WHEEL_CONTACTS.entries()){
      const point=wheelPoint(at,w),mark=clippedTrack(point,dx,dz,sample,wet,strength);
      if(mark){tracks.push({...mark,at:now,vehicle:v.id,wheel:w.id,sequence:sequence*4+i});spawnedTracks++;if(v.id==='player')playerTracks++}
     }sequence++;
    }
   }
   if(particleAllowed){
    const remaining=Math.floor((B.particlesPerFrame-spawnedParticles)/4);
    const sparks=emission(old.particleCarry,dist,PARTICLE_SPACING,remaining);
    next.particleCarry=sparks.remainder;
    for(const t of sparks.points){
     const at=stampPose(old,next,t);
     for(const [i,w] of WHEEL_CONTACTS.entries()){
      const point=wheelPoint(at,w),surface=sample(point,{wet});if(!surface)continue;
      particles.push({...particle(point,dx,dz,surface,sequence,i,speed,strength),at:now,vehicle:v.id});spawnedParticles++;if(v.id==='player')playerParticles++;
     }sequence++;
    }
   }
  }
  baselines=updated;
  if(tracks.length>B.tracks)tracks.splice(0,tracks.length-B.tracks);
  if(particles.length>B.particles)particles.splice(0,particles.length-B.particles);
  return stats(spawnedTracks,spawnedParticles,playerTracks,playerParticles);
 }
 // Render-only. Opaque engine has no transparent decal pass: soften by
 // asphalt-colour blending and shrinking footprint/particle, not fake alpha.
 function append(mesh,now,materialColor,{focus=null,reduced=false,performance=false,overview=false,detail=true}={}){
  if(reduced||overview||!finite(focus)||!Number.isFinite(now))return {tracks:0,particles:0,triangles:0};
  const radius=performance?B.performanceRadius:B.radius;
  const visibleTracks=tracks.filter(t=>now>=t.at&&now-t.at<B.trackLife&&distanceTo(t,focus)<=radius)
   .slice(-(performance?B.performanceRenderTracks:B.renderTracks));
  let triangles=0;
  for(const t of visibleTracks){
   const fade=clamp(1-(now-t.at)/B.trackLife,0,1);
   const col=materialColor(mix(ROAD,t.kind==='wet'?WET_TRACK:DRY_TRACK,t.strength*fade), 'asphalt');
   const quad=rectangle(t.a,t.b,t.width*(.72+.28*fade),t.y);
   if(!quad)continue;mesh.quad(...quad,col);triangles+=2;
   // Two subtle angled tread channels, no reconstructed texture/normal map.
   // Their vertices remain inside the contact patch. Extra geometry is
   // bounded and disabled in reduced/performance/standard distant tiers.
   if(detail&&!performance&&distanceTo(t,focus)<12&&fade>.28){
    const [a,b,c,d]=quad,at=(u,v)=>mix(mix(a,b,u),mix(d,c,u),v);
    const line=materialColor(mix(ROAD,[.036,.040,.045],t.strength*fade*.75),'asphalt');
    for(const u of [.25,.62]){
     const p=[at(u,.16),at(u+.035,.16),at(u+.15,.84),at(u+.115,.84)].map(q=>[q[0],q[1]+.0004,q[2]]);
     mesh.quad(...p,line);triangles+=2;
    }
   }
  }
  let drawnParticles=0;
  if(!performance)for(const p of particles.filter(p=>now>=p.at&&now-p.at<p.life&&distanceTo(p,focus)<=radius*.67).slice(-B.renderParticles)){
   const age=now-p.at,fade=1-age/p.life,r=p.size*(.4+.6*fade),x=p.x+p.vx*age,z=p.z+p.vz*age;
   const y=p.y+p.rise*age-.25*age*age;
   const col=materialColor(mix(ROAD,p.kind==='wet'?WET_DROPLET:DRY_DUST,fade*.82),'stone');
   mesh.tri([x-r,y,z],[x+r,y,z],[x,y+r*1.65,z],col);
   if(detail)mesh.tri([x,y,z-r],[x,y,z+r],[x,y+r*1.65,z],col);
   drawnParticles++;triangles+=detail?2:1;
  }
  return {tracks:visibleTracks.length,particles:drawnParticles,triangles};
 }
 // Copy-only diagnostic snapshots, never expose mutable internal buffers.
 function snapshot(){return {tracks:tracks.map(t=>({...t,a:{...t.a},b:{...t.b}})),particles:particles.map(p=>({...p}))};}
 return {observe,append,suspend,reset,snapshot};
}
