import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildStaticCullRanges,staticCameraPlanes,staticVisibleRanges,STATIC_CULL_RANGE_TRIANGLES} from '../public/game/city-static-culling.mjs';
const I=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
const tri=(x,y,z)=>[x,y,z,x+.2,y,z,x,y+.2,z];
test('ranges preserve original triangle order, all data, merged runs, and conservative crossing',()=>{
 const p=new Float32Array([...tri(0,0,0),...tri(3,0,0),...tri(-.9,0,0),...tri(0,.3,0),...tri(-3,0,0)]);
 const material=new Float32Array(p.length),before=p.slice(),mBefore=material.slice(),plan=buildStaticCullRanges(p,material,1);
 assert.equal(STATIC_CULL_RANGE_TRIANGLES,4096);assert.equal(plan.count,15);assert.equal(plan.ranges.length,5);
 assert.deepEqual(staticVisibleRanges(plan,I,I,15),[{first:0,count:3},{first:6,count:6}]);assert.deepEqual(p,before);assert.deepEqual(material,mBefore);
 // Even if all original vertices are outside, a large triangle can span the view.
 const crossing=new Float32Array([-3,0,0,3,0,0,0,3,0]),crossPlan=buildStaticCullRanges(crossing,new Float32Array(9),1);
 assert.deepEqual(staticVisibleRanges(crossPlan,I,I,3),[{first:0,count:3}]);
});
test('existing tree movement receives enough per-range world-space padding (negative or positive weights)',()=>{
 const p=new Float32Array(tri(1.20,0,0)),m=new Float32Array(9);m.set([21,0,1,21,0,-1,21,0,.4]);
 const plan=buildStaticCullRanges(p,m,1);assert(plan.ranges[0].lo[0]<.90);
 assert.deepEqual(staticVisibleRanges(plan,I,I,3),[{first:0,count:3}]);
 const noWind=buildStaticCullRanges(p,new Float32Array(9),1);
 assert.equal(staticVisibleRanges(noWind,I,I,3).length,0);
});
test('null plan, mismatched counts, invalid matrices fail open to exact full draw',()=>{
 const p=new Float32Array(tri(3,0,0)),m=new Float32Array(9),plan=buildStaticCullRanges(p,m,1),bad=I.slice();bad[0]=NaN;
 assert.equal(buildStaticCullRanges(p,new Float32Array(3)),null);assert.equal(buildStaticCullRanges(p,m,0),null);
 assert.equal(staticCameraPlanes(bad,I),null);assert.deepEqual(staticVisibleRanges(plan,bad,I,3),[{first:0,count:3}]);
 assert.deepEqual(staticVisibleRanges(null,I,I,3),[{first:0,count:3}]);assert.deepEqual(staticVisibleRanges(plan,I,I,6),[{first:0,count:6}]);
});
test('independent exact corner oracle validates every skipped range at perspective positions',()=>{
 const p=[];for(let i=-16;i<=16;i++)for(let z=-20;z<0;z+=2)p.push(...tri(i,0,z));
 const positions=new Float32Array(p),plan=buildStaticCullRanges(positions,new Float32Array(positions.length),2);
 const f=1/Math.tan(Math.PI/6),near=.1,far=850,projection=new Float32Array([f/1.6,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
 const planes=staticCameraPlanes(I,projection),visible=staticVisibleRanges(plan,I,projection,plan.count);
 let skipped=0;for(const a of plan.ranges){if(visible.some(b=>a.first>=b.first&&a.first+a.count<=b.first+b.count))continue;
  skipped++;assert(planes.some(([x,y,z,w])=>[a.lo[0],a.hi[0]].every(X=>[a.lo[1],a.hi[1]].every(Y=>[a.lo[2],a.hi[2]].every(Z=>x*X+y*Y+z*Z+w<-.03)))));
 }assert(skipped>0);
});
test('only exterior static world uses ranges; user quality/camera/actor buffers unchanged',()=>{
 const js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert(js.includes("world.cullPlan=buildStaticCullRanges(world.arrays?.p,world.arrays?.mat)"));
 assert(js.includes("get('staticCull')!=='off'"));assert(js.includes('if(inside)drawMesh(interiorBuffer||world);else drawStaticWorld(v,p,{eye,sun:sun.direction,tint:sun.tint,sky,day:d})'));
 assert(js.includes('if(indoor)drawMesh(filmInterior(p.place));else drawStaticWorld(v,projection)'));
 assert(js.includes('update(actor,actorMesh(eyeView),gl.DYNAMIC_DRAW);drawMesh(actor)'));
 assert(js.includes('function actorMesh(hideLocalAvatar=false)'));
 assert(!js.includes('drawStaticWorld(actor'));assert(js.includes('const ranges=museumPbr.ranges({gl,ranges:visible,count:world.count,span:world.museumSpan,eligible,tier'));assert(js.includes('drawMesh(world,ranges)'));assert(js.includes("const eligible=near&&!inside&&!overview&&!inspection&&!introCamera&&!film&&!onAntibes()&&qualityMode!=='performance'&&!!pbrFrame"));
 assert(js.includes('world.arrays.p.subarray(0,world.count*3)'));assert(js.includes('staticSubmittedTriangles'));
});
