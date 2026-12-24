import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
import {innerDoorFrame,innerDoorStep,innerDoorArrival} from '../public/game/city-inner-doors.mjs';
import {archiveFrontClosure,archiveFrontVisible} from '../public/game/city-archives.mjs';
import {archivePbrEligible,archiveMeshFrame} from '../public/game/city-archives-pbr-bridge.mjs';
import {faceNormals} from '../public/game/city-visuals.mjs';
import {archiveMeshGroups} from '../public/game/city-archives-pack.mjs';
const a=buildings.find(b=>b.id==='academy'),room=roomFor(a,'upper');
const mesh=()=>({p:[],c:[],tri(a,b,c,color){this.p.push(...a,...b,...c);this.c.push(...color,...color,...color);assert.equal(color.material[0]===16||color.material[0]===2,true)},quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}});
const m=mesh();assert.equal(archiveFrontClosure(m,room),true);
const {positions,normals,colors}=archiveMeshFrame(m,faceNormals);
// FrontSide Möller–Trumbore: reproduce THREE front-face culling, not a box oracle.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function ray(origin,dir){
 let nearest=Infinity;
 for(let i=0;i<positions.length;i+=9){
  const A=Array.from(positions.subarray(i,i+3)),B=Array.from(positions.subarray(i+3,i+6)),C=Array.from(positions.subarray(i+6,i+9));
  const E=sub(B,A),F=sub(C,A),p=cross(dir,F),det=dot(E,p);
  if(det<1e-8)continue;
  const T=sub(origin,A),u=dot(T,p)/det;if(u< -1e-6||u>1+1e-6)continue;
  const q=cross(T,E),v=dot(dir,q)/det;if(v< -1e-6||u+v>1+1e-6)continue;
  const t=dot(F,q)/det;if(t>0)nearest=Math.min(nearest,t);
 }
 return nearest;
}
test('real front-side triangles seal side bays and lintel without intersecting portal',()=>{
 assert.equal(positions.length,normals.length);assert.equal(positions.length,colors.length);
 assert(positions.every(Number.isFinite)&&normals.every(Number.isFinite));
 assert(positions.length/9<=270);
 for(const x of [-6.9,-4,-1.13,1.13,4,6.9])for(const y of [.05,1.6,2.9,3.2,5.1]){
  assert(Math.abs(ray([x,y,9],[0,0,1])-3)<.0001,JSON.stringify({x,y}));
 }
 for(const x of [-1.10,-.58,0,.58,1.10])for(const y of [.05,1.3,1.72,3.1]){
  assert.equal(ray([x,y,9],[0,0,1]),Infinity,'open portal '+x+','+y);
 }
 for(const x of [-5,-3,0,3,5])for(const y of [5.4,6.0,7.0]){
  assert(Math.abs(ray([x,y,9],[0,0,1])-3)<.0001,'upper head '+x+','+y);
 }
});
test('vault return covers exact authored front profile',()=>{
 let vertices=0;
 const source=archiveMeshGroups.find(g=>g.part==='architecture'&&g.material==='Weathered ivory limestone');
 const bytes=Buffer.from(source.positions,'base64');
 const unique=new Set();
 for(let i=0;i<bytes.length;i+=6){
  const x=bytes.readInt16LE(i)/1000,y=bytes.readInt16LE(i+2)/1000,z=bytes.readInt16LE(i+4)/1000;
  if(z!==10.875||y<5.258||Math.abs(x)>6.64)continue;
  const key=x+','+y;if(unique.has(key))continue;unique.add(key);
  const t=ray([x,3.2,11.4],[0,1,0]);
  assert(Number.isFinite(t),'open roof '+key);assert(Math.abs(3.2+t-y+.015)<(Math.abs(x)===6.64?.009:.002),'profile mismatch '+key);vertices++;
 }
 assert.equal(vertices,55);
 for(const x of [-7,-6.8,6.8,7])assert(Math.abs(ray([x,2,11.5],[0,1,0])-3.25)<.0001);
});
test('portal stays traversable at existing crossing edge, no added colliders or state',()=>{
 const p=room.portals[0],f=innerDoorFrame(room,p);
 assert.equal(f.z,11.84);assert.equal(f.x,0);
 for(const x of [-.58,-.3,0,.3,.58]){
  const from={x,z:10.9},to={x,z:11.3};
  assert(!insideBlocked(room,from.x,from.z));assert(!insideBlocked(room,to.x,to.z));
  const open=innerDoorStep(room,p,from,to,1),closed=innerDoorStep(room,p,from,to,0);
  assert(open.crosses);assert(!closed.crosses);assert(innerDoorArrival(a,room,p,open.offset));
 }
 const before=JSON.stringify(room);archiveFrontClosure(mesh(),room);assert.equal(JSON.stringify(room),before);
 assert(!archiveFrontClosure(mesh(),roomFor(a,'hall')));
});
test('front closure only renders from inside, preserves intentional cutaway and PBR eligibility',()=>{
 const eye=[0,1.7,8],flags={archive:true,cameraInside:true};
 assert(archiveFrontVisible(room,eye));assert(archivePbrEligible(flags));
 assert(!archiveFrontVisible(room,[0,1.7,12.2]));assert(!archiveFrontVisible(room,[0,11,0]));
 for(const flag of ['wide','stair','inspection'])assert(!archiveFrontVisible(room,eye,{[flag]:true}));
 assert(!archiveFrontVisible(roomFor(a,'hall'),eye));
 const runtime=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert(runtime.includes('archiveWalls(portals,room);archiveFrontClosure(portals,room);'));
 assert(runtime.includes('if(archiveFront)archiveFrontClosure(ceiling,room);'));
});
