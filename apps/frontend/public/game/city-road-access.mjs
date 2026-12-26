// Display exactly the existing car-protected roadway intervals, without
// moving colliders, weakening door protection, or pretending a painted lane
// overrides the physical map. Each authored centreline section is classified.
const STEP=.25,R=.65,CAR=2.2;
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
export function classifyRoadAccess(roads,pedBlocked,carBlocked){
 if(!Array.isArray(roads)||typeof pedBlocked!=='function'||typeof carBlocked!=='function')return [];
 const spans=[];
 for(const road of roads){
  if(!Array.isArray(road.path)||!(road.width>0))continue;
  for(let i=1;i<road.path.length;i++){
   const a=road.path[i-1],b=road.path[i];if(!finite(a)||!finite(b))continue;
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!length)continue;
   const count=Math.ceil(length/STEP);
   let active=null;
   for(let j=0;j<count;j++){
    const A=point(a,b,j/count),B=point(a,b,(j+1)/count),mid=point(A,B,.5);
    const samples=[A,mid,B],kind=samples.some(p=>pedBlocked(...p,R))?'blocked':samples.some(p=>carBlocked(...p,CAR))?'pedestrian-protected':'vehicle-clear';
    if(active?.kind===kind){active.b=B;active.length+=length/count;}
    else{if(active)spans.push(Object.freeze(active));active={id:road.id,kind,a:A,b:B,width:road.width,length:length/count};}
   }
   if(active)spans.push(Object.freeze(active));
  }
 }
 return Object.freeze(spans);
}
// Same static plan drives street graphics and atlas. Cache only the exact
// authored road array and collision callbacks (never arbitrary remembered
// player state). No vehicle route is claimed across protected centre samples.
let cached=null;
export function roadAccessPlan(roads,pedBlocked,carBlocked){
 if(cached?.roads===roads&&cached.pedBlocked===pedBlocked&&cached.carBlocked===carBlocked)return cached.plan;
 const plan=classifyRoadAccess(roads,pedBlocked,carBlocked);cached={roads,pedBlocked,carBlocked,plan};return plan;
}
export function protectedRoadPaths(roads,pedBlocked,carBlocked){
 return roadAccessPlan(roads,pedBlocked,carBlocked).filter(s=>s.kind==='pedestrian-protected').map(s=>({points:[s.a,s.b],color:'#e4b575'}));
}
