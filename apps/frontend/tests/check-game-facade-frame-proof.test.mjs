import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import{createHash}from'node:crypto';
import{deflateSync}from'node:zlib';
import{assertFacadeSceneState,captureFreshFacadeFrame,nativeFacadeProof}from'../scripts/check-game-facade-frame-proof.mjs';
import{encodeBottomUpRgbaPng,framePixelEvidence}from'../scripts/check-game-native-frame-proof.mjs';
const FORMAT='rgba8-bottom-up-base64-chunks-v1',CHUNK=12288;
const width=320,height=320,clip={x:0,y:164,width,height},sceneState={view:[1,0,0,0,0,1,0,0,0,0,1,0,4,0,0,1],projection:[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-.2,0],sunDir:[.3,.8,.2],sunTint:[1,.8,.6],cameraEye:[4.236,3.23,5.573]},expected={label:'noon',enabled:false,triangles:212180,clip,sceneState};
const sha=b=>createHash('sha256').update(b).digest('hex');
// CPU UNIT FIXTURE ONLY. Not a browser screenshot, WebGL session, native proof
// or artifact. This patterned payload exercises exact transfer + rejection.
function fixture(){
 const raw=Buffer.alloc(width*height*4);let s=12345;
 for(let i=0;i<raw.length;i+=4){s=(Math.imul(s,1664525)+1013904223)|0;raw[i]=s&255;raw[i+1]=(s>>>8)&255;raw[i+2]=(s>>>16)&255;raw[i+3]=255;}
 return raw;
}
function encode(raw){const a=[];for(let i=0;i<raw.length;i+=CHUNK)a.push(raw.subarray(i,i+CHUNK).toString('base64'));return a;}
function record(raw){return{width,height,clip,triangles:expected.triangles,quality:'quality',cameraMode:'follow',cameraEye:[4.236,3.23,5.573],sceneState:{view:sceneState.view,projection:sceneState.projection,sunDir:sceneState.sunDir,sunTint:sceneState.sunTint},daylight:1,glBefore:0,glAfter:0,framebufferBinding:'default',mutationCount:1,renderMode:'quality',renderPixels:`${width}x${height}`,renderDpr:1,canvasWidth:width,canvasHeight:height,pixelEncoding:FORMAT,rawByteLength:raw.length,rawChunks:encode(raw)}}
test('raw chunk receipt makes exact old lossless bottom-up native PNG and metadata, not resized or altered',()=>{
 const raw=fixture(),capture=record(raw),{png,metadata}=nativeFacadeProof(capture,expected);
 assert.deepEqual(png,encodeBottomUpRgbaPng(raw,width,height));
 assert.equal(metadata.rgbaSha256,sha(raw));assert.equal(metadata.pngSha256,sha(png));assert.deepEqual(metadata.pixels,framePixelEvidence(raw,width,height));assert.equal(metadata.width,width);assert.equal(metadata.height,height);assert.equal(metadata.framebufferBinding,'default');
});
test('explicit raw format, byte length, count, canonical alphabet/padding and chunk lengths reject malformed receipts',()=>{
 const raw=fixture(),capture=record(raw),chunks=capture.rawChunks,modify=(i,v)=>chunks.map((x,j)=>i===j?v:x),legacy=deflateSync(raw).toString('base64');
 const malformed=[
  {...capture,pixelEncoding:'deflate-base64'}, {...capture,pixelEncoding:undefined}, {...capture,rawByteLength:raw.length+1}, {...capture,rawByteLength:String(raw.length)}, {...capture,rawChunks:null}, {...capture,rawChunks:chunks.slice(1)}, {...capture,rawChunks:[...chunks,'AAAA']},
  {...capture,rawChunks:modify(0,chunks[0].slice(0,-1))}, {...capture,rawChunks:modify(0,'!'+chunks[0].slice(1))}, {...capture,rawChunks:modify(0,' '+chunks[0].slice(1))}, {...capture,rawChunks:modify(0,42)}, {...capture,rawChunks:modify(0,chunks[0].slice(0,-1)+'=')},
  {...capture,rawChunks:modify(chunks.length-1,chunks.at(-1)+'AAAA')},
  {...capture,pixelEncoding:undefined,rawByteLength:undefined,rawChunks:undefined,compressed:legacy}, {...capture,pixelEncoding:undefined,rawByteLength:undefined,rawChunks:undefined,compressed:'x'}, {...capture,compressed:legacy}
 ];
 for(const bad of malformed)assert.throws(()=>nativeFacadeProof(bad,expected),/native facade raw|native facade RGBA/);
 // Last original chunk uses a partial 0x4-byte group. Make a noncanonical
 // padding-bit alias of the same decoded bytes and reject it.
 const padded=Buffer.from([1]).toString('base64');assert.equal(padded,'AQ==');
 const smallRaw=Buffer.alloc(301*301*4);const small={...capture,width:301,height:301,clip:{...clip,width:301,height:301},renderPixels:'301x301',canvasWidth:301,canvasHeight:301,rawByteLength:smallRaw.length,rawChunks:encode(smallRaw)};const last=small.rawChunks.at(-1);
 assert(last.endsWith('=='));const aliases='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';const i=last.length-3,alias=aliases[(aliases.indexOf(last[i])+1)%64],badLast=last.slice(0,i)+alias+last.slice(i+1);assert.deepEqual(Buffer.from(last,'base64'),Buffer.from(badLast,'base64'));assert.throws(()=>nativeFacadeProof({...small,rawChunks:small.rawChunks.map((x,j,a)=>j===a.length-1?badLast:x)},{...expected,clip:small.clip}),/canonical base64/);
});
test('all native metadata/raster and pixel diversity gates are preserved',()=>{
 const raw=fixture(),capture=record(raw);
 for(const bad of [{quality:'performance'},{mutationCount:0},{triangles:0},{triangles:212181},{cameraMode:'wide'},{cameraEye:[0,1]},{cameraEye:[1,NaN,3]},{daylight:.25},{glBefore:1280},{glAfter:1282},{framebufferBinding:'offscreen'},{width:299},{height:299},{width:99999,height:99999},{clip:{...clip,x:10}},{renderMode:'performance'},{renderPixels:'320x319'},{renderDpr:2},{canvasWidth:319},{canvasHeight:319}])assert.throws(()=>nativeFacadeProof({...capture,...bad},expected),JSON.stringify(bad));
 for(const blank of [Buffer.alloc(raw.length),Buffer.from(raw.map((_,i)=>i%4===3?255:0))])assert.throws(()=>nativeFacadeProof(record(blank),expected),/blank, transparent or lacks real scene detail/);
});
function mockPage(raw,nativeEncoder){
 let handler,readbacks=0,disconnects=0,nativeCalls=0,fallbackCalls=0,compressionCalls=0,callbackReturned=false;
 class FixtureBytes extends Uint8Array {toBase64(){nativeCalls++;return Buffer.from(this).toString('base64')}}
 if(!nativeEncoder)Object.defineProperty(FixtureBytes.prototype,'toBase64',{value:undefined});
 const gl={drawingBufferWidth:width,drawingBufferHeight:height,FRAMEBUFFER_BINDING:1,RGBA:2,UNSIGNED_BYTE:3,CURRENT_PROGRAM:4,isContextLost:()=>false,getParameter:key=>key===4?{}:null,getUniformLocation:(program,key)=>key,getUniform:(program,key)=>({v:sceneState.view,proj:sceneState.projection,sunDir:sceneState.sunDir,sunTint:sceneState.sunTint})[key],getError:()=>0,readPixels(x,y,w,h,format,type,dst){readbacks++;assert.deepEqual([x,y,w,h,format,type],[0,0,width,height,2,3]);dst.set(raw)}};
 const canvas={width,height,dataset:{staticWorldTriangles:String(expected.triangles),cameraMode:'follow',cameraEye:'4.236,3.23,5.573',skyDaylight:'1',renderMode:'quality',renderPixels:`${width}x${height}`,renderDpr:'1'},getBoundingClientRect:()=>clip,getContext:id=>{assert.equal(id,'webgl');return gl}};
 return {page:{evaluate(fn,arg){const context={document:{hidden:false,getElementById:id=>id==='world'?canvas:{value:'quality'}},MutationObserver:class{constructor(f){handler=f}observe(){}disconnect(){disconnects++}},setTimeout(fn,ms){assert.equal(ms,60000);return 1},clearTimeout(){},Error,Uint8Array:FixtureBytes,btoa(s){fallbackCalls++;return Buffer.from(s,'binary').toString('base64')},CompressionStream:class{constructor(){compressionCalls++;throw Error('must never browser-compress')}}};const cb=vm.runInNewContext('('+fn.toString()+')',context),p=cb(arg);handler([{attributeName:'data-static-world-triangles'}]);callbackReturned=true;return p}},stats:()=>({readbacks,disconnects,nativeCalls,fallbackCalls,compressionCalls,callbackReturned})}
}
for(const nativeEncoder of [false,true])test('synthetic callback transfers exact bytes with '+(nativeEncoder?'native toBase64':'bounded synchronous btoa fallback')+', single readback, no async compression',async()=>{
 const raw=fixture(),f=mockPage(raw,nativeEncoder),capture=await captureFreshFacadeFrame(f.page,expected);assert.equal(capture.pixelEncoding,FORMAT);assert.equal(capture.rawByteLength,raw.length);assert.deepEqual(Array.from(capture.rawChunks),encode(raw));assert.equal(nativeFacadeProof(capture,expected).metadata.rgbaSha256,sha(raw));
 const a=f.stats();assert.equal(a.readbacks,1);assert(a.disconnects>=1&&a.callbackReturned);assert.equal(a.compressionCalls,0);assert.equal(a.nativeCalls,nativeEncoder?encode(raw).length:0);assert.equal(a.fallbackCalls,nativeEncoder?0:encode(raw).length);
});


test('isolated timing/capture must match actual finite camera, matrices and solar uniforms exactly',()=>{
 assert.doesNotThrow(()=>assertFacadeSceneState(sceneState,sceneState));
 for(const key of ['view','projection','sunDir','sunTint','cameraEye']){
  const changed=sceneState[key].slice();changed[0]+=.001;
  assert.throws(()=>assertFacadeSceneState({...sceneState,[key]:changed},sceneState),/differs between timed and captured processes/,key);
  assert.throws(()=>assertFacadeSceneState({...sceneState,[key]:[]},sceneState),/scene state missing/,key);
  const invalid=sceneState[key].slice();invalid[0]=NaN;assert.throws(()=>assertFacadeSceneState({...sceneState,[key]:invalid},sceneState),/scene state missing/,key);
 }
 const raw=fixture(),capture=record(raw);assert.throws(()=>nativeFacadeProof({...capture,cameraEye:[4.235,3.23,5.573]},expected),/differs between timed and captured processes/);assert.throws(()=>nativeFacadeProof({...capture,sceneState:{...capture.sceneState,sunDir:[.3,.7,.2]}},expected),/differs between timed and captured processes/);
});
