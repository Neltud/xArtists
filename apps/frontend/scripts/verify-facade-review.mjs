// CI-only aggregation of four independent, same-run native facade cases.
// This does not create, resize, substitute or synthesize a captured image.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir,mkdir,copyFile,writeFile,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inflateSync} from 'node:zlib';
import {framePixelEvidence} from './check-game-native-frame-proof.mjs';
import {assertFacadeSceneState} from './check-game-facade-frame-proof.mjs';

const CASES=['noon-baseline','noon-candidate','night-baseline','night-candidate'];
const RENDERER='Chromium SwiftShader software only; not hardware FPS',MODE='quality 100%';
const sha=b=>createHash('sha256').update(b).digest('hex');
const sig=Buffer.from([137,80,78,71,13,10,26,10]);
const crcTable=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
const hex64=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const finiteArray=(arr,length)=>Array.isArray(arr)&&arr.length===length&&arr.every(Number.isFinite);

// The existing native encoder writes one RGBA8 IHDR/IDAT/IEND with filter 0.
// Independently parse/validate that exact lossless format, reverse scanlines to
// the original gl.readPixels bottom-up orientation, and re-hash actual pixels.
export function readNativeFacadePng(png,width,height){
 assert(Buffer.isBuffer(png)&&png.length>10000&&png.length<=20_000_000&&png.subarray(0,8).equals(sig),'actual facade PNG required');
 assert(Number.isInteger(width)&&Number.isInteger(height)&&width>=300&&height>=300&&width*height<=4_000_000,'real facade framebuffer dimensions required');
 let offset=8,idat;for(const expected of ['IHDR','IDAT','IEND']){
  assert(offset+12<=png.length,'native PNG chunk missing');const n=png.readUInt32BE(offset),end=offset+12+n;
  assert(end<=png.length,'native PNG truncated chunk');const type=png.subarray(offset+4,offset+8),data=png.subarray(offset+8,offset+8+n);
  assert.equal(type.toString('ascii'),expected,'native PNG chunk order invalid');assert.equal(png.readUInt32BE(offset+8+n),crc32(png.subarray(offset+4,offset+8+n)),'native PNG CRC mismatch');
  if(expected==='IHDR'){assert.equal(n,13);assert.equal(data.readUInt32BE(0),width);assert.equal(data.readUInt32BE(4),height);assert.deepEqual([...data.subarray(8)],[8,6,0,0,0],'native unscaled RGBA8 PNG required');}
  else if(expected==='IDAT'){assert(n>0);idat=data;}
  else assert.equal(n,0);offset=end;
 }
 assert.equal(offset,png.length,'native PNG unexpected trailing bytes');const stride=width*4,expectedBytes=(stride+1)*height,rows=inflateSync(idat,{maxOutputLength:expectedBytes});assert.equal(rows.length,expectedBytes,'native PNG raster length mismatch');
 const raw=Buffer.allocUnsafe(width*height*4);for(let y=0;y<height;y++){const start=y*(stride+1);assert.equal(rows[start],0,'native PNG changed row filter');rows.copy(raw,(height-1-y)*stride,start+1,start+stride+1);}
 return raw;
}

export function verifyFacadeReceipt(receipt,png,key,sourceSha,sourceRunId){
 assert(CASES.includes(key),'unknown facade case');assert(/^[a-f0-9]{40}$/.test(sourceSha),'exact workflow source SHA required');
 assert(typeof sourceRunId==='string'&&/^\d+$/.test(sourceRunId),'exact workflow run ID required');
 assert(receipt?.sourceSha===sourceSha&&receipt?.sourceRunId===sourceRunId&&receipt?.case===key,'stale, foreign or mismatched facade receipt');
 assert(receipt.renderer===RENDERER&&receipt.mode===MODE&&receipt.testOnlyFixedSolarTime===true,'facade receipt renderer/quality differs');
 assert(Array.isArray(receipt.evidence)&&receipt.evidence.length===1,'one complete case receipt required');
 const row=receipt.evidence[0],label=key.startsWith('noon-')?'noon':'night',enabled=key.endsWith('-candidate'),daylight=label==='noon'?1:.25;
 assert(row?.label===label&&row.enabled===enabled&&row.output==='facade-review-'+key+'.png','facade evidence case/output differs');
 assert(Number.isInteger(row.triangles)&&row.triangles>1000,'nonempty original facade geometry required');
 assert(Array.isArray(row.ms)&&row.ms.length>=3&&row.ms.length<=12&&row.ms.every(t=>Number.isFinite(t)&&t>0),'real facade timing samples required');
 const asc=row.ms.slice().sort((a,b)=>a-b);assert.equal(row.p50Ms,(asc[Math.floor((asc.length-1)/2)]+asc[Math.floor(asc.length/2)])/2,'facade p50 differs from original timing samples');assert.equal(row.p95Ms,asc[Math.ceil(asc.length*.95)-1],'facade p95 differs from original timing samples');
 const t=row.timedSceneState,c=row.capture;assert(t&&c,'complete timed and captured scene required');
 assert(c.source==='actual fresh default WebGL framebuffer; excludes DOM and independent label overlays','actual native default framebuffer source required');
 assert(c.label===label&&c.enabled===enabled&&c.triangles===row.triangles,'capture case or geometry differs');
 assert(c.quality==='quality'&&c.renderMode==='quality'&&c.cameraMode==='follow'&&c.mutationCount>=1,'fresh quality follow facade frame required');
 assert(t.quality==='quality'&&t.renderMode==='quality'&&t.cameraMode==='follow'&&t.glError===0,'actual timed quality facade state required');
 assert(Number.isFinite(t.daylight)&&Math.abs(t.daylight-daylight)<=.001&&Number.isFinite(c.daylight)&&Math.abs(c.daylight-daylight)<=.001,'actual fixed solar light required');
 assert(c.glBefore===0&&c.glAfter===0&&c.framebufferBinding==='default','default framebuffer and GL0 required');
 assertFacadeSceneState(c.sceneState,t);assert(finiteArray(c.cameraEye,3)&&c.cameraEye.every((v,i)=>v===c.sceneState.cameraEye[i]),'captured camera differs from shader state');
 const {width,height,clip,renderDpr}=c;assert(clip&&['x','y','width','height'].every(k=>Number.isFinite(clip[k]))&&clip.width>=300&&clip.height>=300,'native facade clip invalid');
 assert(c.renderPixels===`${width}x${height}`&&t.renderPixels===c.renderPixels,'actual HD raster differs between timing and capture');
 assert(width>=clip.width-1&&height>=clip.height-1&&width<=1920&&height<=1200&&Number.isFinite(renderDpr)&&Math.abs(renderDpr-width/clip.width)<=.003,'native HD dimensions inconsistent with CSS clip');
 assert(hex64(c.pngSha256)&&sha(png)===c.pngSha256,'actual native PNG SHA mismatch');const raw=readNativeFacadePng(png,width,height);
 assert(hex64(c.rgbaSha256)&&sha(raw)===c.rgbaSha256,'actual native raw RGBA SHA mismatch');assert.deepEqual(framePixelEvidence(raw,width,height),c.pixels,'native pixel evidence differs from PNG');
 return row;
}

export async function collectFacadeReview(input,sourceSha,sourceRunId){
 const names=(await readdir(input,{withFileTypes:true})).map(e=>{assert(e.isDirectory()&&!e.isSymbolicLink(),'unexpected facade artifact item');return e.name}).sort(),expected=CASES.map(c=>'facade-case-'+c).sort();assert.deepEqual(names,expected,'all four exact facade artifact directories required');
 const evidence=[];for(const key of CASES){const dir=join(input,'facade-case-'+key),name='facade-review-'+key+'.png',files=(await readdir(dir,{withFileTypes:true})).map(e=>{assert(e.isFile()&&!e.isSymbolicLink(),'unexpected facade artifact entry');return e.name}).sort();assert.deepEqual(files,[name,'facade-review-proof.json'].sort(),'exact case PNG and receipt required');
  const receiptPath=join(dir,'facade-review-proof.json'),pngPath=join(dir,name);assert((await stat(receiptPath)).size<=1_000_000,'oversize facade receipt');assert((await stat(pngPath)).size<=20_000_000,'oversize native PNG');const receipt=JSON.parse(await readFile(receiptPath,'utf8')),png=await readFile(pngPath);evidence.push(verifyFacadeReceipt(receipt,png,key,sourceSha,sourceRunId));
 }
 assert(evidence.length===4&&evidence.every(v=>v.triangles===evidence[0].triangles),'geometry changed during review');return {renderer:RENDERER,mode:MODE,testOnlyFixedSolarTime:true,evidence};
}

export async function aggregateFacadeReview(input,output,sourceSha,sourceRunId){
 // Validate ALL artifacts before writing the canonical, backwards-compatible proof.
 const proof=await collectFacadeReview(input,sourceSha,sourceRunId);await mkdir(output,{recursive:false});
 for(const row of proof.evidence){const key=row.label+'-'+(row.enabled?'candidate':'baseline');await copyFile(join(input,'facade-case-'+key,row.output),join(output,row.output));assert.equal(sha(await readFile(join(output,row.output))),row.capture.pngSha256,'copied native PNG SHA mismatch');}
 await writeFile(join(output,'facade-review-proof.json'),JSON.stringify(proof,null,2));return proof;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 assert.equal(process.argv.length,6,'usage: verify-facade-review INPUT OUTPUT EXACT_SOURCE_SHA EXACT_RUN_ID');const proof=await aggregateFacadeReview(...process.argv.slice(2));console.log('FACADE REVIEW '+JSON.stringify(proof));
}
