// Original visual trail. No world state, collision, archaeology or objective
// credit. Call only with BEFORE/AFTER positions of accepted actor movement.
const finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.z),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const SURFACES=new Set(['sand','dust']);
export const FOOTPRINTS=Object.freeze({spacing:.64,side:.095,length:.30,width:.145,offset:.028,fadeMs:18000,mobileMax:48,desktopMax:96,maxMove:1.5});
export function createFootprintTrail({groundAt,surfaceAt,blocked=()=>false,mobile=false,spacing=FOOTPRINTS.spacing,fadeMs=FOOTPRINTS.fadeMs}={}){
 if(typeof groundAt!=='function'||typeof surfaceAt!=='function'||typeof blocked!=='function'||!finite(spacing)||spacing<.35||spacing>1.3||!finite(fadeMs)||fadeMs<1000||fadeMs>60000)throw Error('Invalid footprint adapter');
 const max=mobile?FOOTPRINTS.mobileMax:FOOTPRINTS.desktopMax;let marks=[],carry=0,side=1,last=null,seq=0;
 const stableGround=(x,z)=>{try{const y=groundAt(x,z);return finite(y)?y:null}catch{return null}};
 function surface(x,z){try{return SURFACES.has(surfaceAt(x,z))&&blocked(x,z,.025)===false}catch{return false}}
 function stamp(x,z,dx,dz,time){
  const right={x:-dz,z:dx},foot=side;side=-side;
  x+=right.x*foot*FOOTPRINTS.side;z+=right.z*foot*FOOTPRINTS.side;
  const h=stableGround(x,z);if(h===null||!surface(x,z))return null;
  const a=stableGround(x-.07,z),b=stableGround(x+.07,z),c=stableGround(x,z-.07),d=stableGround(x,z+.07);if([a,b,c,d].some(v=>v===null))return null;
  const sx=(b-a)/.14,sz=(d-c)/.14;if(Math.hypot(sx,sz)>.65)return null;
  const norm=Math.hypot(sx,1,sz),normal=[-sx/norm,1/norm,-sz/norm];
  // Small footprint grid projected on the exact accepted surface. Fail closed
  // if any decal sample crosses onto non-dust, obstruction or invalid ground.
  const positions=[],nx=5,nz=7;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const u=(i/(nx-1)-.5)*FOOTPRINTS.width,v=(j/(nz-1)-.5)*FOOTPRINTS.length,xx=x+right.x*u+dx*v,zz=z+right.z*u+dz*v,yy=stableGround(xx,zz);if(yy===null||!surface(xx,zz)||Math.abs(yy-h)>.18)return null;positions.push(xx,yy+FOOTPRINTS.offset,zz)}
  const m=Object.freeze({id:++seq,x,y:h,z,foot,time,forward:Object.freeze([dx,dz]),normal:Object.freeze(normal),positions:Object.freeze(positions),nx,nz});
  marks.push(m);if(marks.length>max)marks.splice(0,marks.length-max);return m;
 }
 function clear(){marks=[];carry=0;side=1;last=null;}
 function accept({before,after,time,mode='walk',scene='ground'}={}){
  if(!point(before)||!point(after)||!finite(time)||typeof scene!=='string'){clear();return []}
  if(mode!=='walk'){if(last&&last.scene!==scene)clear();carry=0;last={...after,scene};return []}
  if(last&&(scene!==last.scene||Math.hypot(before.x-last.x,before.z-last.z)>.08)){clear()}
  const dx=after.x-before.x,dz=after.z-before.z,dist=Math.hypot(dx,dz);last={...after,scene};
  if(dist>FOOTPRINTS.maxMove){clear();last={...after,scene};return []}
  if(dist<1e-6)return [];
  const ux=dx/dist,uz=dz/dist,created=[];let offset=spacing-carry;
  while(offset<=dist+1e-8){const m=stamp(before.x+ux*offset,before.z+uz*offset,ux,uz,time);if(m)created.push(m);offset+=spacing;}
  carry=(carry+dist)%spacing;if(carry<1e-8||spacing-carry<1e-8)carry=0;
  return created;
 }
 function visible(time){if(!finite(time))return [];marks=marks.filter(m=>time-m.time<fadeMs);return marks.map(m=>({...m,alpha:clamp((1-Math.max(0,time-m.time)/fadeMs)*1.5,0,1)*.52}));}
 return Object.freeze({accept,clear,visible,get count(){return marks.length},max});
}
