import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {STAR_SKY,starSkyBasis,equatorialDirection,equatorialToWorld,worldToStarUV,openStarSkyTexture} from '../public/game/city-star-sky.mjs';
const assets=new URL('../public/game/assets/stars/',import.meta.url);
const bytes=name=>readFileSync(new URL(name,assets));
const sha=b=>createHash('sha256').update(b).digest('hex');
function splitCsv(s){const out=[];let v='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){v+='"';i++}else q=!q}else if(c===','&&!q){out.push(v);v=''}else v+=c}assert(!q);out.push(v);return out}
const rows=bytes('hyg-v41-mag6.csv').toString('utf8').trimEnd().split('\n').slice(1).map(splitCsv);
const find=name=>rows.find(r=>r[2]===name);
test('verified HYG derivative retains all 5070 exact catalog positions and documented license',()=>{
 assert.equal(sha(bytes('hyg-v41-mag6.csv')),'b3a22cec5a43a9e655eb965adfb0e128f8fb536d64d1d450262aa1961d176e2f');
 assert.equal(sha(bytes('hyg-v41-mag6.png')),STAR_SKY.atlasSha256);
 assert.equal(rows.length,STAR_SKY.count);assert.equal(new Set(rows.map(r=>r[0])).size,5070);
 for(const r of rows){assert.equal(r.length,7);assert(+r[0]>0);assert(r[2]!=='Sol');assert(+r[3]>=0&&+r[3]<24);assert(Math.abs(+r[4])<=90&&+r[5]<=6)}
 assert.deepEqual(find('Polaris'),['11734','11767','Polaris','2.52975','89.264109','1.97','0.636']);
 assert.deepEqual(find('Sirius'),['32263','32349','Sirius','6.752481','-16.716116','-1.44','0.009']);
 assert.equal(rows.filter(r=>!r[6]).length,23);
 assert(bytes('NOTICE.txt').toString().includes(STAR_SKY.sourceBlob));assert(bytes('LICENSE-HYG.md').toString().includes('by-sa/4.0'));
});
test('real equatorial projection has correct north pole and zenith, and all source stars round-trip',()=>{
 const zenith=equatorialToWorld(6,STAR_SKY.latitudeDeg,0);assert(Math.abs(zenith[0])<1e-6&&Math.abs(zenith[1]-1)<1e-6&&Math.abs(zenith[2])<1e-6);
 const pole=equatorialToWorld(0,90,0),phi=STAR_SKY.latitudeDeg*Math.PI/180;
 assert(Math.abs(pole[0])<1e-6&&Math.abs(pole[1]-Math.sin(phi))<1e-6&&Math.abs(pole[2]+Math.cos(phi))<1e-6);
 assert.deepEqual([...starSkyBasis(0)],[...starSkyBasis(24)]);
 for(const r of rows)for(const hour of [0,6,18]){
  const w=equatorialToWorld(+r[3],+r[4],hour),uv=worldToStarUV(w,hour),u=+r[3]/24,v=(90-+r[4])/180;
  const du=Math.min(Math.abs(uv[0]-u),1-Math.abs(uv[0]-u));
  assert(du<1e-5&&Math.abs(uv[1]-v)<1e-6,'wrong real star direction');
 }
 const dirs=['Mintaka','Alnilam','Alnitak'].map(name=>{const r=find(name);return equatorialDirection(+r[3],+r[4])});
 const distance=(a,b)=>Math.acos(a.reduce((s,x,i)=>s+x*b[i],0))*180/Math.PI;
 assert(distance(dirs[0],dirs[1])>1&&distance(dirs[0],dirs[1])<2);assert(distance(dirs[1],dirs[2])>1&&distance(dirs[1],dirs[2])<2);
});
function decodeRGB(png){
 assert.equal(png.readUInt32BE(16),STAR_SKY.width);assert.equal(png.readUInt32BE(20),STAR_SKY.height);assert.equal(png[24],8);assert.equal(png[25],2);
 const idat=[];for(let off=8;off<png.length;){const n=png.readUInt32BE(off),type=png.toString('ascii',off+4,off+8);if(type==='IDAT')idat.push(png.subarray(off+8,off+8+n));off+=n+12}
 const raw=inflateSync(Buffer.concat(idat)),stride=STAR_SKY.width*3,out=Buffer.alloc(stride*STAR_SKY.height);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};
 for(let y=0;y<STAR_SKY.height;y++){const f=raw[y*(stride+1)],o=y*stride;for(let x=0;x<stride;x++){
  const a=x>=3?out[o+x-3]:0,b=y?out[o+x-stride]:0,c=y&&x>=3?out[o+x-stride-3]:0;
  out[o+x]=(raw[y*(stride+1)+x+1]+(f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c)))&255
 }}
 return out;
}
test('lossless atlas contains nonzero measured star spots at all source coordinates',()=>{
 const pixels=decodeRGB(bytes('hyg-v41-mag6.png')),W=STAR_SKY.width,H=STAR_SKY.height;
 const pixel=(x,y)=>{const k=(y*W+((x%W+W)%W))*3;return Math.max(pixels[k],pixels[k+1],pixels[k+2])};
 for(const r of rows){
  const x=Math.floor(+r[3]/24*W),y=Math.max(0,Math.min(H-1,Math.floor((90-+r[4])/180*H)));
  let found=0;for(let v=Math.max(0,y-1);v<=Math.min(H-1,y+1);v++)for(let u=x-1;u<=x+1;u++)found=Math.max(found,pixel(u,v));
  assert(found>0,'Missing measured star '+r[0]);
 }
});
function mock({max=2048,units=8}={}){
 const gl={},keys=['MAX_TEXTURE_IMAGE_UNITS','MAX_TEXTURE_SIZE','TEXTURE0','ACTIVE_TEXTURE','TEXTURE_2D','RGB','UNSIGNED_BYTE','TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER','LINEAR','TEXTURE_WRAP_S','TEXTURE_WRAP_T','REPEAT','CLAMP_TO_EDGE','UNPACK_FLIP_Y_WEBGL','UNPACK_COLORSPACE_CONVERSION_WEBGL','NONE'];
 keys.forEach((s,i)=>gl[s]=100+10*i);const state=new Map([[gl.MAX_TEXTURE_IMAGE_UNITS,units],[gl.MAX_TEXTURE_SIZE,max],[gl.ACTIVE_TEXTURE,gl.TEXTURE0+3],[gl.UNPACK_FLIP_Y_WEBGL,true],[gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,42]]),calls=[];
 gl.getParameter=k=>state.get(k);gl.createTexture=()=>({});gl.activeTexture=k=>state.set(gl.ACTIVE_TEXTURE,k);gl.bindTexture=()=>{};
 gl.texImage2D=(...a)=>calls.push(a);gl.texParameteri=()=>{};gl.pixelStorei=(k,v)=>state.set(k,v);
 gl.isContextLost=()=>false;gl.deleteTexture=()=>calls.push('delete');gl.uniform1i=(k,v)=>state.set(k,v);gl.uniform1f=(k,v)=>state.set(k,v);gl.uniformMatrix3fv=(k,t,v)=>state.set(k,v);
 return {gl,state,calls};
}
test('one bounded same-origin RGB texture on free unit6; no fake star fallback, lifecycle and pixel state restored',()=>{
 let b=mock({max:1024});assert.equal(openStarSkyTexture(b.gl),null);
 b=mock({units:6});assert.equal(openStarSkyTexture(b.gl),null);
 b=mock();const image={naturalWidth:2048,naturalHeight:1024},sky=openStarSkyTexture(b.gl,()=>image);
 assert(image.src.endsWith('/assets/stars/hyg-v41-mag6.png'));assert.equal(sky.status().ready,false);
 assert.equal(sky.bind('sampler','valid','basis',0),false);
 image.onload();assert.equal(sky.status().stars,5070);assert.equal(sky.bind('sampler','valid','basis',8),true);
 assert.equal(b.state.get('sampler'),6);assert.equal(b.state.get(b.gl.ACTIVE_TEXTURE),b.gl.TEXTURE0+3);
 assert.equal(b.state.get(b.gl.UNPACK_FLIP_Y_WEBGL),true);assert.equal(b.state.get(b.gl.UNPACK_COLORSPACE_CONVERSION_WEBGL),42);
 assert.equal(sky.bind('sampler','valid','basis',8,false),false);sky.dispose();assert.equal(sky.status().ready,false);
 assert.equal(image.onload,null);
});
test('actual sky shader uses bounded distant-ray normalization and only the catalog for stars',()=>{
 const shader=readFileSync(new URL('../public/game/city-visuals.mjs',import.meta.url),'utf8');
 assert(shader.includes('normalize(skyDelta/max(1.,max(abs(skyDelta.x),max(abs(skyDelta.y),abs(skyDelta.z)))))'));
 assert(shader.includes('texture2D(starSkyMap,starUV)'));
 assert(shader.includes('daylight<.42&&ray.y>0.'));
 assert(shader.includes('clearSky=(1.-starOcclusion)'));
 assert(!shader.includes('hash(floor(ray*320.))'));
 assert(!shader.includes('vec3 grid=ray*310.'));
});
test('measured magnitudes and colour index produce differentiated luminous star cores',()=>{
 const pixels=decodeRGB(bytes('hyg-v41-mag6.png')),W=STAR_SKY.width,H=STAR_SKY.height;
 const peak=r=>{const x=Math.floor(+r[3]/24*W),y=Math.floor((90-+r[4])/180*H);let best=[0,0,0];for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){if(j<0||j>=H)continue;const k=(j*W+((i%W+W)%W))*3,c=[pixels[k],pixels[k+1],pixels[k+2]];if(Math.max(...c)>Math.max(...best))best=c}return best};
 const hot=peak(find('Rigel')),warm=peak(find('Betelgeuse')),bright=peak(find('Sirius'));
 assert(hot[2]>hot[0],'measured negative B−V yields cool tint');assert(warm[0]>warm[2],'measured positive B−V yields warm tint');
 const faint=rows.filter(r=>+r[5]>5.8).slice(0,100).map(r=>Math.max(...peak(r))).sort((a,b)=>a-b);
 assert(Math.max(...bright)>faint[50]*2,'bright source core exceeds faint median');
});
