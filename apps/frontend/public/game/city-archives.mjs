// Meshes reconstructed directly from the original xArtists DAILY Blender scene.
// Millimetre coordinates and signed normals, fixed version, no external loading.
import {archiveMeshGroups,archiveMeshCounts} from './city-archives-pack.mjs';
import {materialColor} from './city-luxury.mjs';
const decoded=new Map();
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function unpack(group){
 if(decoded.has(group))return decoded.get(group);
 const P=bytes(group.positions),N=bytes(group.normals),I=bytes(group.indices);
 if(P.byteLength!==group.vertices*6||N.byteLength!==group.vertices*3||I.byteLength!==group.triangles*6)throw Error('Archive mesh length mismatch');
 const p=new Int16Array(P.buffer),n=new Int8Array(N.buffer),indices=new Uint16Array(I.buffer);
 const result={p,n,indices};decoded.set(group,result);return result;
}
export {archiveMeshCounts};
function appendPart(m,part){
 for(const g of archiveMeshGroups){
  if(g.part!==part)continue;
  const {p,n,indices}=unpack(g),color=materialColor(g.color,g.tag==='ceramic'?'marble':g.tag);
  const start=m.p.length, normals=new Float32Array(indices.length*3);
  const point=index=>{if(index>=g.vertices)throw Error('Archive mesh index');return [p[index*3]/1000,p[index*3+1]/1000,p[index*3+2]/1000]};
  for(let i=0;i<indices.length;i+=3){
   m.tri(point(indices[i]),point(indices[i+1]),point(indices[i+2]),color);
   for(let j=0;j<3;j++){const k=indices[i+j]*3;normals[(i+j)*3]=n[k]/127;normals[(i+j)*3+1]=n[k+1]/127;normals[(i+j)*3+2]=n[k+2]/127}
  }
  (m.normalOverrides??=[]).push({start,normals});
 }
}
export function archiveArchitecture(m,room){
 // Solid stone envelope at the same collision margins; hand-authored mesh
 // provides the original curved vault, columns, bookcases and chandeliers.
 const stone=materialColor([.73,.65,.51],'limestone'),ivory=materialColor([.81,.74,.62],'marble'),gold=materialColor([.76,.53,.26],'metal');
 m.box(0,-.17,0,room.width,.17,room.depth,stone);
 for(let x=-7;x<8;x++)for(let z=-11;z<12;z++){
  const c=materialColor([(x+z)%3===0?.73:.68,.63,.54],'marble');
  const X=x+.5,Z=z+.5;m.quad([X-.493,.002,Z-.493],[X-.493,.002,Z+.493],[X+.493,.002,Z+.493],[X+.493,.002,Z-.493],c);
 }
 for(const side of [-1,1]){
  m.box(side*7.05,0,0,.24,5.25,room.depth,stone);
  m.box(side*6.95,.07,0,.18,.23,room.depth,ivory);
  m.box(side*6.95,4.87,0,.18,.19,room.depth,gold);
 }
 m.box(0,0,-room.depth/2,room.width,5.10,.18,stone);
 appendPart(m,'architecture');
}
export function archiveObject(m,object){
 const part=({'archive-manuscript':'manuscript','archive-armillary':'armillary','archive-ceramic':'ceramic'})[object?.kind];
 if(!part)return false;
 appendPart(m,part);return true;
}
