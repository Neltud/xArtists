import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor,roomZonesFor} from '../public/game/city-rooms.mjs';
import {geometryBuilder} from '../public/game/city-signature.mjs';
import {addHeritageFacade,addHeritageWallBay,heritageProfile} from '../public/game/city-heritage.mjs';
test('all 48 addresses have individual bounded architectural ornament, with three historic orders',()=>{
 const styles=new Set();for(const b of buildings){styles.add(heritageProfile(b.id).style);const g=geometryBuilder(Array.from({length:6},()=>({})));const n=addHeritageFacade(g,b);assert(n>15&&n<=225);for(const p of g.parts)for(let i=0;i<p.p.length;i+=3){const [x,y,z]=p.p.slice(i,i+3);assert(Math.abs(x)<=b.w/2&&Math.abs(z)<=b.depth/2&&y>=0&&y<=b.height);if(Math.abs(x)<1.02)assert(y>=3.09,'clear main door');}}
 assert.deepEqual(styles,new Set(['classical','baroque','antique']));
});
test('rear-wall reliefs follow the actual 129 convex room shapes without invading circulation',()=>{
 let count=0;for(const b of buildings)for(const zone of roomZonesFor(b)){const r=roomFor(b,zone);if(!r.form)continue;const f=r.form;count++;for(let i=0;i<f.rearEdges;i++){const a=f.points[i],b=f.points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);const check=p=>{assert(p.every(Number.isFinite));const [x,y,z]=p;const depth=(dx*(z-a[1])-dz*(x-a[0]))/L;assert(depth>=0&&depth<=.121);assert(y>=0&&y<=r.height);};addHeritageWallBay({tri:(a,b,c)=>[a,b,c].forEach(check),quad:(a,b,c,d)=>[a,b,c,d].forEach(check)},r,a,b)}}assert.equal(count,129);
});
