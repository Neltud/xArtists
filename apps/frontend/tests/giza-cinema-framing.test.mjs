import test from 'node:test';import assert from'node:assert/strict';import {readFileSync}from'node:fs';import{createHash}from'node:crypto';
import {triangleGround} from'../public/game/heritage/giza/giza-ground.mjs';import{decodeSphinxGeometry,SPHINX_ASSETS,SPHINX_ANCHOR}from'../public/game/heritage/giza/sphinx-geometry.mjs';
import {cinemaFrame,terrainLOS,visibilityAt,project,pyramidFrameEnvelope,SPHINX_VIEW_HULL,SPHINX_VIEW_SAMPLES,cameraAngles,CINEMA_SHOTS}from'../public/game/heritage/giza/cinema-framing.mjs';
import {courseLevels}from'../public/game/heritage/giza/masonry-detail.mjs';
const d=JSON.parse(readFileSync(new URL('../public/game/heritage/giza/terrain.json',import.meta.url))),t=d.terrain,sha=b=>createHash('sha256').update(b).digest('hex');
const runtime='../public/game/heritage/giza/';
const read=f=>readFileSync(new URL(f,import.meta.url));
test('exact triangle grid LOS catches hidden center ridge and diagonal, agrees dense sampling on source grid',()=>{
 let mock={xmin:0,zmin:0,nx:3,nz:3,spacing:10,elevation:[0,0,0,0,12,0,0,0,0]};let bad=terrainLOS(mock,[0,4,0],[20,4,20]);assert(!bad.visible);assert.equal(bad.minClearance,-8);assert(terrainLOS(mock,[0,15,0],[20,15,20]).visible);
 for(let [a,b]of [[[638,61.227,97],[0,150,0]],[[360,32.89,448],SPHINX_VIEW_SAMPLES.head],[[-680,130.96,1175],[0,68,0]],[[720,26.92,1100],[-574,88,739]]]){
  let exact=terrainLOS(t,a,b),n=12000,min=Infinity;for(let i=0;i<=n;i++){let p=a.map((v,k)=>v+(b[k]-v)*i/n),h=p[1]-triangleGround(t,p[0],p[2]);min=Math.min(min,h)}
  assert(exact.minClearance<=min+1e-6);assert(min-exact.minClearance<.07,'dense vs exact terrain clearance');
 }
});
function ringSamples(p){let out=[],levels=courseLevels(p);for(let i=0;i<levels.length;i++){let h=levels[i],prev=levels[Math.max(0,i-1)],rx=p.width/2*(1-prev/p.original),rz=p.depth/2*(1-prev/p.original);for(let x of[-rx,rx])for(let z of[-rz,rz])out.push([p.x+x,p.baseElevation+h,p.z+z])}return out}
function verifyProjected(points,frame,margin=.01){for(let q of points){let p=project(frame.eye,frame.yaw,frame.pitch,frame.fov,frame.aspect,q);assert(p&&Math.abs(p.x)<1-margin&&Math.abs(p.y)<1-margin,'object clipped: '+JSON.stringify({p,q}))}}
for(let aspect of [960/800,390/844])test('responsive '+aspect+' panorama all three actual stepped envelopes safe and apex/low-body LOS, no overlap',()=>{
 let f=cinemaFrame(d,0,aspect),v=visibilityAt(d,f.eye);assert.equal(f.id,'three-pyramids');assert.equal(f.pyramids.length,3);assert.equal(f.virtualHeight,aspect<1?48:40);assert(v.pyramids.every(p=>p.apex&&p.lowVisible&&p.visibleFraction>.95));
 let intervals=[];for(let p of d.pyramids){let vertices=ringSamples(p);verifyProjected(vertices,f,.10);let x=vertices.map(q=>project(f.eye,f.yaw,f.pitch,f.fov,aspect,q).x);intervals.push([Math.min(...x),Math.max(...x)])}intervals.sort((a,b)=>a[0]-b[0]);assert(intervals[1][0]>intervals[0][1]);assert(intervals[2][0]>intervals[1][1]);assert(f.width>1.55&&f.width<1.78);console.log('panorama',aspect,f.eye,f.fov,intervals);
});
test('all Sphinx asset LOD vertices verified by original hashes and covered by padded authored hull, actual front/body anchor',()=>{
 const provenance=JSON.parse(read('../public/game/heritage/giza/assets/sphinx/cinema-view-hull.json'));assert.deepEqual(provenance.anchor,SPHINX_ANCHOR);assert.equal(SPHINX_VIEW_HULL.length,64);
 for(let id of ['far','mobile','hd']){let rec=SPHINX_ASSETS[id],b=read(runtime+'assets/sphinx/'+rec.file);assert.equal(sha(b),rec.sha256);let data=decodeSphinxGeometry(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),id);for(let i=0;i<data.positions.length;i+=3){let q=Array.from(data.positions.slice(i,i+3)).map((v,k)=>v+SPHINX_ANCHOR[k]);assert(provenance.boxes.some(b=>q.every((v,k)=>v>=b.lo[k]-provenance.paddingMeters&&v<=b.hi[k]+provenance.paddingMeters)))}}
});
for(let aspect of [960/800,390/844])test('responsive '+aspect+' Sphinx near subject fully in frame plus complete pyramid(s), actual terrain LOS',()=>{
 let f=cinemaFrame(d,1,aspect),v=visibilityAt(d,f.eye);assert.equal(f.id,'sphinx-and-pyramids');assert(f.sphinx&&v.sphinx.head&&v.sphinx.body&&v.sphinx.visibleFraction===1);
 assert.equal(f.pyramids.length,aspect<1?1:3);assert(v.pyramids.filter(p=>f.pyramids.includes(p.id)).every(p=>p.apex&&p.lowVisible));
 for(let p of d.pyramids.filter(p=>f.pyramids.includes(p.id)))verifyProjected(ringSamples(p),f,.08);verifyProjected(SPHINX_VIEW_HULL,f,.10);
 for(let id of ['far','mobile','hd']){let b=read(runtime+'assets/sphinx/'+SPHINX_ASSETS[id].file),s=decodeSphinxGeometry(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),id);let vertices=[];for(let i=0;i<s.positions.length;i+=3)vertices.push(Array.from(s.positions.slice(i,i+3)).map((v,k)=>v+SPHINX_ANCHOR[k]));verifyProjected(vertices,f,.10)}
 console.log('sphinx',aspect,f.eye,f.fov,f.pyramids,'height',f.virtualHeight);
});
test('V17b old camera clipped/occluded at least one pyramid; replacement all three complete and separate',()=>{
 let eye=[720,triangleGround(t,720,1100)+3,1100],angles=cameraAngles(eye,[-310,93,385]),old=visibilityAt(d,eye),fits=d.pyramids.map(p=>ringSamples(p).every(q=>{let v=project(eye,angles.yaw,angles.pitch,46,1.2,q);return v&&Math.abs(v.x)<.99&&Math.abs(v.y)<.99}));
 assert(!fits.every(Boolean)||old.pyramids.some(p=>!p.lowVisible));console.log('old V17b',fits,old.pyramids.map(p=>({id:p.id,apex:p.apex,low:p.lowVisible,fraction:p.visibleFraction})));
 for(let a of [.35,.42,.55,.78,.85,1,1.777,2.4])for(let i=0;i<2;i++)assert(cinemaFrame(d,i,a).fov>20);
});
test('V18 patch exact viewer integration never re-enables controls during cinema, explicit responsive altitude label and exit',()=>{
 const js=read(runtime+'viewer.mjs').toString(),html=read(runtime+'index.html').toString();assert.match(js,/function applyCinemaShot/);assert.match(js,/controls\.enabled=false;camera\.lookAt/);assert.match(js,/cinemaFrame\(data,index,innerWidth\/innerHeight\)/);assert.match(js,/cinema-frame'\)\)try\{applyCinemaShot\(cinemaShotIndex/);assert.match(js,/clearCinemaFrameMetadata/);assert.match(html,/id="cinema-next"/);assert.match(html,/id="cinema-shot-label"/);
 assert.equal(sha(read(runtime+'terrain.json')),'9813d86f3aebf99a48eabeac61837a5b7bc7ee0da00949b6fe837258f4a9f7e4');
});
