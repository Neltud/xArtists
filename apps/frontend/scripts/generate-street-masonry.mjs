// Original xArtists procedural atlas. No source photographs, libraries, downloads,
// logos or third-party pixels. RGB channels pack neutral albedo, tangent normal X/Y.
// Generated deliberately without sRGB/gAMA metadata because channels are numeric.
import {deflateSync} from 'node:zlib';
import {writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
export const SIZE=512,WIDTH_METRES=2.4,HEIGHT_METRES=1.2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const mod=(n,p)=>(n%p+p)%p;
function hash(x,y,salt){let n=Math.imul(x+0x9e3779b9,0x85ebca6b)^Math.imul(y+salt,0xc2b2ae35);n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);return ((n^(n>>>16))>>>0)/4294967295;}
function periodicNoise(u,v,nx,ny,salt){const a=u*nx,b=v*ny,x=Math.floor(a),y=Math.floor(b),fx=smooth(a-x),fy=smooth(b-y);const h=(i,j)=>hash(mod(i,nx),mod(j,ny),salt);return mix(mix(h(x,y),h(x+1,y),fx),mix(h(x,y+1),h(x+1,y+1),fx),fy);}
// World tile: four staggered courses of ~60×30cm dressed ashlar, mortar ~15mm,
// softened/chipped edges and natural variation of neutral grey-beige stone.
export function ashlarAtlas(size=SIZE){
 if(!Number.isInteger(size)||size<64||size>1024)throw Error('Invalid original atlas size');
 const count=size*size,heights=new Float32Array(count),albedo=new Uint8Array(count),pixels=new Uint8Array(count*3);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,course=Math.floor(v*4),colCoord=u*4+(course%2)*.5,col=Math.floor(colCoord),fx=colCoord-col,fy=v*4-course;
  const block=hash(mod(col,4),course,71),broad=periodicNoise(u,v,8,4,91),grain=periodicNoise(u,v,32,20,131),pore=periodicNoise(u,v,128,64,179),high=hash(x,y,281);
  const edgeBase=Math.min(Math.min(fx,1-fx)*.6,Math.min(fy,1-fy)*.3),edge=edgeBase+(grain-.5)*.0045+(pore-.5)*.0015;
  const face=smooth((edge-.007)/.021); // mortar recessed ~11mm, bevel softly rounded over 21mm
  const mineral=.65*broad+.25*grain+.10*pore;
  const weather=periodicNoise(u,v,12,2,367); // subtle uneven vertical weather streaks
  const mortar=.53+(broad-.5)*.07+(high-.5)*.025;
  const stone=.81+(block-.5)*.14+(mineral-.5)*.15+(weather-.5)*.048+(high-.5)*.018;
  const chip=face*(1-face)*.022*(pore-.45); // small darker worn bevels, not drawn black outlines
  albedo[y*size+x]=Math.round(clamp(mix(mortar,stone,face)-chip)*255);
  const stoneRelief=(grain-.5)*.0018+(pore-.5)*.00048+(broad-.5)*.0024;
  heights[y*size+x]=face*(.012+block*.0016+stoneRelief)+(pore-.5)*.00028;
 }
 const h=(x,y)=>heights[mod(y,size)*size+mod(x,size)];
 const stepX=WIDTH_METRES/size,stepY=HEIGHT_METRES/size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(h(x+1,y)-h(x-1,y))/(2*stepX),dy=(h(x,y+1)-h(x,y-1))/(2*stepY),norm=Math.hypot(dx,dy,1),i=(y*size+x)*3;
  pixels[i]=albedo[y*size+x];pixels[i+1]=Math.round(clamp(-dx/norm*.5+.5)*255);pixels[i+2]=Math.round(clamp(-dy/norm*.5+.5)*255);
 }
 return {pixels,heights,albedo,width:size,height:size};
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function chunk(name,data){const label=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);let value=0xffffffff;for(const byte of [...label,...data])value=crcTable[(value^byte)&255]^(value>>>8);crc.writeUInt32BE((value^0xffffffff)>>>0);return Buffer.concat([len,label,data,crc]);}
export function ashlarPNG(size=SIZE){
 const {pixels,width,height}=ashlarAtlas(size),header=Buffer.alloc(13),row=width*3,scan=Buffer.alloc((row+1)*height);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2; // numeric RGB8, no profile/gamma chunks
 // Standard PNG Sub-filter; lossless, small, deterministic with zlib.
 for(let y=0;y<height;y++){const base=y*(row+1);scan[base]=1;for(let x=0;x<row;x++){const i=y*row+x;scan[base+1+x]=(pixels[i]-(x>=3?pixels[i-3]:0)+256)&255;}}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(scan,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const file=fileURLToPath(new URL('../public/game/assets/materials/street-ashlar.png',import.meta.url));mkdirSync(dirname(file),{recursive:true});const bytes=ashlarPNG();writeFileSync(file,bytes);console.log(`Original packed ashlar RGB atlas: ${SIZE}×${SIZE}, ${bytes.length} bytes.`);}
