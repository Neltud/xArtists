import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {shoppingSites,shoppingRoom} from '../public/game/city-shopping.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {roomFor} from '../public/game/city-rooms.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {premiumRoomValid,focusAction,firstVisibleTarget,performEditorial,cameraPose,PREMIUM_ENTRY_VIEW} from '../public/game/premium-bookshop/visit-contract.mjs';
import {buildPremiumBookshop,PREMIUM_BOOKSHOP_ASSETS,PREMIUM_BOOKSHOP_MODEL_FILES,PREMIUM_BOOKSHOP_ASSET_MANIFEST} from '../public/game/premium-bookshop/scene.mjs';
import {newBookshopState,BOOKSHOP_FOREGROUND_FIXTURES} from '../public/game/city-bookshop-pilot.mjs';
const room=shoppingRoom(shoppingSites.find(s=>s.id==='book-hall'),roomFor(buildings.find(b=>b.id==='editions'),'hall'));
const station=stationPoints(room),p=(x,z)=>({x,z}),route=[room.entry,p(0,1.35),p(-3,1.35),p(0,1.35),p(0,station[2].z),station[2],p(0,station[2].z),p(0,station[0].z),station[0],p(0,station[0].z),p(0,station[1].z),station[1],p(0,station[1].z),p(0,station[2].z),station[2],p(0,station[2].z),p(0,0),room.terminal,p(0,0),room.exit];
const assetsURL=new URL('../public/game/premium-bookshop/premium-bookshop-assets/',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
function exactAssets(){const textures=new Map(PREMIUM_BOOKSHOP_ASSETS.map(k=>[k,new THREE.Texture()]));Object.defineProperty(textures,'modelPayloads',{value:new Map(PREMIUM_BOOKSHOP_MODEL_FILES.map(k=>{const b=readFileSync(new URL(k,assetsURL));return [k,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)];}))});return textures;}
test('V6 eight fixtures are exact authority including new props, whole authentic approach and exit route remains clear',()=>{
 assert(premiumRoomValid(room));assert.equal(room.fixtures.length,8);for(const q of BOOKSHOP_FOREGROUND_FIXTURES)assert(insideBlocked(room,q.x,q.z));
 let n=0;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],k=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.1);for(let j=0;j<=k;j++){const t=j/k;n++;assert(!insideBlocked(room,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.55),`collision segment ${i} sample ${j}`);}}
 assert.equal(n,535);const wrong={...room,fixtures:room.fixtures.map(f=>f.kind==='premium-lounge-chair'?{...f,w:.9}:f)};assert(!premiumRoomValid(wrong));assert(!focusAction(wrong,p(-3,1.35),'resident',{x:-4.2,z:.6}));
 assert.equal(focusAction(room,p(-3,1.35),'resident',{x:-4.2,z:.6})?.type,'resident');
});
test('V6 exact rights/source bytes, actual static mesh bounds and genuine object rays; no model/texture placeholder claimed',()=>{
 assert.equal(Object.keys(PREMIUM_BOOKSHOP_ASSET_MANIFEST).length,46);for(const [k,[hash,size]] of Object.entries(PREMIUM_BOOKSHOP_ASSET_MANIFEST)){const b=readFileSync(new URL(k,assetsURL));assert.equal(b.length,size,k);assert.equal(sha(b),hash,k);}
 const rights=JSON.parse(readFileSync(new URL('asset-provenance.json',assetsURL)));assert.equal(rights.length,46);for(const row of rights){assert.equal(row.derivedSHA256,PREMIUM_BOOKSHOP_ASSET_MANIFEST[row.derivedFile][0]);assert.ok(['CC0','Original project design','CC0 derived material'].includes(row.license));if(row.license==='CC0 derived material')assert.ok(row.source); }
 const assets=exactAssets(),m=buildPremiumBookshop({THREE,room,assets,quality:'mobile'});
 try{
  assert.equal(m.info.modelProof[0].triangles,8916);assert.equal(m.info.modelProof[1].triangles,31042);
  for(const q of BOOKSHOP_FOREGROUND_FIXTURES){const g=m.obstacleGroups.get(q.kind).group,b=new THREE.Box3().setFromObject(g);assert(b.min.x>=q.x-q.w/2-.002&&b.max.x<=q.x+q.w/2+.002&&b.min.z>=q.z-q.d/2-.002&&b.max.z<=q.z+q.d/2+.002&&b.max.y<=q.h+.002);}
  const ray=new THREE.Raycaster();let s=newBookshopState();for(const index of [2,0,1,2]){const at=station[index],kind=room.objects[index].kind,o=m.targets.get(kind),eye=new THREE.Vector3(at.x,1.65,at.z),to=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());ray.set(eye,to.sub(eye).normalize());const hits=ray.intersectObject(m.scene,true).filter(h=>h.object.isMesh);assert.equal(firstVisibleTarget(m.targets,hits),kind);const a=focusAction(room,at,kind),r=performEditorial(room,at,a,s,'fr');assert(r);s=r.state;}assert(s.solved);
  const pose=cameraPose({player:room.entry,...PREMIUM_ENTRY_VIEW,aspect:390/844});assert.equal(pose.fov,96);assert.equal(pose.eye[1],1.65);
  const eyes=new THREE.Vector3(room.terminal.x,1.55,room.terminal.z);ray.set(eyes,new THREE.Vector3(1,0,0));assert.equal(firstVisibleTarget(m.targets,ray.intersectObject(m.scene,true).filter(h=>h.object.isMesh)),'terminal');
 }finally{m.dispose();}assert.equal(assets.modelPayloads.size,0);
});
