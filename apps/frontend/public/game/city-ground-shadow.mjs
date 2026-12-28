// Bounded analytic shadow proxies, no framebuffer or geometry pass.
// Radius / height are world metres. Negative height identifies a dynamic
// actor/vehicle that the optional static depth-map cannot contain.
export const SHADOW_LIMIT=8;
export const SHADOW_LOW_LIMIT=4;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function projectedDistance(p,focus,sun){
 const length=Math.min(Math.abs(p.h)/Math.max(.24,sun[1]),p.h<0?6:30);
 const dx=-sun[0]*length,dz=-sun[2]*length,ox=focus.x-p.x,oz=focus.z-p.z;
 const t=clamp((ox*dx+oz*dz)/Math.max(.001,dx*dx+dz*dz),0,1);
 return Math.max(0,Math.hypot(ox-dx*t,oz-dz*t)-p.r);
}
export function exteriorShadowCasters({focus,player,actors=[],vehicles=[],buildings=[],landmarks=[],sun=[0,1,0],lift=0,driving=false,low=false}={}){
 const out=new Float32Array(SHADOW_LIMIT*4);if(!finite(focus)||!Array.isArray(sun)||sun.length!==3||!sun.every(Number.isFinite))return out;
 const dynamic=[];
 if(finite(player)&&!driving&&Number.isFinite(lift)&&lift<.65)dynamic.push({x:player.x,z:player.z,r:.29,h:-1.72,priority:0});
 for(const p of actors)if(finite(p)&&distance(p,focus)<16)dynamic.push({x:p.x,z:p.z,r:.28,h:-1.65,priority:1});
 for(const p of vehicles)if(finite(p)&&distance(p,focus)<24)dynamic.push({x:p.x,z:p.z,r:1.04,h:-1.38,priority:1});
 dynamic.sort((a,b)=>a.priority-b.priority||distance(a,focus)-distance(b,focus));
 const statics=[...buildings,...landmarks].filter(b=>finite(b)&&[b.w,b.depth,b.height].every(v=>Number.isFinite(v)&&v>0)).map(b=>({x:b.x,z:b.z,r:Math.min(b.w,b.depth)*.48,h:Math.min(35,b.height)})).filter(b=>projectedDistance(b,focus,sun)<42).sort((a,b)=>projectedDistance(a,focus,sun)-projectedDistance(b,focus,sun));
 // Keep up to four slots for architecture even on dense streets; fill unused
 // slots from the other category. Pin the player contact first.
 const limit=low?SHADOW_LOW_LIMIT:SHADOW_LIMIT,dynamicLimit=limit/2;
 const selectedDynamic=dynamic.slice(0,dynamicLimit),selectedStatic=statics.slice(0,limit-selectedDynamic.length);
 const spare=limit-selectedDynamic.length-selectedStatic.length;
 const chosen=[...selectedDynamic,...selectedStatic,...dynamic.slice(dynamicLimit,dynamicLimit+spare)];
 chosen.forEach((p,i)=>out.set([p.x,p.z,p.r,p.h],i*4));return out;
}
