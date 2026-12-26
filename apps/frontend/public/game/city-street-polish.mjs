// Local cosmetic weather and route guidance. Deterministic, no live-weather claim,
// no changes to the navigation graph, physics, or existing scenery footprints.
const TAU=2*Math.PI;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const smooth=t=>t*t*(3-2*t);
function noise(n){ // seeded integer hash, stable even when a session crosses a gust boundary
 let i=n|0;i=Math.imul(i^(i>>>16),0x45d9f3b);i=Math.imul(i^(i>>>16),0x45d9f3b);return ((i^(i>>>16))>>>0)/4294967295;
}
function stream(t,period,salt){const a=Math.floor(t/period),f=smooth(t/period-a);return noise(a+salt)*(1-f)+noise(a+1+salt)*f;}
/** Packed uniforms: metres of horizontal tip displacement, flutter phase, enable.
 * Gust speed and direction are independently seeded and smoothly interpolated.
 * No discontinuity at interval edges, no allocations of new world geometry. */
export function streetWind(seconds,reduced=false,out=new Float32Array(4)){
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0;
 if(reduced){out.fill(0);return out;}
 const g=.043+.267*stream(t,10.5,179)**2;
 const heading=.7+(stream(t,17.7,421)-.5)*2.65;
 const pulse=.89+.11*Math.sin(t*1.73+.8*Math.sin(t*.43));
 out[0]=Math.cos(heading)*g*pulse;out[1]=Math.sin(heading)*g*pulse;
 out[2]=(t%24)/24*TAU;out[3]=1;
 return out;
}
/** Mirrors the shader's smooth vertical bend for tree shadow centres and tests. */
export function foliageOffset(x,y,z,anchor,weight,wind){
 if(!wind||wind[3]===0)return [0,0];
 const h=clamp((y-anchor)/2.4,0,1),b=smooth(h)*weight;
 const flutter=.82+.18*Math.sin(wind[2]+x*.31+z*.24);
 return [wind[0]*b*flutter,wind[1]*b*flutter];
}
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
/** Short forward-only ground chevrons, derived solely from the current route.
 * Stop at turns; the next route segment supplies its own direction. Invalid route
 * or off-path position -> no arrows. Bounded to six markers and 24m of path. */
export function streetRouteMarkers(route,player,{driving=false,solid=()=>false}={}){
 if(!Array.isArray(route)||route.length<2||!point(player)||!route.every(point))return [];
 const segments=[];let total=0,best=Infinity,along=0;
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);if(l<1e-6)continue;
  const ux=dx/l,uz=dz/l,proj=clamp((player.x-a.x)*ux+(player.z-a.z)*uz,0,l),d=Math.hypot(player.x-a.x-proj*ux,player.z-a.z-proj*uz);
  if(d<best){best=d;along=total+proj;}
  segments.push({a,ux,uz,start:total,l});total+=l;
 }
 if(best>(driving?4:3.5))return [];
 const markers=[],limit=Math.min(total-.7,along+24),spacing=driving?5:3.8;
 for(let t=Math.ceil((along+2.6)/spacing)*spacing;t<=limit&&markers.length<6;t+=spacing){
  const s=segments.find(s=>t>=s.start&&t<=s.start+s.l);if(!s)continue;
  // Avoid arrows straddling a turn, which could visually cut through a corner.
  const d=t-s.start;if(d<.6||d>s.l-.6)continue;
  const x=s.a.x+s.ux*d,z=s.a.z+s.uz*d,w=driving?.43:.29;
  const at=(f,side)=>({x:x+s.ux*f-s.uz*side,z:z+s.uz*f+s.ux*side});
  const vertices=[at(.49,0),at(-.32,w),at(-.15,w),at(.16,0),at(-.15,-w),at(-.32,-w)];
  if(vertices.some(p=>solid(p.x,p.z,.06)))continue;
  markers.push({x,z,vertices});
 }
 return markers;
}
export function addStreetRouteMarkers(m,route,player,{driving=false,solid,ground=()=>0,color=[.71,.91,.38]}={}){
 return appendRoutePlan(m,streetRouteMarkers(route,player,{driving,solid}),{ground,color});
}
function appendRoutePlan(m,markers,{ground=()=>0,color=[.71,.91,.38]}={}){
 for(const a of markers){
  const vertices=a.vertices.map(p=>[p.x,.171+ground(p),p.z]);
  if(!vertices.flat().every(Number.isFinite))continue;
  // Two solid arrow wings; zero collision, no large pulsing glow or screen clutter.
  m.quad(vertices[0],vertices[1],vertices[2],vertices[3],color);
  m.quad(vertices[3],vertices[4],vertices[5],vertices[0],color);
 }
 return markers.length;
}

// One collision-checked plan per refreshed route, rather than recasting every frame.
// Route arrays are replaced by the game's navigation service on each recomputation.
export function createStreetRouteGuide(){
 let oldRoute,oldDriving,oldPlayer,plan=[];
 return (mesh,route,player,options={})=>{
  if(route!==oldRoute||options.driving!==oldDriving||!oldPlayer||Math.hypot(player.x-oldPlayer.x,player.z-oldPlayer.z)>1.8){
   plan=streetRouteMarkers(route,player,options);oldRoute=route;oldDriving=options.driving;oldPlayer={...player};
  }
  return appendRoutePlan(mesh,plan,options);
 };
}
