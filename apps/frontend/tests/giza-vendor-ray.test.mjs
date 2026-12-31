import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mountGizaVendor} from '../public/game/heritage/giza/vendor-adapter.mjs';
import {firstVendorTarget,PRODUCT_IDS,createLocalSelection,trustedTap,educationRayBlocked} from '../public/game/heritage/giza/vendor-ray.mjs';
import {vendorRayCopy} from '../public/game/heritage/giza/vendor-ray-copy.mjs';
import {readFileSync} from 'node:fs';
import {triangleGround} from '../public/game/heritage/giza/giza-ground.mjs';
const terrain=JSON.parse(readFileSync(new URL('../public/game/heritage/giza/terrain.json',import.meta.url))).terrain;
const world=new THREE.Scene(),ground=(x,z)=>triangleGround(terrain,x,z),collisions=[];
const vendor=mountGizaVendor({scene:world,ground,collisions,mobile:true,verifiedPlayablePortals:['giza']});
const actorPos=vendor.rendered.actorPosition,eye=1.72;
const membership=vendor.rendered.group.children.flatMap(m=>m.userData.vendorProductId?[m.userData.vendorProductId]:[]);
function checkTarget(origin,target){const ray=new THREE.Raycaster(origin,target.clone().sub(origin).normalize());world.updateMatrixWorld(true);const hits=ray.intersectObjects(world.children,true);return {target:firstVendorTarget(hits,{root:vendor.rendered.group,enabled:true}),ray,hits};}
function scanProduct(id){
 const meshes=vendor.rendered.group.children.filter(m=>m.userData.vendorProductId===id);
 for(const mesh of meshes){const geom=mesh.geometry,positions=geom.attributes.position;const sample=new THREE.Vector3();
  for(let i=0;i<positions.count;i+=Math.max(3,Math.floor(positions.count/75/3)*3)){sample.fromBufferAttribute(positions,i);mesh.localToWorld(sample);
   for(const ox of [-2,-1.5,-1,-.5,.5])for(const oz of [-1.4,-.7,0,.7,1.4]){
    const x=actorPos.x+ox,z=actorPos.z+oz,pos=new THREE.Vector3(x,ground(x,z)+eye,z);
    const state={site:'giza',walking:true,ascent:false,position:pos};if(!vendor.visits.status(state).available)continue;
    const r=checkTarget(pos,sample);if(r.target?.item===id)return {...r,origin:pos,point:sample.clone(),state};
   }
  }
 }
 return null;
}
test('real stand mounted with exact published anchor, collision and distinct product mesh metadata',()=>{assert.ok(vendor.active);assert.equal(vendor.vendor.id,'giza-atelier-fictif');assert.deepEqual(collisions,[vendor.rendered.collision]);assert.deepEqual([...new Set(membership)].sort(),[...PRODUCT_IDS].sort());assert.ok(vendor.rendered.metrics.drawCalls<=22);});
for(const id of PRODUCT_IDS)test('actual Three.js ray first visible hit and occluder rejection '+id,()=>{const r=scanProduct(id);assert.ok(r,'no reachable point on '+id);assert.ok(vendor.visits.begin(r.state).ok);assert.equal(vendor.visits.examine(r.state,id).ok,true);assert.equal(vendor.visits.status(r.state).saleEnabled,false);
 const blocker=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),new THREE.MeshBasicMaterial());blocker.position.copy(r.origin.clone().lerp(r.point,.32));world.add(blocker);
 assert.equal(checkTarget(r.origin,r.point).target,null);blocker.visible=false;assert.equal(checkTarget(r.origin,r.point).target.item,id);blocker.removeFromParent();blocker.geometry.dispose();blocker.material.dispose();
 assert.equal(firstVendorTarget(r.hits,{root:vendor.rendered.group,enabled:true,maxDistance:.1}),null);
 assert.equal(firstVendorTarget(r.hits,{root:vendor.rendered.group,enabled:false}),null);
 vendor.visits.close();
});
test('proximity, vertical, flight/disabled and portal fail closed',()=>{assert.equal(vendor.visits.begin({site:'giza',walking:true,ascent:false,position:{x:actorPos.x+50,y:eye,z:actorPos.z}}).ok,false);assert.equal(vendor.visits.begin({site:'giza',walking:false,ascent:false,position:{...actorPos,y:actorPos.y+eye}}).ok,false);assert.equal(vendor.visits.begin({site:'giza',walking:true,ascent:true,position:{...actorPos,y:actorPos.y+eye}}).ok,false);assert.equal(vendor.visits.begin({site:'giza',walking:true,ascent:false,position:{...actorPos,y:actorPos.y+eye+6}}).ok,false);assert.equal(mountGizaVendor({scene:new THREE.Scene(),ground,collisions:[],verifiedPlayablePortals:[]}).active,false);});
test('trusted gesture, all locale labels, selection purely local and no credit',()=>{const start={id:1,x:4,y:3},end={isTrusted:true,pointerId:1,clientX:5,clientY:5};assert.equal(trustedTap(start,end,false),true);assert.equal(trustedTap(start,{...end,isTrusted:false},false),false);assert.equal(trustedTap(start,end,true),false);assert.equal(trustedTap(start,{...end,clientX:20},false),false);const copyLang=['fr','en','es','de','ru','uk','zh','ar'];for(const lang of copyLang)assert.equal(Object.keys(vendorRayCopy(lang)).length,5);const q=createLocalSelection();assert.equal(q.retain(),false);assert.equal(q.inspect('unknown'),false);assert.ok(q.inspect(PRODUCT_IDS[0]));assert.ok(q.retain());assert.equal(q.snapshot().saleEnabled,false);assert.equal(q.snapshot().missionCredit,false);assert.deepEqual(q.snapshot().retained,[PRODUCT_IDS[0]]);q.clear();assert.deepEqual(q.snapshot().retained,[]);});
test('education keeps closest terrain/monument semantics and actual stand occlusion',()=>{const r=scanProduct('stone-study');assert.ok(r);const planet=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial());const dir=r.point.clone().sub(r.origin).normalize();planet.userData.educationId='khufu';planet.position.copy(r.point.clone().addScaledVector(dir,2));world.add(planet);world.updateMatrixWorld(true);const ray=new THREE.Raycaster(r.origin,dir),base=ray.intersectObject(planet,false)[0];assert.ok(base);const vendorHits=ray.intersectObject(vendor.rendered.group,true);assert.ok(educationRayBlocked(base,vendorHits));planet.position.copy(r.origin.clone().addScaledVector(dir,.3));world.updateMatrixWorld(true);const near=ray.intersectObject(planet,false)[0];assert.ok(near);assert.equal(educationRayBlocked(near,vendorHits),false);planet.removeFromParent();planet.geometry.dispose();planet.material.dispose()});
test('vendor cleanup removes collision and rendered group',()=>{vendor.dispose();assert.equal(collisions.length,0);assert.equal(vendor.rendered.group.parent,null)});
