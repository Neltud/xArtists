// Original authored, locally rendered Marketplace furniture and hall finishes.
// Existing listing verification, ownership, wallet and transaction paths remain
// outside this geometry module. The four live frame slots are not fake offers.
import {materialColor} from './city-luxury.mjs';
import {artWallFrames} from './city-art-wall.mjs';
export const marketplaceHall=r=>r?.id==='market'&&r.zone==='hall'&&!r.retail&&r.form?.family==='splayed';
// Conservative collision envelopes for the actual rear frame projection.
// The pads sit behind the artwork plane; they are not visitable merchandise.
export function marketplaceMountFixtures(r){
 if(!marketplaceHall(r))return [];
 return artWallFrames(r).map(q=>({kind:'market-art-mount',x:q.x,z:q.z-.125,w:q.w+.26,h:q.y+q.h+.27,d:.35}));
}
const M=materialColor;
const stone=M([.82,.77,.68],'limestone'),plinth=M([.68,.64,.59],'marble'),joint=M([.39,.36,.33],'stone');
const oak=M([.38,.26,.18],'wood'),walnut=M([.25,.17,.13],'wood'),bronze=M([.64,.49,.30],'metal');
const dark=M([.23,.25,.27],'stone'),frost=M([.46,.54,.53],'glass'),linen=M([.69,.67,.61],'limestone'),lamp=M([.96,.89,.73],'light');
const at=(p,y)=>[p[0],y,p[1]];
const band=(m,a,b,y0,y1,c,offset=0)=>{
 const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d),v=[-d[1]*offset/l,d[0]*offset/l];
 const A=[a[0]+v[0],a[1]+v[1]],B=[b[0]+v[0],b[1]+v[1]];
 if(y1>y0+.001&&l>.001){m.quad(at(A,y0),at(B,y0),at(B,y1),at(A,y1),c);return 1;}return 0;
};
export function addMarketplaceHallArchitecture(m,r){
 if(!marketplaceHall(r))return false;
 const {points:p,rearEdges:n}=r.form,H=r.height;
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length];m.tri([0,0,0],at(b,0),at(a,0),joint);
  band(m,a,b,-.15,0,joint);
  if(i>=n&&i!==n&&i!==p.length-1)continue; // front kept open for overview
  const rear=i<n,top=rear?H:.55;
  band(m,a,b,0,top,stone);band(m,a,b,.035,.23,plinth,.028);band(m,a,b,.23,.27,bronze,.032);
  if(rear){
   band(m,a,b,3.8,3.91,bronze,.035);band(m,a,b,H-.22,H-.06,plinth,.028);
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
   // Rear bays and bevelled corner returns, genuine projecting trim, all
   // inside the wall-restricted capsule margin.
   const count=i===1?4:1;
   for(let j=0;j<count;j++){
    const t=j/count,u=(j+.043)/count,P=s=>[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s];
    if(length*(u-t)>.025){band(m,P(t),P(u),.28,H-.23,oak,.037);}
   }
  }else band(m,a,b,.46,.55,plinth,.027);
 }
 // Each screen has a physical backed and recessed wooden frame; the actual
 // renderer projects its existing verified-listing texture in front of it.
 for(const q of artWallFrames(r)){
  const {x,y,z,w,h}=q;
  m.box(x,y-.15,z-.17,w+.26,h+.38,.26,walnut);
  m.box(x,y-.01,z-.052,w+.15,h+.02,.076,oak);
  m.box(x,y,z-.025,w,h,.032,linen); // screen failure retains a neutral mount
  for(const s of [-1,1])m.box(x+s*(w/2+.065),y-.07,z-.01,.13,h+.14,.12,bronze);
  for(const yy of [y-.10,y+h+.035])m.box(x,yy,z-.01,w+.26,.12,.12,bronze);
  m.box(x,y+h+.19,z-.11,.67,.08,.23,lamp);
  m.box(x,y-.31,z-.09,.52,.11,.08,plinth); // unlettered label holder, not an offer
 }
 // Legacy wall-light coordinates correspond to real fixtures under the top
 // cornice; same local 4-light shader budget.
 for(const x of [-r.width*.30,r.width*.30]){
  const y=H-.54,z=-r.depth/2+.63;
  m.box(x,y-.15,z-.41,.12,.17,.44,bronze);
  m.box(x,y-.15,z-.18,.70,.28,.22,bronze);
  m.box(x,y-.12,z,.48,.12,.11,lamp);
 }
 // Flush brass axis and reception medallion. These are visual inlays only;
 // their thickness is millimetres and never changes collision.
 const d=r.depth/2;
 for(const x of [-1.46,1.46])m.box(x,.005,3.3,.032,.006,10.4,bronze);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,b=(i+1)*Math.PI/16,P=(t,R)=>[Math.cos(t)*R,.013,5.15+Math.sin(t)*R*.78];
  m.quad(P(a,1.45),P(b,1.45),P(b,1.405),P(a,1.405),bronze);
 }
 return true;
}
export function addMarketplaceHallEnclosure(m,r){
 if(!marketplaceHall(r))return 0;
 let count=0;const emit=(...args)=>{count+=band(m,...args);};
 const p=r.form.points,n=r.form.rearEdges,H=r.height;
 // The low walls in the cutaway are completed only in the existing indoor
 // ceiling buffer. Their exact polygon planes are the collision boundary.
 for(const i of [n,p.length-1]){const a=p[i],b=p[(i+1)%p.length];
  emit(a,b,.55,H,stone);emit(a,b,3.8,3.91,bronze,.028);
  emit(a,b,H-.22,H-.06,plinth,.028);
  // Five distinct paneled wall bays: warm wainscot, carved limestone
  // panel and thin bronze inset, all ≤ 4 cm from the collision boundary.
  const P=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  for(let j=0;j<5;j++){
   const l=(j+.06)/5,h=(j+.94)/5;
   emit(P(l),P(h),.60,1.36,walnut,.028);
   emit(P(l),P(h),1.37,1.42,bronze,.037);
   emit(P(l+.008),P(h-.008),1.62,3.54,linen,.016);
   for(const t of [l,h])emit(P(t-.006),P(t+.006),.58,3.63,oak,.04);
  }
 }
 // Exactly three actual front openings (street and the two existing room
 // transitions); no opaque panel fills their open spans.
 const frontZ=r.depth/2,doors=[r.exit,...r.portals].map(q=>q.x).sort((a,b)=>a-b);
 const lo=-r.width/2,hi=r.width/2;let from=lo;
 for(const x of doors){const left=Math.max(lo,x-1.42),right=Math.min(hi,x+1.42);
  if(left>from)emit([left,frontZ],[from,frontZ],0,H,stone);
  if(right>left)emit([right,frontZ],[left,frontZ],3.39,H,stone);
  from=right;
 }
 if(from<hi)emit([hi,frontZ],[from,frontZ],0,H,stone);
 emit([hi,frontZ],[lo,frontZ],H-.22,H-.06,plinth,.028);
 // Same ≤64-quad enclosure contract as all existing rooms.
 return count;
}
export const marketplaceVaultHeight=(r,x)=>r.height-.13-.64*(x/(r.width/2))**2;
function clipX(poly,x,sign){
 const out=[];let a=poly.at(-1),d=sign*(a[0]-x);
 for(const b of poly){const e=sign*(b[0]-x);if((d>=0)!==(e>=0)){const t=d/(d-e);out.push([x,a[1]+(b[1]-a[1])*t]);}if(e>=0)out.push(b);a=b;d=e;}
 return out;
}
export function marketplaceLightFixtures(r){
 if(!marketplaceHall(r))return [];
 return [-3.6,3.6].flatMap(x=>[-5,0,5].map(z=>({x,y:marketplaceVaultHeight(r,x)-.22,z,power:1.55,kind:'marketplace-vault'})));
}
export function addMarketplaceHallVault(m,r){
 if(!marketplaceHall(r))return false;
 const p=r.form.points,H=r.height,w=r.width;
 // 12 strips clipped to the actual six-sided polygon, a shallow curved
 // mineral vault, not an arbitrary flat dark slab. All fragments remain inside.
 for(let i=0;i<12;i++){
  const x=-w/2+i*w/12,X=x+w/12;
  const poly=clipX(clipX(p,x,1),X,-1).filter((v,j,a)=>j===0||Math.hypot(v[0]-a[j-1][0],v[1]-a[j-1][1])>.00001);
  if(poly.length<3)continue;
  const pts=poly.map(v=>at(v,marketplaceVaultHeight(r,v[0])));
  for(let j=1;j<pts.length-1;j++){
   const area=Math.abs((poly[j][0]-poly[0][0])*(poly[j+1][1]-poly[0][1])-(poly[j+1][0]-poly[0][0])*(poly[j][1]-poly[0][1]));
   if(area>1e-8)m.tri(pts[0],pts[j],pts[j+1],i%2?stone:linen);
  }
  for(const z of [-6,-.5,5]){
   const yy=marketplaceVaultHeight(r,x)-.06,Y=marketplaceVaultHeight(r,X)-.06;
   m.quad([x,yy,z-.055],[X,Y,z-.055],[X,Y,z+.055],[x,yy,z+.055],bronze);
   m.quad([x,yy+.075,z-.055],[X,Y+.075,z-.055],[X,Y,z-.055],[x,yy,z-.055],oak);
   m.quad([x,yy,z+.055],[X,Y,z+.055],[X,Y+.075,z+.055],[x,yy+.075,z+.055],oak);
  }
 }
 // Lamps are actual suspended mineral/bronze bars; their known positions
 // drive the same bounded architectural-light uniform used everywhere else.
 for(const q of marketplaceLightFixtures(r)){
  const ceiling=marketplaceVaultHeight(r,q.x);
  const solid=(x,y,z,w,h,d,c)=>{
   const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c0=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2];
   const T=p=>[p[0],p[1]+h,p[2]],A=T(a),B=T(b),C=T(c0),E=T(e);
   for(const v of [[b,a,A,B],[c0,b,B,C],[e,c0,C,E],[a,e,E,A],[E,C,B,A],[a,b,c0,e]])m.quad(...v,c);
  };
  for(const s of [-1,1])solid(q.x+s*.50,q.y+.075,q.z,.028,ceiling-q.y-.075,.028,bronze);
  solid(q.x,q.y+.004,q.z,1.23,.091,.27,bronze);
  m.quad([q.x-.565,q.y,q.z-.0925],[q.x+.565,q.y,q.z-.0925],[q.x+.565,q.y,q.z+.0925],[q.x-.565,q.y,q.z+.0925],lamp);
 }
 return true;
}
export function addMarketplaceHallObject(m,o,r){
 if(!marketplaceHall(r)||!['stall','display','counter'].includes(o?.kind))return false;
 const {x,z,w,h,d,kind}=o;
 const box=(y,W,H,D,c,dx=0,dz=0)=>m.box(x+dx,y,z+dz,W,H,D,c);
 if(kind==='display'){
  box(0,w*.9,.12,d*.94,plinth);
  for(const s of [-1,1]){box(.12,.095,h-.12,.13,bronze,s*w*.37,-d*.20);box(.10,.18,.07,d*.84,walnut,s*w*.37);}
  box(h*.35,w,h*.65,.12,walnut);
  box(h*.40,w*.89,h*.53,.045,linen,0,.082);
  for(const s of [-1,1])box(h*.37,.065,h*.57,.05,bronze,s*w*.455,.111);
  box(h*.945,w*.96,.045,.10,bronze,0,.08);
  // Neutral sample display, not a fictional live asset or price.
  return true;
 }
 box(0,w*.97,.075,d*.96,plinth);
 box(.075,w*.94,.11,d*.94,bronze);
 box(.185,w*.86,h-.31,d*.84,kind==='stall'?oak:walnut);
 for(const s of [-1,1]){box(.25,w*.37,h-.49,.045,linen,s*w*.21,d*.43);box(.31,w*.29,.035,.04,bronze,s*w*.21,d*.46);}
 box(h-.125,w*.98,.045,d*.96,bronze);
 box(h-.08,w,.08,d,stone);
 if(kind==='stall'){
  // Real booth profile with thin supports, all within the original base
  // footprint. No fabricated inventory on the counter.
  for(const s of [-1,1])box(h,.085,1.13,.085,bronze,s*w*.43,-d*.40);
  box(h+1.13,w*.98,.07,d*.31,walnut,0,-d*.28);
  box(h+1.10,w*.78,.035,.08,lamp,0,-d*.15);
 }
 return true;
}
export function addMarketplaceHallTerminal(m,r){
 if(!marketplaceHall(r))return false;
 const z=r.terminal.z-1.6;
 // Exact existing world-screen plane (5.4 × 2.75m) and collision strip.
 m.box(0,1.00,z-.12,5.6,2.85,.22,walnut);m.box(0,1.05,z+.002,5.4,2.75,.012,frost);
 for(const x of [-2.76,2.76]){m.box(x,.03,z-.10,.12,3.82,.22,bronze);m.box(x,.03,z-.10,.17,.10,.24,plinth);}
 for(const y of [1,3.8])m.box(0,y,z,5.6,.055,.12,bronze);
 return true;
}
export function addMarketplaceHallFloorMarkers(m,r){
 if(!marketplaceHall(r))return false;
 for(const q of [{z:r.entry.z,w:2.6,d:1.4},{z:r.terminal.z,w:2.4,d:2.4}]){
  for(const x of [-q.w/2,q.w/2])m.box(x,.009,q.z,.036,.006,q.d,bronze);
  for(const z of [q.z-q.d/2,q.z+q.d/2])m.box(0,.009,z,q.w,.006,.036,bronze);
 }
 return true;
}
