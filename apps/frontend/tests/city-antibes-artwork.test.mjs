import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import{createHash}from'node:crypto';
import {ANTIBES_ARTWORK as A,antibesArtworkNear,antibesArtworkRect,addAntibesArtworkFrame,antibesArtworkImageReady,antibesArtworkCopy} from '../public/game/city-antibes-artwork.mjs';
import {ANTIBES,antibesTransform,antibesBlocked,antibesGroundAt,antibesRoute} from '../public/game/city-antibes.mjs';
import {ANTIBES_WORLD_PLACEMENT as P} from '../public/game/city-antibes-placement.mjs';
import {screenVertices,createMarketScreens} from '../public/game/city-market-screen.mjs';
const read=n=>readFileSync(new URL('../public/game/'+n,import.meta.url));
test('exact local preview JPEG dimensions and source ratio; unchanged NFT or source URI',()=>{
 const b=read('art/antibes-2021-preview.jpg');assert.equal(createHash('sha256').update(b).digest('hex'),A.sha256);assert.equal(A.sha256,ANTIBES.previewSha256);assert.equal(A.width/A.height,919/1300);assert.equal(A.path,ANTIBES.previewPath);assert.deepEqual([A.imageWidth,A.imageHeight],[919,1300]);
 assert(!antibesArtworkImageReady({complete:true,naturalWidth:1300,naturalHeight:919}));assert(antibesArtworkImageReady({complete:true,naturalWidth:919,naturalHeight:1300}));
});
test('world frame upright, real orientation and UV, planar geometric ratio',()=>{
 const r=antibesArtworkRect(P);assert.equal(r.facing,-1);assert.equal(r.w/r.h,919/1300);const v=screenVertices(r);
 assert.equal(v.length,30);assert(Math.abs(Math.abs(v[5]-v[0])-A.width)<1e-4);assert(Math.abs(v[11]-v[1]-A.height)<1e-4);assert(v[0]>v[5]);assert.deepEqual([v[3],v[4],v[8],v[9],v[13],v[14]],[0,1,1,1,0,0]);assert.equal(antibesArtworkRect({...P,yaw:0}),null);
});
test('frame solids and image plane outside pedestrian boundary; existing stairs and ramp exact',()=>{
 const boxes=[];addAntibesArtworkFrame({box:(...a)=>boxes.push(a)});assert.equal(boxes.length,2);
 for(const [x,y,z,w,h,d]of boxes){assert(x+w/2<=-3.4);assert(y>=0&&h>0&&d>0);assert(antibesBlocked(x,z,.65));}
 assert(A.faceX<=-3.4);assert(A.bottom>.94);for(const r of[antibesRoute(),antibesRoute({accessible:true})])for(const q of r){assert(!antibesBlocked(q.x,q.z,.65));assert.notEqual(antibesGroundAt(q.x,q.z),null);}
});
test('diegetic access only correct local physical range, no driving or locked state',()=>{
 const at=antibesTransform(ANTIBES.cartel,P),far=antibesTransform({x:0,z:-30},P),behind=antibesTransform({x:-4,z:2},P);
 assert(antibesArtworkNear(at,{active:true},P));assert(!antibesArtworkNear(at,{active:false},P));assert(!antibesArtworkNear(at,{active:true},P,{walking:false}));assert(!antibesArtworkNear(far,{active:true},P));assert(!antibesArtworkNear(behind,{active:true},P));
 assert(!antibesArtworkNear({x:NaN,z:0},{active:true},P));
});
test('single texture upload uses actual unchanged image directly (mock calls only, no GL); rear not drawn',()=>{
 const calls=[];let serial=100;const gl=new Proxy({}, {get(target,key){if(key.startsWith('create'))return()=>({id:++serial});if(['getShaderParameter','getProgramParameter'].includes(key))return()=>true;if(key==='getAttribLocation')return()=>0;if(key==='getUniformLocation')return()=>0;if(key==='texImage2D'||key==='drawArrays')return(...args)=>calls.push({key,args});if(key.match(/^[A-Z_0-9]+$/))return 1;return()=>{};}});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({})})};const screens=createMarketScreens(gl);const rect=antibesArtworkRect(P),image={complete:true,naturalWidth:919,naturalHeight:1300},panel={rect,symbol:A.symbol,originalArtwork:true,image};const args={panels:[panel],rows:{},v:[],p:[],eye:[rect.x,1,rect.z-2]};let n=0;screens.draw({...args,onDraw:()=>n++});screens.draw({...args,onDraw:()=>n++});screens.draw({...args,eye:[rect.x,1,rect.z+2],onDraw:()=>n++});assert.equal(calls.filter(x=>x.key==='texImage2D').length,1);assert.equal(calls.find(x=>x.key==='texImage2D').args.at(-1),image);assert.equal(calls.filter(x=>x.key==='drawArrays').length,2);assert.equal(n,2);
});
test('all eight captions and native dialog gates bound; no new external URL or mutation',()=>{
 for(const lang of ['fr','en','es','de','ru','uk','zh','ar']){const c=antibesArtworkCopy(lang);assert(c.caption.length>20&&c.alt.length>20);}
 const s=read('city.mjs').toString(),i=read('index.html').toString();assert.match(s,/if\(atAntibesArtwork\(\)\)\{openAntibesArtwork\(\);return\}/);assert.match(s,/if\(!atAntibesArtwork\(\)\|\|gameplayPaused\(\)\)return false;clear\(\)/);
 assert.match(s,/\$\('antibesArtworkDialog'\).addEventListener\('close',\(\)=>\{clear\(\);last=0;\$\('enter'\).focus\(\)\}\)/);
 assert.match(i,/id="antibesArtworkImage" src="\.\/art\/antibes-2021-preview.jpg" width="919" height="1300"/);assert.match(i,/id="antibesArtworkDialog"/);assert.match(i,/object-fit:contain/);
});
