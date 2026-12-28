import test from 'node:test';
import {gardenTreeProfile,gardenTreeShadow} from '../public/game/city-garden-botany.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {streetWind,foliageOffset,streetRouteMarkers,addStreetRouteMarkers} from '../public/game/city-street-polish.mjs';
import {addBotanicalCanopies} from '../public/game/city-biosphere.mjs';
import {MATERIAL,foliageColor,scaleMaterial,shadowCasters} from '../public/game/city-luxury.mjs';
import {buildings,gardenSites} from '../public/game/city-map.mjs';
import {vertexSource,fragmentSource} from '../public/game/city-visuals.mjs';

test('seeded wind has real changing gusts, is bounded and continuous at interval seams',()=>{
 let max=0,min=1;const headings=new Set;
 for(let t=0;t<400;t+=.25){const w=streetWind(t),v=Math.hypot(w[0],w[1]);assert(w.every(Number.isFinite));assert(v>=.033&&v<=.311);max=Math.max(max,v);min=Math.min(min,v);headings.add(Math.round(Math.atan2(w[1],w[0])*10));assert.deepEqual(w,streetWind(t));}
 assert(max-min>.17&&headings.size>8);
 for(const boundary of [10.5,17.7,21,35.4,42,96]){const a=streetWind(boundary-.001),b=streetWind(boundary+.001);assert(Math.hypot(a[0]-b[0],a[1]-b[1])<.001);}
 assert.deepEqual([...streetWind(200,true)],[0,0,0,0]);
 const out=new Float32Array(4);assert.equal(streetWind(2,false,out),out);
});
test('material-tagged animated crown and leaf geometry bends coherently and keeps root stationary',()=>{
 const green=foliageColor([.2,.4,.3],1.8,.85);assert.equal(green.material[0],MATERIAL.foliage);assert.deepEqual(scaleMaterial(green,.81).material,green.material);
 let foliage=0,all=0,rootVertices=0,movingVertices=0;
 const wind=streetWind(3);
 addBotanicalCanopies({tri(a,b,c,material){
  all++;
  if(material.material?.[0]!==MATERIAL.foliage)return;
  foliage++;
  assert.deepEqual(material.material,[MATERIAL.foliage,1.8,.85]);
  for(const [x,y,z] of [a,b,c]){
   assert([x,y,z].every(Number.isFinite));
   assert(y>1.4&&y<4.1);
   const shift=foliageOffset(x,y,z,1.8,.85,wind);
   if(y<=1.8){rootVertices++;assert.deepEqual(shift,[0,0]);}
   else if(y>=2.5){movingVertices++;assert(Math.hypot(...shift)>0&&Math.hypot(...shift)<.3);}
  }
 }});
 assert.equal(foliage,gardenSites.length*4*136);
 assert(rootVertices>0&&movingVertices>0&&all>foliage&&all<10000);
 const a=streetWind(3),b=streetWind(19),x=11,z=-20;
 assert.deepEqual(foliageOffset(x,1.8,z,1.8,.85,a),[0,0]);
 const d=foliageOffset(x,4,z,1.8,.85,a),d2=foliageOffset(x,4,z,1.8,.85,b);
 assert(Math.hypot(...d)>0.01&&Math.hypot(...d)<.3);assert.notDeepEqual(d,d2);
 assert.deepEqual(foliageOffset(x,4,z,1.8,.85,streetWind(3,true)),[0,0]);
 assert.match(vertexSource,/position\.xz\+=vegetationWind\.xy\*bend/);
 assert.match(vertexSource,/normal=bentNormal/);
 assert.match(fragmentSource,/if\(foliage>\.5\)\{roughness=\.87;metallic=0\.;\}/);
 const engine=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert.match(engine,/streetWind\(elapsed,!!inside\|\|reducedFX,streetWindUniform\)/);
 assert.match(engine,/gl\.uniform4fv\(locations\.uniforms\.vegetationWind,streetWindUniform\)/);
});
test('near tree shadows use fixed eight-caster budget and follow the gust subtly, interiors do not get outdoor trees',()=>{
 const g=gardenSites[0],player={x:g.x+6.9,z:g.z+3.6},first=streetWind(3),next=streetWind(19);
 const a=shadowCasters(buildings,null,player,first),b=shadowCasters(buildings,null,player,next);
 assert.equal(a.length,32);assert(a.every(Number.isFinite));assert.notDeepEqual(a,b);
 assert([...a].some((v,i)=>i%4===2&&Math.abs(v-gardenTreeShadow(gardenTreeProfile(g,1,3.6)).r)<1e-5));
 assert.deepEqual(shadowCasters(buildings,{objects:[]},player,first),shadowCasters(buildings,{objects:[]},player,next));
});
test('forward route chevrons are bounded, collision-checked, align with turns and never invent a route',()=>{
 const route=[{x:0,z:0},{x:0,z:12},{x:13,z:12},{x:100,z:12}],player={x:0,z:1};
 const markers=streetRouteMarkers(route,player);
 assert(markers.length>2&&markers.length<=6);
 assert(markers.every(m=>Math.hypot(m.x-player.x,m.z-player.z)<=24));
 assert(markers.some(m=>m.z===12&&m.x>0));assert(markers.every(m=>m.vertices.length===6));
 for(const m of markers)assert([m.x,m.z,...m.vertices.flatMap(p=>[p.x,p.z])].every(Number.isFinite));
 assert.deepEqual(streetRouteMarkers(route,{x:30,z:30}),[]);
 assert.deepEqual(streetRouteMarkers([],player),[]);
 assert.deepEqual(streetRouteMarkers(route,player,{solid:()=>true}),[]);
 assert(streetRouteMarkers(route,player,{driving:true}).length<=6);
 const quads=[];addStreetRouteMarkers({quad(...p){quads.push(p)}},route,player,{ground:()=>2.2});
 assert.equal(quads.length,markers.length*2);
 for(const q of quads)assert(q.slice(0,4).every(p=>Math.abs(p[1]-2.371)<1e-6));
});

test('all 24 garden trees have multi-lobed crowns with roots and bounded static foliage detail',async()=>{
 const {addLuxuryLandscape}=await import('../public/game/city-luxury.mjs');const {districts,bounds}=await import('../public/game/city-map.mjs');
 const trees=gardenSites.flatMap(g=>[-1,1].flatMap(s=>[-3.6,3.6].map(dz=>({x:g.x+s*5.8,z:g.z+dz,form:gardenTreeProfile(g,s,dz),faces:[],trunk:false}))));
 addLuxuryLandscape({box(){},quad(){},prism(x,y,z,r,h){
  const tree=trees.find(t=>t.x===x&&t.z===z);
  if(tree&&y===.42&&r===.15&&h>=2)tree.trunk=true;
 },tri(a,b,c,color){
  if(color.material?.[0]!==MATERIAL.foliage)return;
  assert.deepEqual(color.material,[MATERIAL.foliage,1.8,.85]);
  const tree=trees.find(t=>[a,b,c].every(v=>Math.hypot(v[0]-t.x,v[2]-t.z)<1.65));
  assert(tree,'every crown triangle belongs to its actual garden tree');
  for(const v of [a,b,c]){
   assert(v.every(Number.isFinite));
   assert(v[1]>=1.8&&v[1]<=4.06,'preserve crown height and pedestrian clearance');
  }
  tree.faces.push([a,b,c]);
 }},districts,bounds);
 assert.equal(trees.length,24);
 for(const tree of trees){
  assert(tree.trunk);
  assert.equal(tree.faces.length,7*24);
  // Seven closed, distinct tufts: each has its own pair of height extrema.
  const peaks=[];
  for(let i=0;i<7;i++){
   const vertices=tree.faces.slice(i*24,(i+1)*24).flat();
   const peak=vertices.reduce((a,b)=>a[1]>b[1]?a:b);
   peaks.push(peak.join(','));
   assert(Math.max(...vertices.map(v=>v[1]))-Math.min(...vertices.map(v=>v[1]))>.9*tree.form.sy);
  }
  assert.equal(new Set(peaks).size,7);
 }
 assert(trees.reduce((sum,t)=>sum+t.faces.length,0)<4600);
 const engine=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');assert.match(engine,/cht\*\.60,z,r\*\.92,cht\*\.40/);
});
test('route guide caches collision checks within one route and refreshes on displacement or rerouting',async()=>{
 const {createStreetRouteGuide}=await import('../public/game/city-street-polish.mjs');const guide=createStreetRouteGuide(),route=[{x:0,z:0},{x:0,z:30}],m={quad(){}};let queries=0;const options={solid:()=>{queries++;return false;}};
 guide(m,route,{x:0,z:0},options);const count=queries;assert(count>0);guide(m,route,{x:0,z:1},options);assert.equal(queries,count);guide(m,route,{x:0,z:3},options);assert(queries>count);
});
