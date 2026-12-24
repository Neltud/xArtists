import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings} from '../public/game/city-map.mjs';
import {insideBlocked} from '../public/game/city-life.mjs';
import {signatureBuilding,exportSignatureBuilding,signatureFamilies} from '../public/game/city-signature.mjs';
import {signatureAvatarGeometry,exportSignatureAvatar,signatureJoints,rigPose,skinSignatureAvatar} from '../public/game/city-signature-rig.mjs';
import {stairPlan,stairMove,stairWalkable,stairHeight,stairLanding,stairLocal,stairWorld,stairEntryAllowed,roomOffset,addStairGeometry,appendTranslatedMesh} from '../public/game/city-signature-stairs.mjs';
function readGLB(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u=x=>d.getUint32(x,true),jsonEnd=20+u(12);
 assert.equal(u(0),0x46546c67);assert.equal(u(4),2);assert.equal(u(8),bytes.length);assert.equal(u(16),0x4e4f534a);assert.equal(u(jsonEnd+4),0x004e4942);assert.equal(jsonEnd+8+u(jsonEnd),bytes.length);
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,jsonEnd)));
 assert.equal(j.asset.version,'2.0');assert.equal(j.buffers.length,1);assert.equal(j.buffers[0].byteLength,u(jsonEnd));assert(!j.buffers[0].uri);
 for(const a of j.accessors){const v=j.bufferViews[a.bufferView],components={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type],width=a.componentType===5126?4:2;assert(v.byteOffset%4===0);assert.equal(v.byteLength,a.count*components*width);assert(v.byteOffset+v.byteLength<=u(jsonEnd))}
 return j;
}
test('all 48 architecture GLBs are self-contained multi-material models, within original bounds and triangle budget',()=>{
 let total=0;assert.equal(Object.keys(signatureFamilies).length,6);
 for(const b of buildings){
  const g=signatureBuilding(b),bytes=exportSignatureBuilding(b),j=readGLB(bytes),primitives=j.meshes[0].primitives;
  assert(primitives.length>=3);assert.equal(j.materials.length,6);assert(j.materials.some(m=>m.pbrMetallicRoughness.metallicFactor>.7));assert(j.materials.some(m=>m.pbrMetallicRoughness.roughnessFactor<.2));
  let n=0;for(const p of g.parts){n+=p.i.length/3;assert.equal(p.p.length,p.n.length);assert(p.i.every(i=>i<p.p.length/3));for(let i=0;i<p.p.length;i+=3){assert(Math.abs(p.p[i])<=b.w/2+.001&&p.p[i+1]>=0&&p.p[i+1]<=b.height+.001&&Math.abs(p.p[i+2])<=b.depth/2+.001);assert(Math.abs(Math.hypot(...p.n.slice(i,i+3))-1)<1e-5)}}
  assert(n<=2500);total+=n;assert(bytes.length<180000);
 }assert.equal(buildings.length,48);// 74.5k-triangle ceiling: +348 triangles for real metropolitan stadium perimeter.
 assert(total<74500);
});
test('17-joint weighted skin has three normalized animation clips, 60 finite CPU poses and no invalid indices',()=>{
 const g=signatureAvatarGeometry(),j=readGLB(exportSignatureAvatar());
 assert.equal(signatureJoints.length,17);assert.equal(j.skins[0].joints.length,17);assert.equal(j.nodes.filter(n=>n.skin===0).length,1);assert.deepEqual(j.animations.map(a=>a.name),['Idle','Walk','Run']);
 assert.equal(j.accessors[j.skins[0].inverseBindMatrices].count,17);
 const attrs=j.meshes[0].primitives[0].attributes;assert.equal(j.accessors[attrs.JOINTS_0].count,g.p.length/3);assert.equal(j.accessors[attrs.WEIGHTS_0].count,g.p.length/3);
 for(let i=0;i<g.j.length;i+=4){assert(g.j[i]<17&&g.j[i+1]<17);assert(Math.abs(g.w[i]+g.w[i+1]-1)<1e-6);assert(g.w[i]>=0&&g.w[i+1]>=0)}
 for(const speed of [0,.45,1])for(let i=0;i<20;i++){const pose=rigPose(i/10,speed);assert(pose.rotation.every(q=>Math.abs(Math.hypot(...q)-1)<1e-6));const skin=skinSignatureAvatar(g,pose);assert(skin.p.every(Number.isFinite));assert(skin.n.every(Number.isFinite));for(let k=0;k<skin.n.length;k+=3){assert(Math.abs(Math.hypot(...skin.n.subarray(k,k+3))-1)<1e-5);assert(skin.p[k+1]>-.2&&skin.p[k+1]<2.1)}}
 assert(g.p.length/9<2000);assert(j.animations.every(a=>a.channels.length===18));
});
test('museum staircase is physically traversable both ways, rebasing preserves world coordinates',()=>{
 const b=buildings.find(b=>b.id==='museum'),p=stairPlan(b),[low,high]=p.vestibules,z=p.front+1.775;
 assert.equal(p.steps,28);assert.equal(p.rise,4.8);assert.equal(stairPlan(buildings.find(b=>b.id==='studio')),null);
 const walk=[{x:low.x,z:low.z},{x:low.x,z},{x:high.x,z},{x:high.x,z:high.z}];
 for(const points of [walk,[...walk].reverse()]){
  let cursor={...points[0]},last=stairHeight(p,cursor.x),count=0;
  for(let i=1;i<points.length;i++){const from=points[i-1],to=points[i],n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.06);
   for(let j=0;j<n;j++){cursor=stairMove(p,cursor,(to.x-from.x)/n,(to.z-from.z)/n);assert(stairWalkable(p,cursor.x,cursor.z));const y=stairHeight(p,cursor.x);assert(Math.abs(y-last)<=p.rise/p.steps+1e-6);last=y;count++}
   assert(Math.hypot(cursor.x-to.x,cursor.z-to.z)<.02);
  }assert(count>=Math.ceil((Math.abs(high.x-low.x)+Math.abs(z-low.z)+Math.abs(z-high.z))/.06));
 }
 for(const v of p.vestibules){const local=stairLocal(p,v.zone,v),room=v.zone==='hall'?p.hall:p.upper;assert(!insideBlocked(room,local.x,local.z));assert(stairEntryAllowed(p,v.zone,local));assert.equal(stairLanding(p,v),v.zone);const world=stairWorld(p,v.zone,local);assert.equal(world.x,v.x);assert.equal(world.z,v.z);assert.equal(world.y,roomOffset(p,v.zone)[1])}
 assert(!stairWalkable(p,(p.start+p.end)/2,p.front-2));
 assert(!stairWalkable(p,NaN,0));assert(!stairEntryAllowed(p,'hall',{x:0,z:0}));
 const from={x:p.start+.3,z};assert.deepEqual(stairMove(p,from,0,50),from);
 let boxes=0;addStairGeometry({box(...a){assert(a.slice(0,6).every(Number.isFinite));assert(a[3]>0&&a[4]>0&&a[5]>0);boxes++}},p);assert(boxes>100&&boxes<200);
 const src={p:[0,0,0,1,0,0,0,1,0],c:Array(9).fill(.5),mat:[2,.2,0],normalOverrides:[{start:0,normals:new Float32Array(9)}]},dst={p:[],c:[],mat:[]};
 appendTranslatedMesh(dst,src,roomOffset(p,'upper'));assert.equal(dst.p.length,dst.mat.length);assert.deepEqual(dst.p.slice(0,3),roomOffset(p,'upper'));assert.equal(dst.normalOverrides[0].start,0);
});

test('facade languages differ by use; geometry stays deterministic and within the old mobile budget',async()=>{
 const {facadeIdentity,appendSignatureBuilding}=await import('../public/game/city-signature.mjs');
 const langs=new Set(buildings.map(b=>facadeIdentity(b).id));assert.equal(langs.size,12);
 const ids=['museum','studio','lia','hatom','maison','nft-factory','analytics','daily'];
 const palettes=ids.map(id=>facadeIdentity(buildings.find(b=>b.id===id)));
 assert.equal(new Set(palettes.map(p=>JSON.stringify(p.stone))).size,ids.length);
 let total=0;
 for(const b of buildings){
  const aa=exportSignatureBuilding(b),bb=exportSignatureBuilding(b);
  assert.deepEqual(aa,bb);
  const g=signatureBuilding(b),m={p:[],tri(a,b,c){this.p.push(...a,...b,...c)}};
  assert.equal(appendSignatureBuilding(m,b),g.parts.reduce((n,p)=>n+p.i.length/3,0));
  total+=m.p.length/9;
 }// 74.5k-triangle ceiling: +348 triangles for real metropolitan stadium perimeter.
 assert(total<74500);
});

test('podium order has load path to actual wall, columns touch the lintel without occupying entrance',async()=>{
 const {podiumSupportPlan}=await import('../public/game/city-signature.mjs');
 let count=0;
 for(const b of buildings){
  const p=podiumSupportPlan(b);if(!p)continue;count++;
  assert(Math.abs(p.capY+p.capHeight-p.beamY)<1e-8);
  assert(p.beamY>=3.2&&p.beamY+p.beamHeight<=3.39+.001);
  assert(p.beamZ-p.beamDepth/2<p.wall && p.beamZ+p.beamDepth/2>p.front);
  assert(p.beamZ+p.beamDepth/2<=b.depth/2+.001);
  assert(p.beamSpan<=b.w);
  const g=signatureBuilding(b);
  // Actual masonry/metal triangles at the lintel plane, not only a specification.
  const beamVertices=g.parts[2].p.filter((_,i)=>i%3===1&&Math.abs(g.parts[2].p[i]-p.beamY)<1e-6);
  assert(beamVertices.length>=8);
 }
 assert(count>=30);
});

test('pitched and sawtooth roofs are inside the actual upper support mass',async()=>{
 const {pitchedRoofSupport,roofStyle}=await import('../public/game/city-signature.mjs');
 let count=0;
 for(const b of buildings){const p=pitchedRoofSupport(b);if(!p)continue;count++;
  assert.equal(p.kind,roofStyle(b.shape));
  const wing=['villa','atelier','factory','press','billboard'].includes(b.shape);
  const W=b.w*(wing?.275:.36),D=b.depth*(wing?.45:.37),chamfer=b.w*(wing?.075:.055);
  assert(p.halfW<W&&p.halfD<D);
  // All four corner insets jointly clear chamfered supporting top.
  assert(W-p.halfW+D-p.halfD>=chamfer-1e-8);
  assert(Math.abs(p.x)+p.halfW<=b.w/2&&Math.abs(p.z)+p.halfD<=b.depth/2);
 }
 assert(count>=8);
});
