// Test-only facade material evidence: actual fresh default WebGL framebuffer.
// This review is of 3D glass/materials, not the independent HUD/label overlays.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {encodeBottomUpRgbaPng,framePixelEvidence} from './check-game-native-frame-proof.mjs';
import {enableExtendedControls} from './check-game-hud-controls.mjs';
const sha256=b=>createHash('sha256').update(b).digest('hex');
const RAW_ENCODING='rgba8-bottom-up-base64-chunks-v1',RAW_CHUNK_BYTES=12288;
// One bounded page.evaluate result, individually encoded chunks. Do not
// tolerate Buffer.from's permissive base64 decoding or legacy compressed inputs.
function decodeNativeFacadeRgba(capture,expectedBytes){
 const {pixelEncoding,rawByteLength,rawChunks}=capture;
 assert(pixelEncoding===RAW_ENCODING&&rawByteLength===expectedBytes&&!Object.hasOwn(capture,'compressed'),'native facade raw format/length required');
 assert(Number.isInteger(expectedBytes)&&expectedBytes>0&&expectedBytes<=16_000_000&&Array.isArray(rawChunks)&&rawChunks.length===Math.ceil(expectedBytes/RAW_CHUNK_BYTES),'native facade RGBA chunk count invalid');
 const raw=Buffer.allocUnsafe(expectedBytes);let offset=0;
 for(const chunk of rawChunks){
  const n=Math.min(RAW_CHUNK_BYTES,expectedBytes-offset),encodedLength=4*Math.ceil(n/3);
  assert(typeof chunk==='string'&&chunk.length===encodedLength,'native facade RGBA chunk length invalid');
  const bytes=Buffer.from(chunk,'base64');
  assert(bytes.length===n&&bytes.toString('base64')===chunk,'native facade RGBA chunk must be canonical base64');
  bytes.copy(raw,offset);offset+=n;
 }
 assert.equal(offset,expectedBytes,'native facade RGBA incomplete');
 return raw;
}

// Exact state read from the actual current world program, not a reconstruction
// of its matrices. The two isolated browser processes must agree byte-for-byte.
export function assertFacadeSceneState(actual,expected){
 for(const [key,n] of [['view',16],['projection',16],['sunDir',3],['sunTint',3],['cameraEye',3]]){
  assert(Array.isArray(actual?.[key])&&actual[key].length===n&&actual[key].every(Number.isFinite),'actual facade scene state missing '+key);
  assert(Array.isArray(expected?.[key])&&expected[key].length===n&&expected[key].every(Number.isFinite),'timed facade scene state missing '+key);
  assert(actual[key].every((v,i)=>v===expected[key][i]),'facade scene state differs between timed and captured processes: '+key);
 }
}

export function nativeFacadeProof(capture,expected){
 const {width,height,clip,triangles,quality,cameraMode,cameraEye,daylight,glBefore,glAfter,framebufferBinding,mutationCount,renderMode,renderPixels,renderDpr,canvasWidth,canvasHeight}=capture;
 assert(quality==='quality'&&mutationCount>=1,'fresh quality facade frame required');
 assert(triangles===expected.triangles&&triangles>1000,'facade geometry changed during capture');
 assert(cameraMode==='follow'&&Array.isArray(cameraEye)&&cameraEye.length===3&&cameraEye.every(Number.isFinite),'actual exterior follow camera required');
 assertFacadeSceneState({...capture.sceneState,cameraEye},expected.sceneState);
 assert(Number.isFinite(daylight)&&Math.abs(daylight-(expected.label==='noon'?1:.25))<=.001,'actual fixed solar light required');
 assert(glBefore===0&&glAfter===0&&framebufferBinding==='default','default WebGL framebuffer and GL0 required');
 assert(Number.isInteger(width)&&Number.isInteger(height)&&width>=300&&height>=300&&width*height<=4_000_000,'real facade framebuffer dimensions required');
 for(const k of ['x','y','width','height'])assert(Number.isFinite(clip[k])&&Math.abs(clip[k]-expected.clip[k])<=1,'native facade clip differs from requested canvas clip');
 // Explicit HD quality uses an actual larger raster with a bounded DPR in
 // this fixed CSS viewport. Preserve the native raster, without downsampling.
 assert(renderMode==='quality'&&renderPixels===`${width}x${height}`&&canvasWidth===width&&canvasHeight===height,'actual HD raster telemetry must match native dimensions');
 assert(width>=clip.width-1&&height>=clip.height-1&&width<=1920&&height<=1200&&Math.abs(renderDpr-width/clip.width)<=.003,'native HD dimensions inconsistent with CSS clip');
 const raw=decodeNativeFacadeRgba(capture,width*height*4);
 assert(raw.length===width*height*4,'native facade RGBA incomplete');
 const pixels=framePixelEvidence(raw,width,height),png=encodeBottomUpRgbaPng(raw,width,height);
 assert(png.length>10000&&png.readUInt32BE(16)>=300&&png.readUInt32BE(20)>=300,'real facade PNG required');
 return {png,metadata:{source:'actual fresh default WebGL framebuffer; excludes DOM and independent label overlays',label:expected.label,enabled:expected.enabled,width,height,clip,triangles,quality,cameraMode,cameraEye,daylight,glBefore,glAfter,framebufferBinding,mutationCount,renderMode,renderPixels,renderDpr,sceneState:{...capture.sceneState,cameraEye},pixels,rgbaSha256:sha256(raw),pngSha256:sha256(png)}};
}

export async function captureFreshFacadeFrame(page,expected){
 let watchdog;
 try{return await Promise.race([page.evaluate(expected=>new Promise((resolve,reject)=>{
  const canvas=document.getElementById('world'),quality=document.getElementById('qualityMode');
  if(!canvas||!quality)return reject(new Error('actual facade canvas/quality missing'));
  let done=false,observer;
  const diagnostic={stage:'waiting-for-mutation',callbacks:0,triangleMutations:0,rejected:{noMutation:0,hidden:0,quality:0,clip:0,triangles:0,camera:0,daylight:0,raster:0},last:null};
  const rejectFrame=reason=>{diagnostic.rejected[reason]++;diagnostic.stage='rejected:'+reason;};
  const finish=(error,result)=>{if(done)return;done=true;observer?.disconnect();clearTimeout(timer);error?reject(error):resolve(result)};
  const timer=setTimeout(()=>finish(new Error('no fresh native facade frame within 60s; diagnostic='+JSON.stringify({expected,diagnostic}))),60000);
  // drawStaticWorld writes this dataset for EACH actual exterior render; the
  // observer runs after the complete synchronous renderer in the same frame,
  // before the default framebuffer can be discarded by the compositor.
  observer=new MutationObserver(records=>{
   const mutations=records.filter(r=>r.attributeName==='data-static-world-triangles');
   if(done)return;
   diagnostic.callbacks++;diagnostic.triangleMutations+=mutations.length;
   diagnostic.last={hidden:document.hidden,quality:quality.value};
   if(!mutations.length){rejectFrame('noMutation');return;}
   if(document.hidden){rejectFrame('hidden');return;}
   if(quality.value!=='quality'){rejectFrame('quality');return;}
   try{
    const rect=canvas.getBoundingClientRect(),clip={x:rect.x,y:rect.y,width:rect.width,height:rect.height};
    diagnostic.last.clip=clip;
    if(Object.keys(clip).some(k=>Math.abs(clip[k]-expected.clip[k])>1)){rejectFrame('clip');return;}
    const triangles=Number(canvas.dataset.staticWorldTriangles),cameraMode=canvas.dataset.cameraMode,cameraEye=canvas.dataset.cameraEye?.split(',').map(Number)||[],daylight=Number(canvas.dataset.skyDaylight);
    Object.assign(diagnostic.last,{triangles,cameraMode,cameraEye,daylight});
    if(triangles!==expected.triangles){rejectFrame('triangles');return;}
    if(cameraMode!=='follow'){rejectFrame('camera');return;}
    if(!Number.isFinite(daylight)||Math.abs(daylight-(expected.label==='noon'?1:.25))>.001){rejectFrame('daylight');return;}
    const gl=canvas.getContext('webgl');if(!gl||gl.isContextLost())throw new Error('native WebGL unavailable');
    const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
    Object.assign(diagnostic.last,{width,height,renderMode:canvas.dataset.renderMode,renderPixels:canvas.dataset.renderPixels,renderDpr:canvas.dataset.renderDpr,canvasWidth:canvas.width,canvasHeight:canvas.height});
    if(width<300||height<300||width*height>4000000||canvas.dataset.renderMode!=='quality'||canvas.dataset.renderPixels!==`${width}x${height}`){rejectFrame('raster');return;}
    const framebufferBinding=gl.getParameter(gl.FRAMEBUFFER_BINDING)===null?'default':'offscreen',glBefore=gl.getError();
    if(framebufferBinding!=='default'||glBefore!==0)throw new Error('native default framebuffer and GL0 required');
    diagnostic.stage='reading-native-framebuffer';
    const program=gl.getParameter(gl.CURRENT_PROGRAM),uniform=name=>{const location=gl.getUniformLocation(program,name);if(location===null)throw new Error('facade world uniform missing '+name);return Array.from(gl.getUniform(program,location))};
    const sceneState={view:uniform('v'),projection:uniform('proj'),sunDir:uniform('sunDir'),sunTint:uniform('sunTint')};
    const raw=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw);const glAfter=gl.getError();
    if(glAfter!==0)throw new Error('native facade readPixels GL error '+glAfter);
    observer.disconnect(); // one readback, not an interactive timing sample
    const record={width,height,clip,triangles,quality:quality.value,cameraMode,cameraEye,daylight,glBefore,glAfter,framebufferBinding,sceneState,mutationCount:mutations.length,renderMode:canvas.dataset.renderMode,renderPixels:canvas.dataset.renderPixels,renderDpr:Number(canvas.dataset.renderDpr),canvasWidth:canvas.width,canvasHeight:canvas.height};
    // The native readback already succeeded. Browser CompressionStream's
    // asynchronous completion can starve behind continuous software rendering.
    // Encode the bounded raw bytes synchronously in this SAME observer callback;
    // PNG compression remains lossless and happens only in Node after acceptance.
    diagnostic.stage='encoding-native-framebuffer';
    const rawChunks=[],chunkBytes=12288; // divisible by 3; no interior padding
    for(let i=0;i<raw.length;i+=chunkBytes){const bytes=raw.subarray(i,i+chunkBytes);rawChunks.push(typeof bytes.toBase64==='function'?bytes.toBase64():btoa(String.fromCharCode(...bytes)))}
    diagnostic.stage='transferring-native-framebuffer';
    finish(null,{...record,pixelEncoding:'rgba8-bottom-up-base64-chunks-v1',rawByteLength:raw.length,rawChunks});
   }catch(error){finish(error)}
  });
  observer.observe(canvas,{attributes:true,attributeFilter:['data-static-world-triangles']});
 }),expected),new Promise((_,reject)=>{watchdog=setTimeout(()=>reject(new Error('native facade capture command exceeded 80s')),80000)})]);}finally{clearTimeout(watchdog)}
}

export async function saveFacadeEvidence(page,clip,path,{label,enabled,triangles,sceneState}){
 const expected={clip,label,enabled,triangles,sceneState};
 // Native first, no compositor request after success (the original source of
 // the two timeouts). A failed native gate must not silently pass a blank image.
 const native=nativeFacadeProof(await captureFreshFacadeFrame(page,expected),expected);
 await writeFile(path,native.png);
 return native;
}


// A fresh Chromium process for each phase. Timing is sampled on the complete
// running renderer, then its context AND browser are closed before a second
// identically configured renderer is created for the independent native capture.
// This prevents a slow SwiftShader timing queue from preceding the readback.
export async function reviewFacadeCase({chromium,origin,label,seconds,enabled,output,executablePath}){
 assert((label==='noon'&&seconds===60)||(label==='night'&&seconds===180),'fixed facade review solar time required');assert(typeof enabled==='boolean');
 const wait=async(root,selector,text)=>{try{await root.locator(selector).filter({hasText:text}).waitFor({timeout:selector==='#renderStatus'?60000:20000})}catch(error){if(selector==='#renderStatus')console.error('Renderer startup state:',await root.locator(selector).textContent().catch(()=>null));throw error}};
 async function phase(kind,action){
  const isolated=await chromium.launch({headless:true,executablePath:executablePath||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let context;
  try{
   context=await isolated.newContext({viewport:{width:1440,height:1000}});let changedClock=false,changedMaterial=enabled;
   await context.route('**/*',async route=>{
    const url=route.request().url();if(!url.startsWith(origin+'/'))return route.abort();
    if(url===origin+'/game/city-life.mjs'){
     const source=await (await route.fetch()).text(),needle='export function cityLight(seconds){const phase=';assert(source.includes(needle));changedClock=true;
     return route.fulfill({contentType:'text/javascript',body:source.replace(needle,'export function cityLight(seconds){seconds='+seconds+';const phase=')});
    }
    if(!enabled&&url===origin+'/game/city-signature.mjs'){
     const source=await (await route.fetch()).text(),needle='mesh.tri(v[0],v[1],v[2],paneColors?.get(part.i[k])||color);';assert(source.includes(needle));changedMaterial=true;
     return route.fulfill({contentType:'text/javascript',body:source.replace(needle,'mesh.tri(v[0],v[1],v[2],color);')});
    }
    return route.continue();
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await wait(page,'#renderStatus','Ville 3D locale');await enableExtendedControls(page);
    // The material benchmark uses real rear view in BOTH isolated processes.
    // Confirm default eyes, then select behind using the visible user control.
    const eye=page.locator('#eyeView');await eye.waitFor({state:'visible',timeout:60000});
    await page.locator('#world[data-camera-requested="eyes"][data-camera-mode="eyes"][data-camera-street-framing="walk"]').waitFor({state:'attached',timeout:60000});assert.equal(await eye.getAttribute('aria-pressed'),'true');
    await eye.click();
    await page.locator('#world[data-camera-requested="follow"][data-camera-mode="follow"][data-camera-fallback="false"][data-camera-street-framing="walk"]').waitFor({state:'attached',timeout:60000});assert.equal(await eye.getAttribute('aria-pressed'),'false');
   await page.locator('.play-more > summary').click();await page.locator('#qualityMode').selectOption('quality');await wait(page,'#qualityStatus','100 %');await page.locator('.play-more > summary').click();
   await page.locator('#world[data-static-world-triangles]').waitFor({state:'attached',timeout:30000});assert(changedClock&&changedMaterial,'expected review module interception did not run');
   const canvas=page.locator('#world'),clip=await canvas.boundingBox();assert(clip&&clip.width>=300&&clip.height>=300);
    assert.equal(await canvas.getAttribute('data-camera-requested'),'follow');assert.equal(await canvas.getAttribute('data-camera-mode'),'follow');
   const frame=await canvas.evaluate(c=>({triangles:Number(c.dataset.staticWorldTriangles),glError:c.getContext('webgl')?.getError()??-1}));assert(frame.triangles>1000&&frame.glError===0);
   const result=await action({page,canvas,clip,frame});assert.deepEqual(errors,[]);return result;
  }finally{try{await context?.close()}finally{await isolated.close();console.log('FACADE PROCESS CLOSED '+JSON.stringify({label,enabled,phase:kind}))}}
 }
 const measured=await phase('timing',async({page,canvas,clip,frame})=>{
  // Read actual uniforms from the full-size quality production program before
  // measuring. No asynchronous GPU sampling or readPixels during timing.
  const sceneState=await canvas.evaluate(c=>{const gl=c.getContext('webgl'),program=gl.getParameter(gl.CURRENT_PROGRAM),uniform=name=>{const location=gl.getUniformLocation(program,name);if(location===null)throw new Error('facade world uniform missing '+name);return Array.from(gl.getUniform(program,location))};return {view:uniform('v'),projection:uniform('proj'),sunDir:uniform('sunDir'),sunTint:uniform('sunTint'),cameraEye:c.dataset.cameraEye?.split(',').map(Number),cameraMode:c.dataset.cameraMode,quality:document.getElementById('qualityMode').value,daylight:Number(c.dataset.skyDaylight),glError:gl.getError(),renderMode:c.dataset.renderMode,renderPixels:c.dataset.renderPixels}});
  assertFacadeSceneState(sceneState,sceneState);assert(sceneState.cameraMode==='follow'&&sceneState.quality==='quality'&&sceneState.renderMode==='quality'&&sceneState.glError===0&&Math.abs(sceneState.daylight-(label==='noon'?1:.25))<=.001,'actual timed quality facade state required');
  const timing=await page.evaluate(()=>new Promise(resolve=>{
   let last=null,id=0,done=false;const samples=[];
   const finish=()=>{if(done)return;done=true;cancelAnimationFrame(id);clearTimeout(timer);resolve(samples)};
   const timer=setTimeout(finish,60000);
   const cb=now=>{if(last!==null)samples.push(now-last);last=now;if(samples.length>=12)finish();else id=requestAnimationFrame(cb)};
   id=requestAnimationFrame(cb);
  }));
  console.log('FACADE FRAME SAMPLES '+JSON.stringify({label,enabled,triangles:frame.triangles,ms:timing}));assert(timing.length>=3&&timing.every(t=>Number.isFinite(t)&&t>0));return {clip,frame,sceneState,timing};
 });
 const capture=await phase('capture',async({page,clip,frame})=>{
  assert.deepEqual(clip,measured.clip,'capture CSS viewport differs from timing');assert.equal(frame.triangles,measured.frame.triangles,'capture geometry differs from timing');
  return saveFacadeEvidence(page,clip,output,{label,enabled,triangles:measured.frame.triangles,sceneState:measured.sceneState});
 });
 const facadePng=capture.png;assert(facadePng.length>10000&&facadePng.readUInt32BE(16)>=300&&facadePng.readUInt32BE(20)>=300,'real facade PNG required');assert.equal(capture.metadata.renderPixels,measured.sceneState.renderPixels,'captured quality raster differs from timed raster');
 const asc=measured.timing.slice().sort((a,b)=>a-b);return {label,enabled,output,triangles:measured.frame.triangles,ms:measured.timing,timedSceneState:measured.sceneState,capture:capture.metadata,p50Ms:(asc[Math.floor((asc.length-1)/2)]+asc[Math.floor(asc.length/2)])/2,p95Ms:asc[Math.ceil(asc.length*.95)-1]};
}
