import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync,inflateSync} from 'node:zlib';
import {encodeBottomUpRgbaPng,framePixelEvidence,nativeVehicleProof} from '../scripts/check-game-native-frame-proof.mjs';

function imageData(png){assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');let i=8,idat=[];while(i<png.length){const n=png.readUInt32BE(i),type=png.toString('ascii',i+4,i+8),data=png.subarray(i+8,i+8+n);if(type==='IDAT')idat.push(data);i+=n+12}return inflateSync(Buffer.concat(idat))}
test('native bottom-up RGBA becomes top-down lossless PNG without resampling or changing any pixel',()=>{const bottom=[1,2,3,255,4,5,6,255],top=[7,8,9,255,10,11,12,255],raw=Buffer.from([...bottom,...top]),png=encodeBottomUpRgbaPng(raw,2,2);assert.equal(png.readUInt32BE(16),2);assert.equal(png.readUInt32BE(20),2);assert.deepEqual([...imageData(png)],[0,...top,0,...bottom]);assert.throws(()=>encodeBottomUpRgbaPng(raw,3,2));});
function syntheticFixture(){// UNIT FIXTURE ONLY. Never a browser artifact or a proof of gameplay.
 const width=1440,height=500,raw=Buffer.alloc(width*height*4);let s=12345;for(let i=0;i<raw.length;i+=4){s=(Math.imul(s,1664525)+1013904223)|0;raw[i]=s&255;raw[i+1]=(s>>>8)&255;raw[i+2]=(s>>>16)&255;raw[i+3]=255;}
 const clip={x:0,y:140,width,height};return{raw,clip,capture:{width,height,clip,heroCount:1,cameraMode:'follow',cameraEye:[1,2,3],geometry:500,glBefore:0,glAfter:0,framebufferBinding:'default',mutationCount:1,quality:'quality',compressed:deflateSync(raw).toString('base64')}};
}
test('rich opaque fixture validates and all meaningful gate failures are rejected',()=>{const {raw,clip,capture}=syntheticFixture(),{png,metadata}=nativeVehicleProof(capture,clip);assert(png.length>10000);assert.equal(metadata.width,1440);assert.equal(metadata.height,500);assert(metadata.pixels.distinctRgb>=16);assert.equal(metadata.pixels.opaqueFraction,1);const scan=imageData(png);assert.deepEqual(scan.subarray(1,1+1440*4),raw.subarray(raw.length-1440*4));assert.deepEqual(scan.subarray((1440*4+1)*499+1),raw.subarray(0,1440*4));
 for(const bad of [{heroCount:0},{quality:'performance'},{mutationCount:0},{glBefore:1280},{glAfter:1282},{framebufferBinding:'offscreen'},{geometry:0},{cameraMode:'wide'},{cameraEye:[0,1]},{clip:{...clip,y:150}},{width:100, height:100},{compressed:'x'}])assert.throws(()=>nativeVehicleProof({...capture,...bad},clip),JSON.stringify(bad));
 const blank=Buffer.alloc(raw.length);assert.throws(()=>framePixelEvidence(blank,1440,500));for(let i=3;i<blank.length;i+=4)blank[i]=255;assert.throws(()=>framePixelEvidence(blank,1440,500));assert.throws(()=>nativeVehicleProof({...capture,compressed:deflateSync(blank).toString('base64')},clip));
});
