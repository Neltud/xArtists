import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canalStops,canalRouteTarget,createCanalNavigator,isCanalNavigationPoint,CANAL_RADIUS} from '../public/game/city-canal-navigation.mjs';
import {waterMemoryPoint,waterMemorySite,waterMemoryLocal,waterMemoryBookNear,waterMemoryGround} from '../public/game/city-water-memory.mjs';
import {blocked,blockedVehicle,move,cityEntrances,buildings,roads} from '../public/game/city-map.mjs';
import {findRoute,navigationCue,routeLength} from '../public/game/city-motion.mjs';
const p2=p=>({x:p.x,z:p.z}),same=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-6;
const anchor=p2(waterMemorySite.door),city={x:0,z:0};
const points=[];for(const sign of [-1,1])for(const v of [-29,0,9.43,45,49])points.push(p2(waterMemoryPoint(sign*4.75,v)));
points.push(p2(waterMemoryPoint(0,9.43)),canalRouteTarget('canal-book').door);
function replay(path){
 let p=p2(path[0]);
 for(let i=1;i<path.length;i++){
  const q=path[i],n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.06));
  for(let j=0;j<n;j++){const remain=n-j;p=move(p,(q.x-p.x)/remain,(q.z-p.z)/remain,CANAL_RADIUS);}
  assert(same(p,q),JSON.stringify({leg:i,p,q}));
 }
 return p;
}
test('12 canal stops: actual player-radius routes and exact accepted move replay both directions',()=>{
 for(const stop of points){
  assert(isCanalNavigationPoint(stop));assert(!blocked(stop.x,stop.z,CANAL_RADIUS));
  const path=findRoute(anchor,stop),reverse=findRoute(stop,anchor);
  assert(path.length>1&&reverse.length>1,JSON.stringify(stop));
  assert(same(path[0],anchor)&&same(path.at(-1),stop));
  assert(same(reverse[0],stop)&&same(reverse.at(-1),anchor));
  assert(same(replay(path),stop));assert(same(replay(reverse),anchor));
 }
});
test('all five selectable canal routes have a real city connection and return through the original entrance',()=>{
 for(const s of canalStops){
  const there=findRoute(city,s.door),back=findRoute(s.door,city);
  assert(there.length>1&&back.length>1,s.id);
  assert(same(there.at(-1),s.door)&&same(back.at(-1),city));
  assert(same(replay(there),s.door));assert(same(replay(back),city));
  assert(routeLength(there)>0);
 }
 assert.equal(canalRouteTarget('not-a-canal-stop'),null);
 assert(waterMemoryBookNear(canalRouteTarget('canal-book').door));
 assert(waterMemoryGround(canalRouteTarget('canal-bridge').door)>2);
});
test('cross-river navigation stays on the real bridge, no access through water/houses/vehicle',()=>{
 const a=p2(waterMemoryPoint(4.75,45)),b=p2(waterMemoryPoint(-4.75,45));
 const path=findRoute(a,b);assert(path.length>1);assert(same(replay(path),b));assert(same(replay(findRoute(b,a)),a));
 const direct=findRoute(p2(waterMemoryPoint(4.65,9.43)),p2(waterMemoryPoint(-4.65,9.43)));
 assert.equal(direct.length,2);
 for(const p of [waterMemoryPoint(0,20),waterMemoryPoint(8.6,0),waterMemoryPoint(-8.6,0)])assert.equal(findRoute(anchor,p).length,0);
 // The separately designed forecourt v=-29 is accessible to cars, while
 // the actual quay from v=-24 to 55 remains pedestrian-only.
 for(const p of points.filter(q=>waterMemoryLocal(q).y>=-24))assert(blockedVehicle(p.x,p.z,2.2));
 const forecourt=waterMemoryPoint(4.75,-29);assert(!blockedVehicle(forecourt.x,forecourt.z,2.2));
 assert.equal(findRoute({x:5,z:0},canalRouteTarget('canal-bridge').door,true).length,0);
});
test('local arrow follows actual short waypoints without skipping the lamp and rail pinch points',()=>{
 const navigator=createCanalNavigator(blocked),p=canalRouteTarget('canal-south').door,path=findRoute(anchor,p);
 assert(path.length>10);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.3));
  for(let j=0;j<n;j++){
   const t=j/n,q={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
   if(!isCanalNavigationPoint(q)||Math.hypot(q.x-p.x,q.z-p.z)<.15)continue;
   const next=navigator.cueTarget(q,path);assert(next,JSON.stringify({i,j,q}));assert(navigator.clear(q,next));
   const arrow=navigationCue(q,path,0);assert(arrow&&arrow.distance>=1);
  }
 }
});
test('source UI real local routes, no financial action or hidden date gate change',()=>{
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 for(const s of canalStops)assert(html.includes('value="'+s.id+'"'));
 const guide=js.slice(js.indexOf('function guideCanal('),js.indexOf("$('waterMemoryClose').onclick"));
 assert.match(guide,/canalRouteTarget\(id\)/);assert.match(guide,/if\(driving\)/);assert.match(guide,/refreshRoute\(true\)/);assert(!/enterInterior|visit\(|fetch\(|wallet|paybox/i.test(guide));
 assert.match(js,/onRoute:b=>\{const canal=canalRouteTarget/);
 assert.equal(buildings.length,48);assert.equal(cityEntrances.length,51);assert.equal(roads.length,12);
});
