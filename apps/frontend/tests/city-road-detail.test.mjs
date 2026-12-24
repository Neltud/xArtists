import test from 'node:test';
import assert from 'node:assert/strict';
import {roads,blocked,blockedVehicle,pointAlongPath} from '../public/game/city-map.mjs';
import {roadDetailPlan,roadOffsetPath,addRealRoads} from '../public/game/city-road-detail.mjs';

test('continuous authored road ribbons follow all eleven original splines, with bounded miter joins and no topology changes',()=>{
 const snapshot=JSON.stringify(roads),plan=roadDetailPlan(roads);
 assert.equal(plan.roads.length,11);assert.equal(JSON.stringify(roads),snapshot);
 for(const r of roads){
  const half=r.width/2,outer=roadOffsetPath(r.path,half),inner=roadOffsetPath(r.path,-half);
  assert.equal(outer.length,r.path.length);assert.equal(inner.length,r.path.length);
  for(let i=0;i<r.path.length;i++){
   const p=r.path[i],a=outer[i],b=inner[i];assert(Math.hypot(a[0]-p[0],a[1]-p[1])<half*1.83);assert(Math.hypot((a[0]+b[0])/2-p[0],(a[1]+b[1])/2-p[1])<1e-8);
  }
  const start=pointAlongPath(r.path,0);assert.deepEqual([start.x,start.z],r.path[0]);
 }
 assert.deepEqual(roadDetailPlan(roads),plan);
});
test('four marked crossings, curb and drain geometry retain clear vehicle and pedestrian space',()=>{
 const plan=roadDetailPlan(roads);assert.equal(plan.walks.length,4);assert(plan.lines.some(l=>l.kind==='centre')&&plan.lines.some(l=>l.kind==='edge'));assert(plan.drains.length>100);
 for(const w of plan.walks){
  assert.equal(w.road,'boulevard-central');
  for(const f of [-.4,0,.4])assert(!blocked(w.p[0]+w.n[0]*w.width*f,w.p[1]+w.n[1]*w.width*f));
  assert(!blockedVehicle(w.p[0],w.p[1]));
 }
 const y=[],p=[],m={quad(...args){const c=args.pop();p.push(...args.flat());y.push(...args.map(a=>a[1]));assert(c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));}};
 addRealRoads(m,roads,c=>c);assert(p.every(Number.isFinite));assert(Math.min(...y)>=0&&Math.max(...y)<.15);assert(y.length/2<14000);
});

import {districts,freeParcels} from '../public/game/city-map.mjs';
import {urbanCourtPlan} from '../public/game/city-road-detail.mjs';
test('district ground adds low, reachable courts outside roads, buildings and reserved parcels',()=>{
 const courts=urbanCourtPlan(districts,roads,blocked,freeParcels());assert(courts.length>4&&courts.length<=12);
 for(const c of courts){assert(!blocked(c.p[0],c.p[1],3.8));assert(c.radius===2.7);}
 assert.deepEqual(urbanCourtPlan(districts,roads,blocked,freeParcels()),courts);
});
