import * as THREE from 'three';
import {chooseTerrainPatch,coarseIndexCapacity,writeCoarseIndices,coarseVertexData,buildTerrainDetail,blendBoundaryNormals} from './terrain-detail-lod.mjs';
// Exactly two bounded meshes, only one dynamic 60 m patch. Coarse vertex
// buffers and full-capacity index live once; draw range excludes covered cells;
// updating reuses the coarse index and atomically replaces/disposes detail.
export function createTerrainLOD({t,scene,material}){const data=coarseVertexData(t),capacity=coarseIndexCapacity(t),Index=t.nx*t.nz<=65536?Uint16Array:Uint32Array,coarseIndex=new Index(capacity),geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(data.positions,3));geo.setAttribute('uv',new THREE.BufferAttribute(data.uv,2));geo.setAttribute('color',new THREE.BufferAttribute(data.colors,3));
 writeCoarseIndices(t,null,coarseIndex);const index=new THREE.BufferAttribute(coarseIndex,1);index.setUsage(THREE.DynamicDrawUsage);geo.setIndex(index);geo.setDrawRange(0,capacity);geo.computeVertexNormals();geo.computeBoundingSphere();
 const coarseNormals=geo.getAttribute('normal').array,terrain=new THREE.Mesh(geo,material);terrain.receiveShadow=true;terrain.name='measured-coarse-terrain';scene.add(terrain);
 let current=null,mesh=null,updates=0,disposals=0,allocations=0;
 function update(camera){const wanted=chooseTerrainPatch(t,camera,current);if(wanted?.key===current?.key){current=wanted;return false;}
  let next=null;
  if(wanted){const d=buildTerrainDetail(t,wanted,data.colors),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.positions,3));g.setAttribute('uv',new THREE.BufferAttribute(d.uv,2));g.setAttribute('color',new THREE.BufferAttribute(d.colors,3));g.setIndex(new THREE.BufferAttribute(d.indices,1));g.computeVertexNormals();blendBoundaryNormals(t,wanted,g.getAttribute('normal').array,coarseNormals,d.nx,d.nz);g.computeBoundingSphere();next=new THREE.Mesh(g,material);next.name='measured-dense-near-ground';next.receiveShadow=true;}
  const count=writeCoarseIndices(t,wanted,coarseIndex);geo.setDrawRange(0,count);
  // Raycaster honors drawRange, no stale covered faces. Full-size index
  // allocation remains fixed. No object or material allocation per frame.
  index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true;
  if(mesh){scene.remove(mesh);mesh.geometry.dispose();disposals++;}
  if(next){scene.add(next);allocations++;}mesh=next;current=wanted;updates++;return true;
 }
 function snapshot(){return {key:current?.key||null,patch:current?{...current}:null,coarseTriangles:geo.drawRange.count/3,detailTriangles:mesh?mesh.geometry.index.count/3:0,patchVertices:mesh?mesh.geometry.getAttribute('position').count:0,updates,disposals,allocations};}
 return {terrain,get patchMesh(){return mesh},update,snapshot,dispose(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh=null;disposals++}scene.remove(terrain);geo.dispose();current=null}};
}
