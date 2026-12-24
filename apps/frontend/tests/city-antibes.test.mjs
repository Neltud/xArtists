import test from 'node:test';import assert from 'node:assert/strict';
import {ANTIBES, ANTIBES_RISE, ANTIBES_STEP_COUNT, ANTIBES_STEP_RUN, ANTIBES_RISER, ANTIBES_STAIR_START, ANTIBES_STAIR_END, antibesContains, antibesEntrySeam, antibesGroundAt, antibesBlocked, antibesRoute, antibesCartelNear, antibesTransform, antibesUntransform} from '../public/game/city-antibes.mjs';
import {addAntibesLocal,addAntibes} from '../public/game/city-antibes-geometry.mjs';
const approx=(a,b,tol=1e-8)=>Math.abs(a-b)<tol;
const walk=(route,r=.65,delta=.05)=>{
 const samples=[];
 for(let k=1;k<route.length;k++){
  const a=route[k-1],b=route[k],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/delta);
  for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=antibesGroundAt(x,z);assert(Number.isFinite(y));assert(!antibesBlocked(x,z,r),[x,z,r].join(','));samples.push({x,y,z});}
 }
 return samples;
};
test('exact public source and artwork identity; physical original not offered for sale',()=>{
 assert.equal(ANTIBES.nft,'NFTUDURI-2990b6-91');assert.equal(ANTIBES.year,2021);assert.equal(ANTIBES.artist,'Nelson Tuduri');assert.match(ANTIBES.medium,/Crayon/);assert.match(ANTIBES.originalStatus,/hors commercialisation/);assert.equal(ANTIBES.catalogueScanSha256,'3f93a2ecc8c228053c53c753417a3f06c05cb4615b0b9b03c46903d7f734958f');assert.equal(ANTIBES.thumbnailSha256,'3aa52319b6d1020439b765580541fb4f6c3505bcf29d9f45568f5deef6bdc2b2');assert.notEqual(ANTIBES.thumbnailSha256,ANTIBES.catalogueScanSha256);assert.deepEqual(ANTIBES.catalogueScanSize,[3307,4677]);
 assert.match(ANTIBES.source,/explorer\.multiversx\.com\/nfts\/NFTUDURI-2990b6-91/);assert(antibesCartelNear(ANTIBES.cartel));assert(!antibesCartelNear(ANTIBES.viewpoint));
});
test('physical stair tread and return route, twenty 16cm real steps',()=>{
 const route=antibesRoute(),all=walk(route);assert.deepEqual(route[0],ANTIBES.entry);assert.deepEqual(route.at(-1),ANTIBES.viewpoint);assert.equal(all[0].y,0);assert.equal(all.at(-1).y,ANTIBES_RISE);let changes=0;
 for(let i=1;i<all.length;i++){assert(all[i].y>=all[i-1].y);if(all[i].y>all[i-1].y+1e-8){changes++;assert(approx(all[i].y-all[i-1].y,ANTIBES_RISER))}}
 assert.equal(changes,20);const reverse=walk(antibesRoute({reverse:true}));assert.equal(reverse[0].y,3.2);assert.equal(reverse.at(-1).y,0);
 for(let i=0;i<ANTIBES_STEP_COUNT;i++)assert(approx(antibesGroundAt(0,ANTIBES_STAIR_START-(i+.5)*ANTIBES_STEP_RUN),(i+1)*ANTIBES_RISER));
});
test('step-free accessible alternative has continuous physical surface and <= 6.7% gradient',()=>{
 const route=antibesRoute({accessible:true}),all=walk(route,1.15);assert.deepEqual(route[0],ANTIBES.entry);assert.deepEqual(route.at(-1),ANTIBES.viewpoint);let max=0;
 for(let i=1;i<all.length;i++){const a=all[i-1],b=all[i],d=Math.hypot(b.x-a.x,b.z-a.z);if(d)max=Math.max(max,Math.abs(b.y-a.y)/d);assert(b.y-a.y>=-1e-8)}
 assert(max<=.0670001);assert(max>.066);assert.equal(all[0].y,0);assert.equal(all.at(-1).y,3.2);walk(antibesRoute({accessible:true,reverse:true}),1.15);
});
test('clearance, actual route union, outside, landings, vehicles; no invisible disconnect',()=>{
 for(const [x,z] of [[4,-5],[4.4,-13],[4.8,-47],[10,-20],[-4,-3],[3.1,-40],[-3.1,-40]])assert(antibesBlocked(x,z,.65),[x,z]);
 for(const [x,z] of [[0,3],[6.8,0],[6.8,-48],[4,2],[4,-52],[0,-44]])assert(!antibesBlocked(x,z,.65),[x,z]);
 assert(antibesContains(-8,-45));assert(!antibesContains(-10,-45));assert.equal(antibesGroundAt(10,-20),null);assert(antibesBlocked(0,-3,.65,{vehicle:true}));assert(antibesBlocked(NaN,0));assert(antibesBlocked(0,0,-1));
});
function meshCollector(){const triangles=[],boxes=[];const m={tri(a,b,c,color){triangles.push({a,b,c,color})},quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color)},box(x,y,z,w,h,d,color){assert([x,y,z,w,h,d].every(Number.isFinite));assert(w>0&&h>0&&d>0);boxes.push({x,y,z,w,h,d,color});const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=v=>[v[0],v[1]+h,v[2]];this.quad(a,b,top(b),top(a),color);this.quad(b,c,top(c),top(b),color);this.quad(c,e,top(e),top(c),color);this.quad(e,a,top(a),top(e),color);this.quad(top(a),top(b),top(c),top(e),color)}};return {m,triangles,boxes}}
const probe=(tris,x,z)=>{
 const ys=[];for(const {a,b,c} of tris){const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-8)continue;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den,w=1-u-v;if(Math.min(u,v,w)<-1e-7)continue;ys.push(a[1]*u+b[1]*v+c[1]*w)}return ys.sort((a,b)=>a-b);
};
test('generated real triangle mesh: physical ground from probes and actual arch head clearance',()=>{
 const {m,triangles,boxes}=meshCollector();addAntibesLocal(m);assert(triangles.length>1500&&triangles.length<20000,String(triangles.length));
 assert(triangles.every(t=>[...t.a,...t.b,...t.c,...t.color].every(Number.isFinite)));assert(triangles.every(t=>t.color.material?.length===3));
 // Mesh support tracks the exact same height function everywhere traversable;
 // ignore 6mm decorative stone top, but do not tolerate invisible floors.
 for(const route of [antibesRoute(),antibesRoute({accessible:true})])for(const p of walk(route,.65,1.13)){
  const ys=probe(triangles,p.x,p.z);assert(ys.some(y=>Math.abs(y-p.y)<.022),['floor',p.x,p.z,p.y,ys].join(','));assert(!ys.some(y=>y>p.y+.08&&y<p.y+2.10),['headroom',p.x,p.z,p.y,ys].join(','));
 }
 for(const z of [-5.8,-25.8,-44.8]){const y=antibesGroundAt(0,z),ys=probe(triangles,0,z);assert(ys.some(h=>h>y+5)&&!ys.some(h=>h>y+.08&&h<y+2.2));assert(boxes.some(b=>Math.abs(b.z-z)<.1&&b.x>3.4&&b.h>2));}
 assert.equal(boxes.filter(b=>approx(b.d,ANTIBES_STEP_RUN)&&approx(b.w,6.8)).length,20);
 console.log('Antibes actual mesh triangles',triangles.length,'boxes',boxes.length);
});
test('explicit placement, transform and inverse preserve local geometry and elevation',()=>{
 const placement={x:212,z:108,y:2.5,yaw:.71};const p={x:6.8,y:.9,z:-16};const w=antibesTransform(p,placement),back=antibesUntransform(w,placement);for(const k of ['x','y','z'])assert(approx(p[k],back[k]));assert.throws(()=>antibesTransform(p));
 const a=meshCollector(),b=meshCollector();addAntibesLocal(a.m);addAntibes(b.m,placement);assert.equal(a.triangles.length,b.triangles.length);const worldProbe=antibesTransform({x:0,z:-54,y:3.2},placement);assert(probe(b.triangles,worldProbe.x,worldProbe.z).some(y=>approx(y,worldProbe.y,.022)));
});

test('far LOD keeps every walkable floor and vault geometry while reducing triangles',()=>{
 const near=meshCollector(),far=meshCollector();addAntibesLocal(near.m);addAntibesLocal(far.m,{detail:false});
 assert(far.triangles.length<near.triangles.length*.3,String(far.triangles.length));
 for(const route of [antibesRoute(),antibesRoute({accessible:true})])for(const p of walk(route,.65,1.13))assert(probe(far.triangles,p.x,p.z).some(y=>Math.abs(y-p.y)<.022));
 console.log('Antibes low detail triangles',far.triangles.length);
});
test('explicit and bounded external entry seam, not an unverified global route',()=>{
 assert(antibesBlocked(0,5,.65));assert(antibesEntrySeam(0,5,.65));assert(!antibesBlocked(0,5,.65,{connected:true}));assert(!antibesBlocked(0,5.4,.65,{connected:true}));assert(antibesBlocked(2,5,.65,{connected:true}));assert(antibesBlocked(0,5,.65,{connected:true,vehicle:true}));assert(antibesBlocked(0,-59,.65,{connected:true}));assert.equal(antibesGroundAt(0,5.4),null);
});

import {readFileSync as artRead} from 'node:fs';
import {createHash as artHash} from 'node:crypto';
test('original artwork preview is local, exact, attributed, and not an unlock',()=>{
 const b=artRead(new URL('../public/game/art/antibes-2021-preview.jpg',import.meta.url));
 assert.equal(artHash('sha256').update(b).digest('hex'),ANTIBES.previewSha256);
 const html=artRead(new URL('../public/game/index.html',import.meta.url),'utf8');
 assert(html.includes('id="antibesRoute" type="button" disabled'));
 assert(html.includes('id="antibesArtwork"'));
 assert(html.includes(ANTIBES.previewPath));
 assert(html.includes(ANTIBES.nft));
});
