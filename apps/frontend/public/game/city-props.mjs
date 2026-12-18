// Bounded local ground prop physics; no gameplay economy or persistent damage.
import {gardenSites,buildings,blocked,move} from './city-map.mjs'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const propProfiles=Object.freeze({
 wood:Object.freeze({mass:12,r:.45,bounce:.20,drag:3.2,color:[.48,.29,.15]}),
 metal:Object.freeze({mass:28,r:.43,bounce:.32,drag:2.6,color:[.43,.49,.55]}),
 glass:Object.freeze({mass:8,r:.36,bounce:.08,drag:3.9,color:[.30,.65,.74]})
})
export function createStreetProps(){
 const result=[]
 for(const g of gardenSites)for(const [i,kind] of ['wood','metal','glass'].entries()){
  const profile=propProfiles[kind],x=g.x-3.1+i*2.7,z=g.z-g.sign*4.6
  if(blocked(x,z,profile.r+.25)||buildings.some(b=>Math.hypot(x-b.door.x,z-b.door.z)<4)||result.some(p=>Math.hypot(p.x-x,p.z-z)<2))continue
  result.push({id:g.id+'-'+kind,kind,x,z,vx:0,vz:0,damage:0})
 }
 return result
}
export function addPropDamage(prop,impulse){
 if(!Number.isFinite(impulse)||impulse<=0||prop.broken)return;
 prop.damage=clamp((prop.damage||0)+Math.max(0,impulse-1)*.075,0,1);
 if(prop.kind==='glass'&&prop.damage>=.75){prop.broken=true;prop.vx=prop.vz=0;}
}
export function pushStreetProps(props,from,to,radius,mass,dt){
 const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz),hits=[]
 if(!Number.isFinite(length)||length<.001||!Number.isFinite(dt)||dt<=0)return hits
 for(const p of props){
  if(p.broken)continue;
  const k=propProfiles[p.kind],ax=p.x-from.x,az=p.z-from.z,t=clamp((ax*dx+az*dz)/(length*length),0,1)
  if(Math.hypot(ax-dx*t,az-dz*t)>radius+k.r)continue
  if(Math.hypot(p.x-to.x,p.z-to.z)>Math.hypot(ax,az)&&t===0)continue
  const speed=length/dt,impulse=Math.min(8,speed*mass/(mass+k.mass)*.75)
  p.vx=clamp(p.vx+dx/length*impulse,-8,8);p.vz=clamp(p.vz+dz/length*impulse,-8,8)
  addPropDamage(p,impulse)
  hits.push({x:p.x,z:p.z,material:p.kind,strength:clamp(impulse/8,.1,1)})
 }
 return hits
}
export function stepStreetProps(props,dt,wet=0){
 dt=clamp(Number.isFinite(dt)?dt:0,0,.05);wet=clamp(Number.isFinite(wet)?wet:0,0,1)
 for(const p of props){
  if(p.broken)continue;
  const k=propProfiles[p.kind],dx=p.vx*dt,dz=p.vz*dt
  if(Math.abs(dx)+Math.abs(dz)<.00001){p.vx=p.vz=0;continue}
  const q=move(p,dx,dz,k.r)
  if(Math.abs(q.x-p.x-dx)>.001)p.vx*=-k.bounce
  if(Math.abs(q.z-p.z-dz)>.001)p.vz*=-k.bounce
  p.x=q.x;p.z=q.z
  const drag=Math.exp(-k.drag*(1-.45*wet)*dt);p.vx*=drag;p.vz*=drag
 }
 for(let i=0;i<props.length;i++)for(let j=i+1;j<props.length;j++){
  const a=props[i],b=props[j];if(a.broken||b.broken)continue;
  const ka=propProfiles[a.kind],kb=propProfiles[b.kind],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=ka.r+kb.r
  if(d>=min||d<1e-6)continue
  const nx=dx/d,nz=dz/d,closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz
  if(closing>0){
   const impulse=(1+Math.min(ka.bounce,kb.bounce))*closing/(1/ka.mass+1/kb.mass)
   a.vx-=impulse*nx/ka.mass;a.vz-=impulse*nz/ka.mass;b.vx+=impulse*nx/kb.mass;b.vz+=impulse*nz/kb.mass;
   addPropDamage(a,impulse/ka.mass);addPropDamage(b,impulse/kb.mass);
  }
  const shift=(min-d)*.5
  const p=move(a,-nx*shift,-nz*shift,ka.r),q=move(b,nx*shift,nz*shift,kb.r)
  a.x=p.x;a.z=p.z;b.x=q.x;b.z=q.z
 }
}
export function appendStreetProps(m,props,player,overview=false){
 for(const p of props){
  if(!overview&&Math.hypot(p.x-player.x,p.z-player.z)>60)continue
  const k=propProfiles[p.kind],c=k.color.map(v=>v*(1-.35*p.damage));
  if(p.broken){
   for(let i=0;i<7;i++){const a=i*2.399,r=.17+i*.055,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;m.tri([x-.10,.095,z],[x+.13,.098,z+.05],[x,.16,z-.10],[.36,.63,.70]);}
   continue;
  }
  if(p.kind==='wood'){
   m.box(p.x,.02,p.z,.78,.70,.78,c)
   for(const y of [.15,.37,.59])m.box(p.x,y,p.z+.40,.78,.045,.02,[.26,.15,.08])
  }else if(p.kind==='metal'){
   m.prism(p.x,.02,p.z,.42,.80,c,12)
   for(const y of [.13,.59])m.prism(p.x,y,p.z,.44,.065,[.25,.28,.32],12)
  }else{
   m.box(p.x,.02,p.z,.58,.67,.58,c)
   m.box(p.x,.68,p.z,.62,.06,.62,[.55,.59,.63]);
   if(p.damage>.12){const z=p.z+.294,x=p.x,crack=[.12,.28,.34];m.tri([x-.21,.64,z],[x+.02,.38,z],[x-.005,.38,z],crack);m.tri([x+.02,.38,z],[x+.22,.15,z],[x+.19,.15,z],crack);if(p.damage>.4)m.tri([x+.02,.38,z],[x+.26,.48,z],[x+.26,.46,z],crack);}
  }
 }
}

// Prevent walking/driving through props; allow moving out of an existing overlap.
export function streetPropContact(props,from,to,radius){
 const dx=to.x-from.x,dz=to.z-from.z,sq=dx*dx+dz*dz
 if(![from.x,from.z,to.x,to.z,radius].every(Number.isFinite)||radius<0||sq<1e-10)return null
 for(const p of props){
  if(p.broken)continue;
  const r=radius+propProfiles[p.kind].r,ax=p.x-from.x,az=p.z-from.z
  const start=ax*ax+az*az,end=(p.x-to.x)**2+(p.z-to.z)**2
  if(start<r*r&&end>start)continue
  const t=clamp((ax*dx+az*dz)/sq,0,1)
  if((ax-t*dx)**2+(az-t*dz)**2<r*r)return p
 }
 return null
}

// Local cosmetic deformation of the car body, not a rigid-body crash solver.
export function carImpactDamage(damage,speed,strength){
 const before=Number.isFinite(damage)?clamp(damage,0,1):0;
 if(!Number.isFinite(speed)||!Number.isFinite(strength))return before;
 return clamp(before+Math.max(0,Math.abs(speed)-2)*clamp(strength,0,1)*.035,0,1);
}
export function deformCarPoint(x,y,z,front=0,rear=0){
 const d=clamp(z<0?front:rear,0,1),t=clamp((Math.abs(z)-1.12)/.73,0,1);
 if(!d||!t||y>.84||y<.18)return [x,y,z];
 return [x*(1-.065*d*t),y-.07*d*t,z-Math.sign(z)*.30*d*t*(.65+.35*Math.cos(x*3))];
}
