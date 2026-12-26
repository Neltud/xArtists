import test from 'node:test';import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {museumPremiumHall,addMuseumPremiumObject,addMuseumPremiumTerminal,addMuseumPremiumFloorMarkers} from '../public/game/city-museum-premium.mjs';
import {cityAssetForKind,cityAssetScale,appendCityAsset} from '../public/game/city-assets.mjs';
import {interiorFinishProfile} from '../public/game/city-interior-finishes.mjs';
const b=buildings.find(x=>x.id==='museum'),r=roomFor(b,'hall');
function mesh(){return {triangles:0,points:[],boxes:[],p:[],c:[],tri(a,b,c,mat){this.points.push(a,b,c);this.triangles++;},quad(a,b,c,d,mat){this.points.push(a,b,c,d);this.triangles+=2;},box(x,y,z,w,h,d,c){assert(w>0&&h>0&&d>0);this.points.push([x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2]);this.boxes.push([x,y,z,w,h,d,c]);this.triangles+=10;},prism(x,y,z,q,h,c,n=12,t=q){this.points.push([x-q,y,z-q],[x+q,y+h,z+q]);this.triangles+=3*n;}};}
test('same hall and three existing works only; physical plinth/fittings stay within original footprints and artwork is unchanged',()=>{
 assert(museumPremiumHall(r,b));assert(!museumPremiumHall(roomFor(b,'wing'),b));
 const ordinary=roomFor(buildings.find(x=>x.id==='studio'),'hall');assert(!museumPremiumHall(ordinary,buildings.find(x=>x.id==='studio')));
 for(const o of r.objects){
  const m=mesh();assert(addMuseumPremiumObject(m,o,r,b));assert(m.triangles>10);
  assert(m.points.every(p=>p.every(Number.isFinite)));
  // Object geometry is physically bounded by actual room; original asset
  // vertices continue to be rendered using identical scale/center/height.
  assert(m.points.every(p=>Math.abs(p[0])<=r.width/2&&Math.abs(p[2])<=r.depth/2&&p[1]>=0&&p[1]<=r.height));
  if(o.kind!=='panel'){const a=mesh();appendCityAsset(a,cityAssetForKind(o.kind),o.x,o.h+.08,o.z,cityAssetScale(o));assert.deepEqual(m.p,a.p);assert.deepEqual(m.c,a.c);assert.deepEqual(m.normalOverrides,a.normalOverrides);}
  assert(!addMuseumPremiumObject(mesh(),o,roomFor(b,'wing'),b));
 }
 assert.deepEqual(r.objects.map(o=>[o.kind,o.x,o.z,o.w,o.h,o.d]),[['vitrine',-3.85,8.25,2,1.15,1.5],['sculpture',3.8,.25,1.6,.65,1.6],['panel',3.75,-2.5,2.2,2.2,.65]]);
});
test('terminal projected board stays at previous exactly sized plane; framed base and subtle guide markers',()=>{
 const m=mesh();assert(addMuseumPremiumTerminal(m,r,b));
 assert(m.boxes.some(q=>q[0]===0&&q[1]===1.05&&q[2]===r.terminal.z-1.6+.002&&q[3]===5.4&&q[4]===2.75&&q[5]===.012));
 assert(m.boxes.some(q=>q[1]<.04));assert(m.boxes.every(q=>q[2]>r.terminal.z-1.6-.4&&q[2]<r.terminal.z-1.6+.4));
 const f=mesh();assert(addMuseumPremiumFloorMarkers(f,r,b));assert.equal(f.boxes.length,8);assert(f.boxes.every(q=>Math.min(q[3],q[5])<.04&&q[1]<.04));
 assert.equal(interiorFinishProfile(r,b).floorKind,'limestone');
});
