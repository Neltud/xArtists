// Test-only fallback for compositor stalls. Never modify a scene, clock, camera,
// GL context options, framebuffer bindings, visibility or game state.
import assert from 'node:assert/strict';
import {deflateSync,inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';

const sha256=b=>createHash('sha256').update(b).digest('hex');
const crcTable=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc32=b=>{let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
function chunk(name,data){const type=Buffer.from(name,'ascii'),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([type,data])));return Buffer.concat([len,type,data,crc])}
// WebGL readPixels rows start at the lower-left. PNG rows start at top-left.
// No image synthesis, scaling, interpolation, or modification of pixel values.
export function encodeBottomUpRgbaPng(raw,width,height){
 assert(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width*height<=4_000_000&&raw.length===width*height*4,'invalid RGBA length/dimensions');
 const stride=width*4,rows=Buffer.alloc((stride+1)*height);
 for(let y=0;y<height;y++)Buffer.from(raw.buffer,raw.byteOffset+(height-1-y)*stride,stride).copy(rows,y*(stride+1)+1);
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
export function framePixelEvidence(raw,width,height){
 assert(raw.length===width*height*4,'RGBA sample length mismatch');
 const colors=new Set();let opaque=0,min=255,max=0,samples=0;
 // Sparse deterministic samples covering the entire scene, including sky,
 // buildings and street: cleared, transparent, monochrome images fail.
 for(let i=0;i<width*height;i+=113){const j=i*4,r=raw[j],g=raw[j+1],b=raw[j+2],a=raw[j+3],l=(r+g+b)/3;colors.add((r<<16)|(g<<8)|b);opaque+=Number(a>=250);min=Math.min(min,l);max=Math.max(max,l);samples++;}
 assert(samples>=100&&colors.size>=16&&max-min>=20&&opaque/samples>=.95,'native RGBA is blank, transparent or lacks real scene detail');
 return {samples,distinctRgb:colors.size,luminanceRange:max-min,opaqueFraction:opaque/samples};
}
export function nativeVehicleProof(capture,expectedClip){
 const {width,height,clip,heroCount,cameraMode,cameraEye,geometry,glBefore,glAfter,framebufferBinding,mutationCount,quality,compressed}=capture;
 assert(heroCount===1&&quality==='quality'&&mutationCount>=1,'fresh quality hero frame missing');
 assert(cameraMode==='follow'&&Array.isArray(cameraEye)&&cameraEye.length===3&&cameraEye.every(Number.isFinite),'actual follow camera missing');
 assert(Number.isFinite(geometry)&&geometry>0&&glBefore===0&&glAfter===0&&framebufferBinding==='default','native world draw must be nonempty and GL error free');
 assert(Number.isInteger(width)&&Number.isInteger(height)&&width>=1400&&height>=450&&width*height<=4_000_000,'real desktop framebuffer dimensions required');
 for(const k of ['x','y','width','height'])assert(Number.isFinite(clip[k])&&Math.abs(clip[k]-expectedClip[k])<=1,'native frame clip differs from requested canvas clip');
 const raw=inflateSync(Buffer.from(compressed,'base64'),{maxOutputLength:width*height*4});
 assert(raw.length===width*height*4,'native RGBA incomplete');
 const pixels=framePixelEvidence(raw,width,height),png=encodeBottomUpRgbaPng(raw,width,height);
 assert(png.length>10000,'real desktop vehicle PNG required');
 return {png,metadata:{source:'actual default WebGL framebuffer; excludes DOM and label overlays',width,height,clip,heroCount,quality,cameraMode,cameraEye,geometry,glBefore,glAfter,framebufferBinding,mutationCount,pixels,rgbaSha256:sha256(raw),pngSha256:sha256(png)}};
}
export async function captureFreshVehicleFrame(page,clip){
 // The original actorMesh writes heroVehicles during a synchronous world draw
 // each frame. Observe a NEW DOM mutation, then read the native default
 // framebuffer in the mutation microtask, before compositor presentation.
 // No game callback is wrapped and no frame/state is injected.
 let timeout;
 try{return await Promise.race([page.evaluate(expected=>new Promise((resolve,reject)=>{
  const c=document.getElementById('world'),quality=document.getElementById('qualityMode');let captured=false,observer;
  const timer=setTimeout(()=>{if(!captured){observer?.disconnect();reject(new Error('no fresh native hero frame within 60s'))}},60000);
  observer=new MutationObserver(records=>{
   if(captured||!records.some(r=>r.attributeName==='data-hero-vehicles'))return;
   if(c.dataset.heroVehicles!=='1'||quality.value!=='quality'||document.hidden)return;
   try{
    const rect=c.getBoundingClientRect(),clip={x:rect.x,y:rect.y,width:rect.width,height:rect.height};
    if(Object.keys(clip).some(k=>Math.abs(clip[k]-expected[k])>1))return;
    const gl=c.getContext('webgl');if(!gl||gl.isContextLost())throw new Error('native WebGL unavailable');
    const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight,geometry=Number(c.dataset.staticSubmittedTriangles),cameraEye=c.dataset.cameraEye?.split(',').map(Number)||[];
    if(width<1400||height<450||width*height>4000000||c.dataset.cameraMode!=='follow'||!Number.isFinite(geometry)||geometry<=0)return;
    const framebufferBinding=gl.getParameter(gl.FRAMEBUFFER_BINDING)===null?'default':'offscreen';
    const glBefore=gl.getError();if(framebufferBinding!=='default'||glBefore!==0)throw new Error('native default framebuffer and GL0 required');
    const raw=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw);const glAfter=gl.getError();if(glAfter!==0)throw new Error('native readPixels GL error '+glAfter);
    captured=true;observer.disconnect();clearTimeout(timer);
    const record={width,height,clip,heroCount:Number(c.dataset.heroVehicles),quality:quality.value,cameraMode:c.dataset.cameraMode,cameraEye,geometry,glBefore,glAfter,framebufferBinding,mutationCount:records.filter(r=>r.attributeName==='data-hero-vehicles').length};
    // Compress the actual readback bytes after completing the in-frame read,
    // keeping browser-driver traffic small on software renderers.
    const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
    new Response(stream).arrayBuffer().then(buffer=>{const bytes=new Uint8Array(buffer);let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));resolve({...record,compressed:btoa(binary)})},reject);
   }catch(error){captured=true;clearTimeout(timer);observer.disconnect();reject(error)}
  });
  observer.observe(c,{attributes:true,attributeFilter:['data-hero-vehicles']});
 }),clip),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('native frame capture command exceeded 80s')),80000)})]);}finally{clearTimeout(timeout)}
}
export async function saveVehicleEvidence(page,clip,path='vehicle-review-desktop.png'){
 let native=null,nativeFailure=null;
 // Capture before the potentially blocking compositor call. A native capture
 // failure is not itself a pass; the original real screenshot may still work.
 try{native=nativeVehicleProof(await captureFreshVehicleFrame(page,clip),clip)}catch(error){nativeFailure=String(error?.message||error);console.warn('Native frame fallback not available: '+nativeFailure)}
 let png,source;
 try{png=await page.screenshot({path,clip,timeout:90000});source='actual compositor screenshot';}
 catch(error){
  if(error?.name!=='TimeoutError'||!native)throw error;
  png=native.png;await writeFile(path,png);source='actual native framebuffer PNG (compositor timeout)';
  console.warn('Compositor timeout; preserving independently validated native WebGL frame.');
 }
 assert(png.length>10000&&png.readUInt32BE(16)>=1400&&png.readUInt32BE(20)>=450,'real desktop vehicle PNG required');
 const metadata={source,requestedClip:clip,outputSha256:sha256(png),nativeFrame:native?.metadata||null,nativeFailure};
 await writeFile('vehicle-review-desktop-proof.json',JSON.stringify(metadata,null,2));
 return metadata;
}
