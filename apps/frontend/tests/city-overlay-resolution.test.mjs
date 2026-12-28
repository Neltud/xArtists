import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {HD_RASTER,hdRenderSize,sceneLayerSizes,resizeSceneLayers,resolutionStatus} from '../public/game/city-overlay-resolution.mjs';
import {renderSize,nextScale,emergencyAutoScale} from '../public/game/city-performance.mjs';
import {isolatedInspectionPose,projectMarker} from '../public/game/city-inspection.mjs';
test('explicit HD really increases desktop raster and respects native portrait DPR',()=>{
 assert.deepEqual(hdRenderSize(960,540,1),{width:1440,height:810});assert.deepEqual(hdRenderSize(960,540,2),{width:1920,height:1080});assert.deepEqual(hdRenderSize(390,844,3),{width:780,height:1688});
 const auto=sceneLayerSizes(960,540,1,.55,'auto'),hd=sceneLayerSizes(960,540,1,.55,'quality');assert.deepEqual(auto.world,{width:528,height:297});assert.deepEqual(auto.overlay,{width:960,height:540});assert.deepEqual(hd.world,{width:1440,height:810});assert.deepEqual(hd.overlay,hd.world);assert.equal(hd.worldRatio,1.5);assert(!hd.hdLimited);
});
test('HD and labels preserve aspect and orientation-aware hard axis, DPR and area budget across displays',()=>{
 for(const [w,h] of [[390,844],[390,292],[480,800],[960,540],[1440,900],[1920,1080],[3840,2160],[2160,3840],[9000,9000],[1,1]])for(const dpr of [1,1.25,2,3,6]){
  const s=sceneLayerSizes(w,h,dpr,1,'quality');for(const r of [s.world,s.overlay]){assert(r.width>0&&r.height>0);assert(r.width<=(w>=h?1920:1200)&&r.height<=(w>=h?1200:1920));assert(r.width*r.height<=HD_RASTER.pixels);assert(r.width<=2*w+1&&r.height<=2*h+1);if(w>1&&h>1)assert(Math.abs(r.width/r.height-w/h)<.015);}
  assert.deepEqual(s.world,s.overlay);assert(s.world.width>=renderSize(w,h,dpr,1).width-1&&s.world.height>=renderSize(w,h,dpr,1).height-1);
 }
 assert(sceneLayerSizes(3840,2160,2,1,'quality').hdLimited);assert(sceneLayerSizes(2160,3840,3,1,'quality').hdLimited);
});
test('Auto and Fluide world raster/governors remain unchanged, labels no longer follow frame scale',()=>{
 for(const [w,h,dpr] of [[390,516,3],[960,530,1],[3840,2160,2],[2160,3840,3]])for(const mode of ['auto','performance']){const low=sceneLayerSizes(w,h,dpr,.55,mode),high=sceneLayerSizes(w,h,dpr,1,mode);assert.deepEqual(low.world,renderSize(w,h,dpr,.55));assert.deepEqual(high.world,renderSize(w,h,dpr,1));assert.deepEqual(low.overlay,high.overlay);assert(low.overlay.width>=low.world.width&&low.overlay.height>=low.world.height);}
 assert.equal(nextScale(1,30,'auto'),.9);assert.equal(nextScale(.6,10,'quality'),1);assert.equal(nextScale(1,10,'performance'),.65);assert.equal(emergencyAutoScale(1,250,'auto'),.55);assert.equal(emergencyAutoScale(1,250,'quality'),1);
});
test('resize updates only the affected backing, exports true resolutions/DPR, native label transform identity',()=>{
 const writes=[],mock=(w,h)=>({clientWidth:960,clientHeight:540,dataset:{},get width(){return w},set width(n){writes.push(['w',n]);w=n},get height(){return h},set height(n){writes.push(['h',n]);h=n}});
 const world=mock(960,540),overlay=mock(960,540),calls=[],ctx={setTransform(...a){calls.push(a)}};
 const low=resizeSceneLayers(world,overlay,ctx,1,.55,'auto');assert.deepEqual(writes,[['w',528],['h',297]]);assert.deepEqual(calls.at(-1),[1,0,0,1,0,0]);assert.deepEqual(world.dataset,{renderMode:'auto',renderPixels:'528x297',labelPixels:'960x540',renderDpr:'0.550',labelDpr:'1.000',hdLimited:'false'});writes.length=0;resizeSceneLayers(world,overlay,ctx,1,.55,'auto');assert.equal(writes.length,0);
 const quality=resizeSceneLayers(world,overlay,ctx,1,1,'quality');assert.equal(world.width,1440);assert.equal(overlay.height,810);assert.equal(world.dataset.renderPixels,'1440x810');assert.equal(world.dataset.labelPixels,'1440x810');assert.equal(world.dataset.renderMode,'quality');assert.match(resolutionStatus(quality),/HD · 1440 × 810 px · libellés 1440 × 810 px · échelle 100 %/);assert.match(resolutionStatus(sceneLayerSizes(960,540,1,.65,'performance')),/échelle 65 %/);assert.doesNotMatch(resolutionStatus(low),/i\/s/);assert.match(resolutionStatus(low,23.5),/24 i\/s mesurées/);
});
test('native label projection preserves normalized screen placement at adaptive world size',()=>{
 const s=sceneLayerSizes(960,540,1,.55,'auto'),id=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(const point of [[0,0,0],[.5,-.4,0],[-.8,.7,0]]){const world=projectMarker(point,id,id,s.world.width,s.world.height),label=projectMarker(point,id,id,s.overlay.width,s.overlay.height);assert(Math.abs(world.x/s.world.width-label.x/s.overlay.width)<1e-10);assert(Math.abs(world.y/s.world.height-label.y/s.overlay.height)<1e-10)}
});
test('isolated tools and large objects fit the lens with near-plane clearance across zoom and aspect',()=>{
 for(const bounds of [{lo:[-.006,0,-.10],hi:[.006,.012,.096]},{lo:[-.016,0,-.124],hi:[.016,.03,.121]},{lo:[-2,0,-1],hi:[2,3,1]},{lo:[-.003,0,-.003],hi:[.003,.001,.003]}])for(const aspect of [.4,.6,1,1.6,2.4]){
  const radius=Math.max(.005,Math.hypot(...bounds.hi.map((v,i)=>(v-bounds.lo[i])/2)));let previous=0;
  for(const zoom of [.7,1,1.15,1.6]){const p=isolatedInspectionPose(bounds,zoom,aspect),d=Math.hypot(...p.eye.map((v,i)=>v-p.center[i]));assert(d-radius>=.12-1e-9);const half=Math.atan(Math.tan(p.fov/2)*Math.min(1,aspect)),fill=Math.tan(Math.asin(radius/d))/Math.tan(half);assert(fill<=.931,'clipped object '+fill);assert(fill+1e-9>=previous,'zoom shrank object');previous=fill;}
 }
 const tool=isolatedInspectionPose({lo:[-.016,0,-.124],hi:[.016,.03,.121]},1,1.6);assert(Math.hypot(...tool.eye.map((v,i)=>v-tool.center[i]))<.40,'small brush inherited legacy oversized near gap');
});
test('actual city scene, film and labels wire independent native dimensions in all camera modes',()=>{
 const city=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');assert.match(city,/resizeSceneLayers\(canvas,overlay,lc,window.devicePixelRatio,renderScale,qualityMode\)/);assert.match(city,/function render\(\).*resizeScene\(\);const w=canvas.width,h=canvas.height/);assert.match(city,/drawRoomMarkers\(v,p,overlay.width,overlay.height\)/);assert.match(city,/drawStreetEntrance\(v,p,overlay.width,overlay.height,eye\)/);assert.equal((city.match(/lc\.clearRect\(0,0,overlay.width,overlay.height\)/g)||[]).length,2);assert.match(city,/resizeScene\(\);gl.viewport\(0,0,canvas.width,canvas.height\)/);assert.match(html,/<option value="quality">HD · haute définition<\/option>/);assert.match(html,/<option value="performance">Fluidité · économique<\/option>/);
});
