import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {buildings,parcels,roads,bounds,gardenShops,gardenSites,exhibitionSites,blocked} from '../public/game/city-map.mjs';
import {shoppingSites,shoppingRoom,shoppingEntry,nearbyShopping,addShoppingBuilding} from '../public/game/city-shopping.mjs';
import {shops} from '../public/game/city-shop-routes.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
import {roomFor,nearMuseumExit} from '../public/game/city-rooms.mjs';
import {insideBlocked,insideMove,stationPoints,nearTerminal} from '../public/game/city-life.mjs';
import {enclosedRoomCamera,roomCameraBlocked} from '../public/game/city-camera.mjs';
import {ceilingVisible} from '../public/game/city-interior-finishes.mjs';
import {mallUnits,MALL_STATUS,mallNearUnit,mallUnitAt,mallInForum,mallResidents,addMallArchitecture,addMallVault,mallLightFixtures,mallGlyph} from '../public/game/city-mall.mjs';
import {moduleTarget} from '../public/game/module-host.mjs';
import {civicLandmarks} from '../public/game/city-civic-landmarks.mjs';
import {silverMoon,addSilverMoon} from '../public/game/city-silver-moon.mjs';
import {waterMemoryMapAreas} from '../public/game/city-water-memory.mjs';
import {outdoorArtWalk} from '../public/game/city-outdoor-art.mjs';
import {signPixels} from '../public/game/city-retail.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
const s=shoppingSites.find(q=>q.id==='stage-hall'),b=buildings.find(q=>q.id===s.service),r=shoppingRoom(s,roomFor(b,'hall'));
const digest=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const rect=q=>[q.x-q.w/2,q.z-q.depth/2,q.x+q.w/2,q.z+q.depth/2];
const code=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
const meshCode=code.slice(code.indexOf('function mesh(){'),code.indexOf('// X Dimension: static'));
const M=()=>new Function('mul',meshCode+';return mesh()')((c,k)=>c.map(x=>x*k));
function extent(m){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<m.p.length;i++){assert(Number.isFinite(m.p[i]));const j=i%3;lo[j]=Math.min(lo[j],m.p[i]);hi[j]=Math.max(hi[j],m.p[i]);}return{lo,hi};}
test('stage-hall site enlarged; separate Academy survey only, 48 modules, 51 parcels, 12 routes and 15 other stores identical',()=>{
 assert.deepEqual([s.id,s.service,s.x,s.z,s.w,s.depth,s.height],['stage-hall','venues',142,69.5,40,38,12.5]);
 assert.deepEqual([r.width,r.depth,r.height],[38,36,11.2]);assert.equal(r.width*r.depth,1368);
 assert.equal(shops.length,16);assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 const expected=['55de6bfc8d561f8b5eb07c82392669c1cc25433e0d3264c72636f2ea11e4f1a8','b9840c14c8ac6d1d9dda239b4d40b1f3faf236de3ea9523dc6ec40be6602a0f7','fd61dab19181ca37225f4ab636272675fa94e250feda0715bfacc1e6562440c0','98166515f8e9ca8c04313ccf0b354b0ab69865c11de545342ea7eec680d816c1','ebc290754fccabe4b505bb5773999fd1d07f56e6d1d8674f824a0f36408b835b','33af78f19e7104faf8ccca7cf81342f98fb84a42a3869b57e47ed5640e4ce60f'];
 // The separate Academy expansion changes only its own surveyed plot.
 const a=buildings.find(q=>q.id==='academy'),ap=parcels.find(q=>q.buildingId==='academy');
 assert.deepEqual([a.x,a.z,a.w,a.depth,a.height,a.door],[-41,-20,12.4,14,17.6,{x:-41,z:-10.6}]);
 assert.deepEqual(ap.rect,[a.x-a.w/2-.65,a.z-a.depth/2-.65,a.x+a.w/2+.65,a.z+a.depth/2+2.4]);
 const predecessorBuildings=buildings.map(q=>q.id==='academy'?{...q,z:-17,w:10,depth:8,height:12}:q);
 const predecessorParcels=parcels.map(q=>q.buildingId==='academy'?{...q,rect:[-41-10/2-.65,-17-8/2-.65,-41+10/2+.65,-17+8/2+2.4]}:q);
 // Separate P0 road correction: only the surveyed connector-0 path bends
 // around the Parliament vehicle collider. All other road fields/IDs and
 // all other paths must still match the exact predecessor digest.
 assert.deepEqual(roads.find(q=>q.id==='connector-0').path,[[-84,-51],[-85,-26],[-84,0],[-83,27],[-86,31],[-85.8,41],[-84,49]]);
 const predecessorRoads=roads.map(q=>q.id==='connector-0'?{...q,path:[[-84,-51],[-85,-26],[-84,0],[-83,27],[-84,49]]}:q);
 const actual=[predecessorBuildings,predecessorParcels,predecessorRoads,bounds,gardenShops,shoppingSites.filter(s=>s.id!=='stage-hall')].map(digest);
 // Full exact source hash, not a count-only invariant.
 assert.deepEqual(actual,expected);
});
test('new mall footprint and porch avoid all old sites and roads; authored Lune geometry is clear',()=>{
 const lot=[s.x-s.w/2-.65,s.z-s.depth/2-.65,s.x+s.w/2+.65,s.z+s.depth/2+4.5];
 for(const p of parcels)assert(!overlap(lot,p.rect),p.id);
 for(const p of [...shoppingSites.filter(q=>q!==s),...gardenSites,...civicLandmarks])assert(!overlap(lot,rect(p)),p.id);
 for(const p of waterMemoryMapAreas)assert(!overlap(lot,p.rect),p.id);
 assert(!overlap(lot,outdoorArtWalk.rect));
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const a=road.path[i-1],z=road.path[i],h=road.width/2+.75;
  assert(!overlap(lot,[Math.min(a[0],z[0])-h,Math.min(a[1],z[1])-h,Math.max(a[0],z[0])+h,Math.max(a[1],z[1])+h]),road.id);
 }
 for(const p of exhibitionSites)assert(!overlap(lot,[p.x-2,p.z-2,p.x+2,p.z+2]),p.id);
 const m=M();addSilverMoon(m);
 for(let i=0;i<m.p.length;i+=9){const vs=[0,3,6].map(q=>m.p.slice(i+q,i+q+3));const xs=vs.map(q=>q[0]),ys=vs.map(q=>q[1]),zs=vs.map(q=>q[2]);if(Math.max(...ys)>.08)assert(!overlap(lot,[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]),'original Lune geometry');}
 assert(!blocked(silverMoon.door.x,silverMoon.door.z));
});
test('GPS and real retail threshold, existing Forum service and correct mall return anchor',()=>{
 for(const mode of [false,true]){const p=findRoute({x:0,z:0},s.door,mode);assert(p.length>1);assert.deepEqual(p.at(-1),s.door);assert(p.every((q,i)=>!i||segmentClear(p[i-1],q,mode?2.2:.75,mode)));}
 assert.equal(nearbyShopping(s.door),s);const z=s.z+s.depth/2;assert.equal(shoppingEntry({x:s.x,z:z+1},{x:s.x,z:z+.8}),s);
 assert.equal(b.id,'venues');assert.equal(r.id,'venues');assert(moduleTarget(buildings,s.service));assert(mallInForum(r,r.terminal));assert(nearTerminal(r,r.terminal));assert(nearMuseumExit(r,r.exit));
 assert(code.includes("enterInterior({...service,name:site.name,color:site.color},'hall',{...site.door},site)"));
 assert(code.includes("leaveInterior(!inside.room.mallScene)"));
});
test('8 real uniquely addressed rentable design units with walkable open doors, no fabricated lease or price',()=>{
 assert.equal(mallUnits.length,8);assert.equal(new Set(mallUnits.map(q=>q.id)).size,8);assert.equal(new Set(mallUnits.map(q=>q.name)).size,8);
 for(const u of mallUnits){
  assert.equal(u.area,49.88);assert.equal(u.leaseEnabled,false);assert.equal(u.price,null);assert.equal(u.ownership,null);assert.equal(u.status,MALL_STATUS);
  assert.equal(mallNearUnit(r,u.desk),u);assert.equal(mallUnitAt(r,u.desk),u);
  const a={x:u.door.x-u.side*.90,z:u.z};const v=insideMove(r,a,u.side*1.8,0);
  assert(Math.hypot(v.x-a.x-u.side*1.8,v.z-a.z)<.001,u.id+' blocked door');
  assert(insideBlocked(r,u.door.x,u.z+2.0,.55),u.id+' window wall must block walking');
 }
 assert(!mallNearUnit(r,r.entry));assert(!mallUnitAt(r,r.entry));
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
 const dialog=html.match(/<dialog id="mallUnitDialog"[\s\S]*?<\/dialog>/)[0];assert(!/wallet|checkout|paybox|prix|payer|réserver|Réserver/i.test(dialog));assert(dialog.includes('Repérer pour une visite'));
});
test('whole mall actually traversable with collision: all 8 shop desks, Forum stations, exit and accessible wide aisles',()=>{
 const h=.25,queue=[r.entry],key=p=>Math.round(p.x/h)+':'+Math.round((p.z-r.entry.z)/h),seen=new Set([key(r.entry)]);
 for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[h,0],[-h,0],[0,h],[0,-h]]){
  const q=queue[i],p=insideMove(r,q,dx,dz);if(Math.hypot(p.x-q.x-dx,p.z-q.z-dz)>.001)continue;
  const k=key(p);if(!seen.has(k)){seen.add(k);queue.push(p);}
 }
 for(const p of [r.terminal,r.exit,...stationPoints(r),...mallUnits.map(q=>q.desk),...mallUnits.map(q=>q.guide),{x:8.0,z:0},{x:-8.0,z:0}]){
  assert(!insideBlocked(r,p.x,p.z,.55),JSON.stringify(p));assert(queue.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<.30),JSON.stringify(p));
 }
 for(const o of r.fixtures)assert(insideBlocked(r,o.x,o.z),o.kind);
 console.log('actual reachable quarter-metre cells',seen.size);assert(seen.size>10000);
});
test('actual renderer meshes finite, no black wall across main doorway, all collision fixtures tied to hallway plan and bounded mobile budget',()=>{
 const e=M(),a=M(),v=M();addShoppingBuilding(e,s,materialColor,signPixels);assert(addMallArchitecture(a,r,signPixels,materialColor));assert(addMallVault(v,r,materialColor));
 const shell=extent(e),hall=extent(a),roof=extent(v);
 assert(shell.lo[0]>=s.x-s.w/2-.001&&shell.hi[0]<=s.x+s.w/2+.001&&shell.lo[2]>=s.z-s.depth/2-.001&&shell.hi[2]<=s.z+s.depth/2+4.51);
 assert(shell.hi[1]<=s.height+.001);assert(hall.hi[1]>=8.25&&roof.hi[1]>10.5);
 const ext=e.p.length/9,int=a.p.length/9+v.p.length/9;
 console.log('actual mall exterior / hall-vault-fixture tri count',ext,int);
 assert(ext>1100&&ext<=1500);assert(int>6500&&int<=13000);
 const front=s.z+s.depth/2;
 for(let i=0;i<e.p.length;i+=9){const vs=[0,3,6].map(k=>e.p.slice(i+k,i+k+3));const xs=vs.map(q=>q[0]),ys=vs.map(q=>q[1]),zs=vs.map(q=>q[2]);
  if(Math.min(...zs)>front-.5&&Math.max(...zs)<front+.5)assert(!(Math.min(...xs)<s.x-.04&&Math.max(...xs)>s.x+.04&&Math.min(...ys)<2.7&&Math.max(...ys)>.5),'solid exterior entry wall');
 }
});
test('living mall: bounded genuine local guide/visitor positions and enclosed camera at both viewports',()=>{
 for(let t=0;t<42;t+=.7)for(const p of mallResidents(r,t,{x:0,z:0})){assert(!insideBlocked(r,p.x,p.z,.35),JSON.stringify(p));}
 for(const u of mallUnits){const people=mallResidents(r,12,u.desk);assert(people.length<=8);assert(people.some(p=>p.id===u.id));}
 for(const p of [r.entry,r.exit,r.terminal,...mallUnits.map(q=>q.desk)])for(const aspect of [.72,1.8])for(let i=0;i<8;i++){
  const cam=enclosedRoomCamera({player:p,yaw:i*Math.PI/4,room:r,aspect,zoom:1});
  assert(cam.eye.every(Number.isFinite));assert(!roomCameraBlocked(r,cam.eye[0],cam.eye[2],aspect));assert(ceilingVisible(r,cam.eye));
 }
 assert(!ceilingVisible(r,[0,3,0],{wide:true}));assert.equal(mallLightFixtures(r).length,11);
});

// Project actual pixel quads into the viewer's right/up basis and compare the
// complete asymmetric word mask, not just bounding dimensions or triangles.
const near=(a,b)=>Math.abs(a-b)<1e-7;
function glyphMask(quads,{text,x,y,z,axis,side,size}){
 const {width,pixels}=signPixels(text),plane=(axis==='x'?x:z)+side*.012,r=size*.39;
 const selected=quads.filter(q=>q.every(v=>near(v[axis==='x'?0:2],plane))&&near(Math.max(...q.map(v=>v[1]))-Math.min(...q.map(v=>v[1])),2*r)&&
   Math.abs(q.reduce((a,v)=>a+v[1],0)/4-y)<=2*size+1e-7&&
   Math.abs(q.reduce((a,v)=>a+v[axis==='x'?2:0],0)/4-(axis==='x'?z:x))<=(width-1)*size/2+1e-7);
 const observed=selected.map(q=>{
  const c=[0,1,2].map(j=>q.reduce((n,v)=>n+v[j],0)/4);
  const a=q[1].map((n,i)=>n-q[0][i]),b=q[2].map((n,i)=>n-q[0][i]);
  const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  assert(normal[axis==='x'?0:2]*side>0,text+' face normal must point to reader');
  const right=axis==='x'?-side*(c[2]-z):side*(c[0]-x);
  return [Math.round(right/size+(width-1)/2),Math.round(2-(c[1]-y)/size)];
 });
 // Order-independent comparison certifies the exact glyph mask (incl. holes).
 const key=arr=>arr.map(JSON.stringify).sort();
 assert.deepEqual(key(observed),key(pixels),text+' '+axis+' side '+side);
}
test('asymmetric labels read correctly from both aisle sides and both front/back Z faces',()=>{
 for(const axis of ['x','z'])for(const side of [-1,1]){
  const quads=[],m={quad(...a){quads.push(a.slice(0,4))}};
  mallGlyph(m,'CAFE',2,3,4,axis,side,signPixels,.10,materialColor([1,1,1],'light'));
  glyphMask(quads,{text:'CAFE',x:2,y:3,z:4,axis,side,size:.10});
 }
 const quads=[],m={box(){},prism(){},quad(...a){quads.push(a.slice(0,4))}};
 assert(addMallArchitecture(m,r,signPixels,materialColor));
 const names=['LIVRES','OBJETS','MODE','CAFE','STUDIO','PATRIMOINE','IMAGES','SCENE'];
 for(const [i,u] of mallUnits.entries()){
  const x=u.door.x-u.side*.205,side=-u.side,z=u.z;
  glyphMask(quads,{text:names[i],x,y:4.26,z,axis:'x',side,size:.10});
  glyphMask(quads,{text:u.id+' PROJET',x,y:3.98,z,axis:'x',side,size:.065});
 }
 glyphMask(quads,{text:'FORUM',x:0,y:4.39,z:-11.85,axis:'z',side:1,size:.12});
 glyphMask(quads,{text:'HORIZONS',x:0,y:6,z:r.depth/2-.24,axis:'z',side:-1,size:.17});
 const outer=[],em={box(){},prism(){},quad(...a){outer.push(a.slice(0,4))}};
 addShoppingBuilding(em,s,materialColor,signPixels);
 glyphMask(outer,{text:'HORIZONS',x:s.x,y:6.96,z:s.z+s.depth/2-.04,axis:'z',side:1,size:.16});
});
