// Neutral indoor floor contact shading: existing shadow uniform slots are
// reused with rectangular furniture/elliptical actor footprints. No geometry,
// collision, synthetic light fixture or FBO allocation.
export const INDOOR_CONTACT_LIMIT=8;
export const INDOOR_CONTACT_LOW_LIMIT=4;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const grounded=new Set(['library-column','library-stack','library-reading','column','shelf','ceramic-case','podium','assembly-bench','mall-counter','mall-plinth','mall-seat','mall-column','mall-island','market-art-mount']);
export function interiorContactEligible({inside,inspection,overview,introCamera,film}={}){
 return !!inside?.room&&!inside.stair&&!inside.museum&&!inside.room.archiveScene&&!inspection&&!overview&&!introCamera&&!film;
}
function offsets(p,lights,actor){
 // Choose one of the same four fixtures actually bound for illumination;
 // if none is above the body, use symmetric diffuse contact, not a sun cast.
 const near=lights.filter(l=>l[1]>p.h+.25&&Math.abs(l[3])>.01)
  .sort((a,b)=>((a[0]-p.x)**2+(a[2]-p.z)**2+(a[1]-p.h)**2)/Math.abs(a[3])-((b[0]-p.x)**2+(b[2]-p.z)**2+(b[1]-p.h)**2)/Math.abs(b[3]))[0];
 if(!near)return [0,0];
 const ratio=Math.min(.14,p.h/Math.max(.7,near[1]-p.h)*.11),dx=(p.x-near[0])*ratio,dz=(p.z-near[2])*ratio;
 const scale=Math.min(1,(actor?.18:.26)/Math.max(.001,Math.hypot(dx,dz)));
 return [dx*scale,dz*scale];
}
function footprint(o){
 if(!finite(o)||![o.w,o.d,o.h].every(v=>Number.isFinite(v)&&v>0)||o.h<=.12)return null;
 // Match the authored bases of generic display/easel, desks and lounge
 // furniture; other actual fixtures use their conservative floor footprint.
 const base=['screen','panel','display','easel'].includes(o.kind)?[.7,.9]:['desk','console','stall'].includes(o.kind)?[.88,.85]:['bench','lounge'].includes(o.kind)?[1,.83]:[1,1];
 return {...o,halfW:o.w*.5*base[0],halfD:o.d*.5*base[1],actor:false};
}
export function packInteriorContacts(room,player,residents=[],lightBuffer=[],{low=false,lift=0}={}){
 const out=new Float32Array(INDOOR_CONTACT_LIMIT*4);if(!room||!finite(player))return out;
 const lights=Array.from({length:Math.min(4,Math.floor(lightBuffer.length/4))},(_,i)=>Array.from(lightBuffer.slice(i*4,i*4+4))).filter(a=>a.every(Number.isFinite));
 const actor=p=>({...p,halfW:.25,halfD:.18,h:1.72,actor:true});
 const pin=Number.isFinite(lift)&&lift<.45?[actor(player)]:[];
 const others=[...(room.objects||[]).map(footprint).filter(Boolean),...(room.fixtures||[]).filter(o=>grounded.has(o.kind)).map(footprint).filter(Boolean),...residents.filter(finite).map(actor)];
 const edgeDistance=p=>Math.hypot(Math.max(0,Math.abs(p.x-player.x)-p.halfW),Math.max(0,Math.abs(p.z-player.z)-p.halfD));
 const limit=low?INDOOR_CONTACT_LOW_LIMIT:INDOOR_CONTACT_LIMIT;
 const selected=[...pin,...others.sort((a,b)=>edgeDistance(a)-edgeDistance(b)).slice(0,limit-pin.length)];
 selected.forEach((p,i)=>{
  const [dx,dz]=offsets(p,lights,p.actor);
  // Anchor the enlarged footprint to the original base. The small biased
  // extension follows an actual ceiling light, while ambient remains soft.
  out.set([p.x+dx*.5,p.z+dz*.5,p.halfW+Math.abs(dx)*.5,(p.halfD+Math.abs(dz)*.5)*(p.actor?-1:1)],i*4);
 });
 return out;
}
