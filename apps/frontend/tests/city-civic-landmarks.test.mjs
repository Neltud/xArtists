import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,parcels,roads,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {civicLandmarks,civicLandmarkBlocked} from '../public/game/city-civic-landmarks.mjs';
import {addCivicLandmarks,addParliamentExterior} from '../public/game/city-civic-landmark-geometry.mjs';
import {addParliamentChamber,addAssemblyDome} from '../public/game/city-parliament-chamber.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints,nearTerminal} from '../public/game/city-life.mjs';
const b=buildings.find(b=>b.id==='dao'),r=roomFor(b,'wing');
function mesh(){let tris=0;const points=[];return {points,get tris(){return tris},box(x,y,z,w,h,d,c){assert([x,y,z,w,h,d,...c].every(Number.isFinite));assert(w>0&&h>0&&d>0);points.push([x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2]);tris+=10},quad(a,b,c,d,k){assert([...a,...b,...c,...d,...k].every(Number.isFinite));points.push(a,b,c,d);tris+=2},tri(a,b,c,k){assert([...a,...b,...c,...k].every(Number.isFinite));points.push(a,b,c);tris++},prism(x,y,z,R,h,c,n=12,topR=R){assert([x,y,z,R,h,...c].every(Number.isFinite));assert(R>0&&h>0&&topR>0);points.push([x-R,y,z-R],[x+R,y+h,z+R]);tris+=3*n}}}
test('real curved assembly seating and dome geometry is bounded, with walkable central and side aisles',()=>{
 assert.equal(r.fixtures.length,36);assert.equal(new Set(r.fixtures.map(f=>f.tier)).size,6);assert.equal(new Set(r.fixtures.map(f=>f.color)).size,3);
 for(const f of r.fixtures){assert(insideBlocked(r,f.x,f.z));assert(Math.abs(f.x)>2.0);assert(Math.abs(f.x)+f.w/2<r.width/2-1.0);assert(Math.abs(f.z+8.6-Math.cos(f.theta)*(6+f.tier*1.72))<.00001);}
 for(let z=-8;z<=r.entry.z;z+=.2)assert(!insideBlocked(r,0,z),String(z));
 // BFS through actual room collision, including the screen and seat envelopes.
 const step=.25,idx=(x,z)=>Math.round(x/step)+','+Math.round(z/step),seen=new Set(),q=[[0,r.entry.z]];
 seen.add(idx(...q[0]));for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const nx=x+dx,nz=z+dz,k=idx(nx,nz);if(!seen.has(k)&&!insideBlocked(r,nx,nz)){seen.add(k);q.push([nx,nz]);}}}
 for(const s of stationPoints(r))assert(q.some(([x,z])=>Math.hypot(x-s.x,z-s.z)<.55),s.label);
 assert(q.some(([x,z])=>nearTerminal(r,{x,z})));
 const seats=mesh();addParliamentChamber(seats,r);assert(seats.tris>1800&&seats.tris<4000, String(seats.tris));
 for(const [x,y,z] of seats.points)assert(Math.abs(x)<=r.width/2+.5&&Math.abs(z)<=r.depth/2+.5&&y<=r.height);
 const dome=mesh();assert(addAssemblyDome(dome,r)>100);assert(dome.tris<1200);assert(dome.points.every(([x,y,z])=>Math.abs(x)<=r.width/2+.01&&Math.abs(z)<=r.depth/2+.01&&y>6&&y<r.height));
});
test('two fictional cultural landmarks do not alter 48 buildings, 51 cadastral references or 12 road splines',()=>{
 assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 const shape=mesh();addCivicLandmarks(shape);assert(shape.tris>1000&&shape.tris<3500,String(shape.tris));
 for(const a of civicLandmarks){
  assert(blocked(a.x,a.z));assert(civicLandmarkBlocked(a.x,a.z));assert(!blocked(a.door.x,a.door.z));assert(!blockedVehicle(a.door.x,a.door.z));
  const rect=[a.x-a.w/2,a.z-a.depth/2,a.x+a.w/2,a.z+a.depth/2];for(const p of parcels){const q=p.rect;assert(rect[2]<=q[0]||rect[0]>=q[2]||rect[3]<=q[1]||rect[1]>=q[3],a.id+' / '+p.id);}
  for(const vehicle of [false,true]){const route=findRoute({x:0,z:0},a.door,vehicle);assert(route.length>1);assert(route.every((p,i)=>!i||segmentClear(route[i-1],p,vehicle?2.2:.75,vehicle)));}
  for(const road of roads)for(let i=1;i<road.path.length;i++){const [x0,z0]=road.path[i-1],[x1,z1]=road.path[i],n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.2);for(let j=0;j<=n;j++){const x=x0+(x1-x0)*j/n,z=z0+(z1-z0)*j/n;assert(!civicLandmarkBlocked(x,z,road.width/2),'road intersects '+a.id+' '+road.id);}}
 }
 for(const [x,y,z] of shape.points)assert(civicLandmarks.some(a=>Math.abs(x-a.x)<=a.w/2+.02&&Math.abs(z-a.z)<=a.depth/2+3.31&&y<=a.height+.03),[x,y,z].join(','));
 const palace=mesh();addParliamentExterior(palace,b);assert(palace.tris<500);assert(palace.points.every(([x,y,z])=>Math.abs(x-b.x)<=b.w/2+.05&&y<=b.height&&Math.abs(z-b.z)<b.depth/2+6.1));
});
