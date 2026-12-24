import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {outdoorArtWalk,outdoorArtWorks,outdoorArtBlocked,outdoorArtNear} from '../public/game/city-outdoor-art.mjs';
import {addOutdoorArtWalk} from '../public/game/city-outdoor-art-geometry.mjs';
import {bounds,buildings,parcels,roads,blocked,blockedVehicle} from '../public/game/city-map.mjs';
import {findRoute,segmentClear} from '../public/game/city-motion.mjs';
test('three original artworks with unique identities and reachable cartels in a pedestrian park',()=>{
 assert.equal(outdoorArtWorks.length,3); assert.equal(new Set(outdoorArtWorks.map(w=>w.shape)).size,3);
 assert.equal(buildings.length,48);assert.equal(parcels.length,51);assert.equal(roads.length,12);
 const [x0,z0,x1,z1]=outdoorArtWalk.rect;
 assert(x0>bounds.minX&&x1<bounds.maxX&&z0>bounds.minZ&&z1<bounds.maxZ);
 for(const p of parcels){const q=p.rect;assert(x1<=q[0]||x0>=q[2]||z1<=q[1]||z0>=q[3],p.id)}
 for(const road of roads)for(let i=1;i<road.path.length;i++){
  const [a,b]=road.path[i-1],[c,d]=road.path[i],n=Math.ceil(Math.hypot(c-a,d-b)/.2);
  for(let j=0;j<=n;j++)assert(!outdoorArtBlocked(a+(c-a)*j/n,b+(d-b)*j/n,road.width/2,true),road.id);
 }
 for(const w of outdoorArtWorks){
  assert(w.source.includes('originale'));assert.equal(outdoorArtNear(w.door),w);
  assert(blocked(w.x,w.z));assert(!blocked(w.door.x,w.door.z));assert(blockedVehicle(w.door.x,w.door.z));
  const route=findRoute({x:0,z:0},w.door,false);assert(route.length>1,w.id);assert(route.every((p,i)=>!i||segmentClear(route[i-1],p,.75,false)));
 }
 for(let i=1;i<outdoorArtWorks.length;i++)assert(segmentClear(outdoorArtWorks[i-1].door,outdoorArtWorks[i].door,.75));
 assert.equal(outdoorArtNear({x:0,z:0}),null);
});
test('bounded static geometry remains within the park and solid sculpture footprints',()=>{
 let tris=0;const points=[];
 const add=(...p)=>{for(const t of p){assert(t.every(Number.isFinite));points.push(t)}};
 const m={quad(a,b,c,d){add(a,b,c,d);tris+=2},tri(a,b,c){add(a,b,c);tris++},box(x,y,z,w,h,d){assert(w>0&&h>0&&d>0);for(const X of [-1,1])for(const Z of [-1,1])add([x+X*w/2,y+h,z+Z*d/2]);tris+=10},prism(x,y,z,r,h,c,n=12,topR=r){assert(r>0&&h>0&&topR>0);for(let i=0;i<n;i++){const a=i*2*Math.PI/n;add([x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+topR*Math.cos(a),y+h,z+topR*Math.sin(a)])}tris+=3*n}};
 addOutdoorArtWalk(m);
 const [x0,z0,x1,z1]=outdoorArtWalk.rect;
 assert(tris>1000&&tris<3000,String(tris));
 for(const [x,y,z] of points){assert(x>=x0-.001&&x<=x1+.001&&z>=z0-.001&&z<=z1+.001&&y<4);if(y>.1)assert(outdoorArtBlocked(x,z),[x,y,z].join(','))}
});
test('cartel interaction is wired without wallet or commerce action and has an accessible route',()=>{
 const html=readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 for(const id of ['outdoorArtRoutes','outdoorArtDialog','outdoorArtTitle','outdoorArtDescription','outdoorArtObservation','outdoorArtSource','outdoorArtClose'])assert(html.includes('id="'+id+'"'),id);
 assert(js.includes('addOutdoorArtWalk(m)'));assert(js.includes('outdoorArtNear(player)'));assert(js.includes("if(!gl||!program){openOutdoorArt(work);return}"));assert(!js.includes("$('outdoorArtRoutes').hidden=show"));
});
