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
export function archiveFloor(m,room){
 // Solid stone envelope at the same collision margins; hand-authored mesh
 // provides the original curved vault, columns, bookcases and chandeliers.
 const stone=materialColor([.73,.65,.51],'limestone'),ivory=materialColor([.81,.74,.62],'marble'),gold=materialColor([.76,.53,.26],'metal');
 m.box(0,-.17,0,room.width,.17,room.depth,stone);
 for(let x=-7;x<8;x++)for(let z=-11;z<12;z++){
  const c=materialColor([(x+z)%3===0?.73:.68,.63,.54],'marble');
  const X=x+.5,Z=z+.5;m.quad([X-.493,.002,Z-.493],[X-.493,.002,Z+.493],[X+.493,.002,Z+.493],[X+.493,.002,Z-.493],c);
 }
}
export function archiveWalls(m,room){
 const stone=materialColor([.73,.65,.51],'limestone'),ivory=materialColor([.81,.74,.62],'marble'),gold=materialColor([.76,.53,.26],'metal');
 for(const side of [-1,1]){
  m.box(side*7.05,0,0,.24,5.25,room.depth,stone);
  m.box(side*6.95,.07,0,.18,.23,room.depth,ivory);
  m.box(side*6.95,4.87,0,.18,.19,room.depth,gold);
 }
 m.box(0,0,-room.depth/2,room.width,5.10,.18,stone);
}
// Game-only closure of the authored camera cutaway. The original artwork and
// collision/door model are unchanged. Keep the deliberate overview cutaway,
// but render this front envelope for both inside renderers.
export function archiveFrontVisible(room,eye,{wide=false,stair=false,inspection=false}={}){
 return !!room?.archiveScene&&!wide&&!stair&&!inspection&&eye?.length===3&&eye.every(Number.isFinite)&&
  Math.abs(eye[0])<room.width/2-.17&&Math.abs(eye[2])<room.depth/2-.17&&eye[1]>0&&eye[1]<room.height-.17;
}
export function archiveFrontClosure(m,room){
 // V1 room is exactly 16 x 24 m. Do not invent a wall for another floor/portal.
 const portal=room?.portals?.[0];
 if(!room?.archiveScene||room.width!==16||room.depth!==24||room.portals?.length!==1||
    portal?.to!=='hall'||portal.side||portal.x!==0)return false;
 const stone=materialColor([.73,.65,.51],'limestone'),ivory=materialColor([.81,.74,.62],'marble');
 const end=room.depth/2,back=end+.18,edge=7.17,opening=1.12,head=3.12,spring=5.258;
 // Solid bays start AT the room boundary, not inside the player's capsule.
 // Match the inside jamb edges and header from the existing portal frame.
 // Explicit outward-facing winding: Three's portal material is FrontSide.
 // The legacy mesh.box has inward winding and would vanish from the room.
 const bay=(x0,x1,y0,y1)=>{
  const a=[x0,y0,end],b=[x1,y0,end],c=[x1,y1,end],d=[x0,y1,end];
  const A=[x0,y0,back],B=[x1,y0,back],C=[x1,y1,back],D=[x0,y1,back];
  m.quad(a,d,c,b,stone);m.quad(A,B,C,D,stone);
  m.quad(a,A,D,d,stone);m.quad(b,c,C,B,stone);
  m.quad(a,b,B,A,stone);m.quad(d,D,C,c,stone);
 };
 bay(-edge,-opening,0,head);bay(opening,edge,0,head);bay(-edge,edge,head,spring);
 // Extend the original V1 vault's actual segmented front profile (metres,
 // measured at z=10.875 in archiveMeshGroups, not a guessed ellipse).
 const half=[[0,10.28],[.373,10.272],[.745,10.247],[1.114,10.205],[1.48,10.147],
  [1.841,10.072],[2.196,9.981],[2.545,9.875],[2.885,9.753],[3.217,9.616],
  [3.538,9.465],[3.848,9.299],[4.146,9.119],[4.431,8.927],[4.702,8.722],
  [4.959,8.505],[5.199,8.277],[5.423,8.039],[5.631,7.79],[5.82,7.533],
  [5.991,7.268],[6.144,6.996],[6.277,6.717],[6.39,6.433],[6.483,6.144],
  [6.556,5.851],[6.608,5.556],[6.64,5.258]];
 const arc=[...half.slice(1).reverse().map(([x,y])=>[-x,y]),...half];
 for(let i=1;i<arc.length;i++){
  const [a,ay]=arc[i-1],[b,by]=arc[i];
  // Face toward the interior; the end triangles taper to the spring line.
  if(i===1)m.tri([a,spring,end],[b,by,end],[b,spring,end],stone);
  else if(i===arc.length-1)m.tri([a,spring,end],[a,ay,end],[b,spring,end],stone);
  else m.quad([a,spring,end],[a,ay,end],[b,by,end],[b,spring,end],stone);
  // A 15 mm overlap into the original end prevents a sky-coloured seam.
  m.quad([a,ay-.015,10.86],[b,by-.015,10.86],[b,by-.015,end+.001],[a,ay-.015,end+.001],ivory);
 }
 for(const side of [-1,1]){
  const a=Math.min(side*6.64,side*edge),b=Math.max(side*6.64,side*edge);
  m.quad([a,5.25,10.86],[b,5.25,10.86],[b,5.25,end+.001],[a,5.25,end+.001],ivory);
 }
 return true;
}
export function archiveEnvelope(m,room){archiveFloor(m,room);archiveWalls(m,room);}
export function archiveArchitecture(m,room){archiveEnvelope(m,room);appendPart(m,'architecture');}
export function archiveObject(m,object){
 const part=({'archive-manuscript':'manuscript','archive-armillary':'armillary','archive-ceramic':'ceramic'})[object?.kind];
 if(!part)return false;
 appendPart(m,part);return true;
}
