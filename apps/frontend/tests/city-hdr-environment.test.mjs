import test from 'node:test';
import assert from 'node:assert/strict';
import {HDR_PROBE_WIDTH as W,HDR_PROBE_HEIGHT as H,HDR_PROBE_RANGE,hdrDirection,hdrRadiance,encodeHdrRGBM,decodeHdrRGBM,buildHdrProbe,openHdrEnvironment} from '../public/game/city-hdr-environment.mjs';
test('lat-long directions match shader convention and wrap seamlessly',()=>{
 for(const v of [0,.15,.5,.75,1]){const a=hdrDirection(0,v),b=hdrDirection(1,v);assert(Math.abs(Math.hypot(...a)-1)<1e-8);assert(Math.hypot(...a.map((x,i)=>x-b[i]))<1e-8);}
 assert.deepEqual(hdrDirection(0,.5),[1,0,0]);assert(Math.abs(hdrDirection(.25,.5)[2]-1)<1e-8);
});
test('RGBM radiance roundtrip retains highlights above 1 and bounds malformed input',()=>{
 for(const c of [[0,0,0],[.02,.08,.2],[1.2,3.8,7.1],[8,8,8]]){
  const packed=encodeHdrRGBM(c),decoded=decodeHdrRGBM(packed);assert(packed.every(v=>Number.isInteger(v)&&v>=0&&v<=255));assert(decoded.every((x,i)=>Math.abs(x-c[i])<=HDR_PROBE_RANGE/255+.001));
 }
 assert(encodeHdrRGBM([NaN,Infinity,-5]).every(Number.isFinite));
});
test('probe contains an actual HDR sun, night falls to low radiance, cloud scatters sunlight',()=>{
 const sun=[.7071068,.7071068,0],options={sunDir:sun,daylight:1,cloud:0};
 const peak=hdrRadiance(sun,options),away=hdrRadiance([-sun[0],sun[1],0],options),night=hdrRadiance(sun,{...options,daylight:0});
 assert(Math.max(...peak)>3);assert(Math.max(...peak)>Math.max(...away)*3);assert(Math.max(...night)<Math.max(...peak)*.20);
 const a=buildHdrProbe(options),b=buildHdrProbe({...options,cloud:.9});
 assert.equal(a.length,W*H*4);assert.deepEqual(a,buildHdrProbe(options));assert.notDeepEqual(a,b);let max=0;for(let i=0;i<a.length;i+=4)max=Math.max(max,...decodeHdrRGBM(a.subarray(i,i+4)));assert(max>1);
});
function glMock(){
 let active=100,uploads=0,deleted=0,available=8,contexts=false,valid=0;
 const gl={TEXTURE0:100,TEXTURE_2D:1,RGBA:2,UNSIGNED_BYTE:3,MAX_TEXTURE_IMAGE_UNITS:4,ACTIVE_TEXTURE:5,TEXTURE_MIN_FILTER:6,TEXTURE_MAG_FILTER:7,TEXTURE_WRAP_S:8,TEXTURE_WRAP_T:9,LINEAR:10,REPEAT:11,CLAMP_TO_EDGE:12,
 createTexture:()=>({}),deleteTexture(){deleted++},getParameter(x){return x===4?available:active},activeTexture(x){active=x},bindTexture(){},texImage2D(){uploads++},texParameteri(){},uniform1i(){},uniform1f(_l,v){valid=v},isContextLost(){return contexts}};
 return {gl,stats:()=>({active,uploads,deleted,valid}),limited:()=>available=2,lost:()=>contexts=true};
}
test('WebGL1 probe updates at bounded cadence, uses separate unit, disables and disposes cleanly',()=>{
 let time=0;const m=glMock(),p=openHdrEnvironment(m.gl,{now:()=>time});assert(p);
 assert.equal(p.bind(1,2,{daylight:.8},true),false);assert.equal(p.status().pendingRows,2);for(let i=1;i<32;i++)p.bind(1,2,{daylight:.8},true);assert.equal(m.stats().uploads,2);assert.equal(m.stats().active,100);assert.equal(p.status().uploads,1);
 time=1000;p.bind(1,2,{daylight:.9},true);assert.equal(m.stats().uploads,2);
 time=2100;p.bind(1,2,{daylight:.9},true);assert.equal(m.stats().uploads,2);for(let i=1;i<32;i++)p.bind(1,2,{daylight:.9},true);assert.equal(m.stats().uploads,3);
 time=2200;p.bind(1,2,{daylight:.7},true,'film');assert.equal(m.stats().uploads,4);
 assert.equal(p.bind(1,2,{},false),false);assert.equal(m.stats().valid,0);assert.equal(m.stats().uploads,4);
 p.dispose();p.dispose();assert.equal(m.stats().deleted,1);assert.equal(p.bind(1,2,{},true),false);
 const limited=glMock();limited.limited();assert.equal(openHdrEnvironment(limited.gl),null);
});
