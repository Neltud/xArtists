import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {geometryBuilder} from '../public/game/city-signature.mjs';
import {addHeritageFacade,addHeritageWallBay,heritageProfile} from '../public/game/city-heritage.mjs';
import {addLibraryArchitecture,addLibraryVault,addLibraryFixture,addLibraryObject} from '../public/game/city-library.mjs';
import {insideBlocked,insideMove,stationPoints} from '../public/game/city-life.mjs';
test('all 48 addresses have individual bounded architectural ornament, with three historic orders',()=>{
 const styles=new Set();for(const b of buildings){styles.add(heritageProfile(b.id).style);const g=geometryBuilder(Array.from({length:6},()=>({})));const n=addHeritageFacade(g,b);assert(n>15&&n<=225);for(const p of g.parts)for(let i=0;i<p.p.length;i+=3){const [x,y,z]=p.p.slice(i,i+3);assert(Math.abs(x)<=b.w/2&&Math.abs(z)<=b.depth/2&&y>=0&&y<=b.height);if(Math.abs(x)<1.02)assert(y>=3.09,'clear main door');}}
 assert.deepEqual(styles,new Set(['classical','baroque','antique']));
});
test('rear-wall reliefs follow the actual 128 convex room shapes without invading circulation',()=>{
 let count=0;for(const b of buildings)for(const zone of roomZonesFor(b)){const r=roomFor(b,zone);if(!r.form)continue;const f=r.form;count++;for(let i=0;i<f.rearEdges;i++){const a=f.points[i],b=f.points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);const check=p=>{assert(p.every(Number.isFinite));const [x,y,z]=p;const depth=(dx*(z-a[1])-dz*(x-a[0]))/L;assert(depth>=0&&depth<=.121);assert(y>=0&&y<=r.height);};addHeritageWallBay({tri:(a,b,c)=>[a,b,c].forEach(check),quad:(a,b,c,d)=>[a,b,c,d].forEach(check)},r,a,b)}}assert.equal(count,128);
});

// The authored library nave replaced one generic convex wall plan. Exercise
// its real production geometry and collision instead of treating a missing
// generic form as an exemption from the heritage/clearance regression.
test('bespoke library preserves its architectural relief, enclosed vault and real collision-aligned passages',()=>{
 const libraries=buildings.flatMap(b=>roomZonesFor(b).map(z=>roomFor(b,z))).filter(r=>r.libraryScene);
 assert.equal(libraries.length,1);const r=libraries[0];assert.equal(r.id,'editions');assert.equal(r.zone,'hall');assert(!r.form);assert.deepEqual([r.width,r.depth,r.height],[28,34,12]);
 const boxes=[],quads=[],m={box(...a){boxes.push(a)},quad(...a){quads.push(a.slice(0,4))},tri(...a){quads.push(a.slice(0,3))},prism(x,y,z,r,h,c,n=12,topR=r){assert([x,y,z,r,h,n,topR].every(Number.isFinite));boxes.push([x,y,z,2*Math.max(r,topR),h,2*Math.max(r,topR)])}};
 assert(addLibraryArchitecture(m,r));assert(addLibraryVault(m,r));for(const o of r.objects)assert(addLibraryObject(m,o));
 assert(boxes.length>1000&&quads.length>200);
 for(const [x,y,z,w,h,d] of boxes){assert([x,y,z,w,h,d].every(Number.isFinite));assert(w>0&&h>0&&d>0);assert(Math.abs(x)+w/2<=r.width/2+.001&&Math.abs(z)+d/2<=r.depth/2+.001);assert(y>=-.18&&y+h<=r.height+.001)}
 for(const q of quads)for(const [x,y,z] of q){assert([x,y,z].every(Number.isFinite));assert(Math.abs(x)<=r.width/2+.001&&Math.abs(z)<=r.depth/2+.001&&y>=-.18&&y<=r.height+.001)}
 for(const f of r.fixtures)assert(insideBlocked(r,f.x,f.z),f.kind);
 const step=.25,queue=[r.entry],key=p=>Math.round(p.x/step)+':'+Math.round((p.z-r.entry.z)/step),seen=new Set([key(r.entry)]);
 for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
  const a=queue[i],p=insideMove(r,a,dx,dz);if(Math.hypot(p.x-a.x-dx,p.z-a.z-dz)>.001)continue;
  const k=key(p);if(!seen.has(k)){seen.add(k);queue.push(p);}
 }
 for(const p of [r.terminal,r.exit,...r.portals,...stationPoints(r),{x:-11.8,z:5},{x:11.8,z:-10}]){
  assert(!insideBlocked(r,p.x,p.z));assert(queue.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<.30),'inaccessible library target '+JSON.stringify(p));
 }
 // Verify all 30 actual modeled fixtures stay inside their colliding bounds.
 for(const f of r.fixtures){const b=[],q=[],rec={box(...a){b.push(a)},quad(...a){q.push(a.slice(0,4))},tri(...a){q.push(a.slice(0,3))},prism(x,y,z,r,h,c,n=12,t=r){b.push([x,y,z,2*Math.max(r,t),h,2*Math.max(r,t)])}};assert(addLibraryFixture(rec,f));
  for(const [x,y,z,w,h,d] of b)assert(Math.abs(x-f.x)+w/2<=f.w/2+.001&&Math.abs(z-f.z)+d/2<=f.d/2+.001);
  for(const vs of q)for(const [x,,z] of vs)assert(Math.abs(x-f.x)<=f.w/2+.001&&Math.abs(z-f.z)<=f.d/2+.001);
 }
 assert.equal(r.fixtures.length,30);
});
