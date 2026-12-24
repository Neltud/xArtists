import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {ashlarAtlas,SIZE,WIDTH_METRES,HEIGHT_METRES} from '../scripts/generate-street-masonry.mjs';
import {streetAshlarPath,openStreetAshlarTexture} from '../public/game/city-material-texture.mjs';
import {materialColor} from '../public/game/city-luxury.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {fragmentSource} from '../public/game/city-visuals.mjs';

test('original seamless numeric RGB8 ashlar atlas exactly matches reproducible generated fields',()=>{
 const bytes=readFileSync(streetAshlarPath),chunks=[];let offset=8,header,payload;
 assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 while(offset<bytes.length){const count=bytes.readUInt32BE(offset),name=bytes.toString('ascii',offset+4,offset+8),data=bytes.subarray(offset+8,offset+8+count);chunks.push(name);if(name==='IHDR')header=data;if(name==='IDAT')payload=data;offset+=12+count;}
 assert.deepEqual(chunks,['IHDR','IDAT','IEND']); // no colour profile/gamma conversion
 assert.equal(header.readUInt32BE(0),SIZE);assert.equal(header.readUInt32BE(4),SIZE);assert.equal(header[8],8);assert.equal(header[9],2);assert(bytes.length<400000);
 const scan=inflateSync(payload),decoded=new Uint8Array(SIZE*SIZE*3),row=SIZE*3;assert.equal(scan.length,(row+1)*SIZE);
 for(let y=0;y<SIZE;y++){const start=y*(row+1);assert.equal(scan[start],1);for(let x=0;x<row;x++){const i=y*row+x;decoded[i]=(scan[start+x+1]+(x>=3?decoded[i-3]:0))&255;}}
 const a=ashlarAtlas(),{pixels,albedo,heights}=a;assert.deepEqual(decoded,pixels);
 assert.equal(WIDTH_METRES,2.4);assert.equal(HEIGHT_METRES,1.2);
 const px=(u,v)=>Math.floor(v*SIZE)*SIZE+Math.floor(u*SIZE);
 // Four staggered courses: at the same horizontal coordinate, one joint and
 // one stone face. Real height field rather than black lines baked in.
 const joint=px(.001,.12),stone=px(.13,.12),stagger=px(.001,.37);
 assert(albedo[joint]<albedo[stone]-30);assert(heights[joint]<heights[stone]-.008);
 assert(heights[stagger]>heights[joint]+.008);
 let slope=0,neutral=0;
 for(let i=0;i<pixels.length;i+=3){const nx=pixels[i+1]/255*2-1,ny=pixels[i+2]/255*2-1;assert(Math.hypot(nx,ny)<=1.005);if(Math.hypot(nx,ny)>.2)slope++;if(Math.hypot(nx,ny)<.04)neutral++;}
 assert(slope>5000&&neutral>10000);
 // Both dimensions wrap continuously. Central differences in the generator
 // include opposing edges, so no artificial tile-edge cliffs.
 for(let i=0;i<SIZE;i++){assert(Math.abs(heights[i*SIZE]-heights[i*SIZE+SIZE-1])<.006);assert(Math.abs(heights[i]-heights[(SIZE-1)*SIZE+i])<.006);}
});

test('packed texture uses fixed unit 2, no colour transform, validates dimensions and has neutral fail-closed fallback',()=>{
 const marks=[],state=new Map([[2,0],[12,17],[13,true]]);let dead=false,lost=false,throwUpload=false;
 const gl={TEXTURE2:2,ACTIVE_TEXTURE:2,TEXTURE_2D:3,RGB:4,UNSIGNED_BYTE:5,TEXTURE_MIN_FILTER:6,LINEAR:7,TEXTURE_MAG_FILTER:8,LINEAR_MIPMAP_LINEAR:9,TEXTURE_WRAP_S:10,TEXTURE_WRAP_T:11,UNPACK_COLORSPACE_CONVERSION_WEBGL:12,UNPACK_FLIP_Y_WEBGL:13,REPEAT:14,NONE:0,
  createTexture:()=>({}),getParameter:x=>state.get(x),activeTexture:x=>state.set(2,x),bindTexture:()=>{},texImage2D:(...a)=>{if(throwUpload)throw Error('upload');marks.push(['image',a.length,state.get(12),state.get(13),a.at(-1)])},
  pixelStorei:(x,v)=>state.set(x,v),texParameteri:()=>{},generateMipmap:()=>marks.push('mips'),isContextLost:()=>lost,deleteTexture:()=>{dead=true},uniform1i:(_l,x)=>marks.push(['unit',x]),uniform1f:(_l,x)=>marks.push(['ready',x])};
 const image={},surface=openStreetAshlarTexture(gl,()=>image);assert.match(image.src,/assets\/materials\/street-ashlar\.png$/);assert.equal(image.src,streetAshlarPath.href);
 assert.deepEqual([...marks[0].at(-1)],[184,128,128]);surface.bind({},{});assert.deepEqual(marks.slice(-2),[['unit',2],['ready',0]]);
 image.naturalWidth=511;image.naturalHeight=512;image.onload();surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',0]);
 image.naturalWidth=512;lost=true;image.onload();surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',0]);lost=false;
 throwUpload=true;image.onload();surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',0]);assert.equal(state.get(12),17);assert.equal(state.get(13),true);throwUpload=false;
 image.onload();surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',1]);assert(marks.includes('mips'));const upload=marks.findLast(m=>Array.isArray(m)&&m[0]==='image');assert.deepEqual(upload.slice(2,4),[0,false]);assert.equal(state.get(12),17);assert.equal(state.get(13),true);assert.equal(state.get(2),0);
 surface.dispose();assert(dead&&image.onload===null&&image.onerror===null);
});

test('selected exterior signature masonry keeps dedicated heritage landmarks and geometry budgets intact',()=>{
 const selected=[];for(const b of buildings){const g=signatureBuilding(b);if(g.materials[0].kind==='ashlar')selected.push(b.id);assert(g.parts.reduce((n,p)=>n+p.i.length/3,0)<=2500);}
 assert(selected.length>=18&&selected.length<45);for(const id of ['dao','venues','museum','hatom'])assert(!selected.includes(id));
 assert.deepEqual(materialColor([.6,.5,.4],'ashlar').material,[22,.83,0]);
 // The texture affects real shading only in near, exterior, quality-mode
 // masonry, with a cheap fallback. It must precede the direct lighting terms.
 assert.equal([...fragmentSource.matchAll(/texture2D\(streetAshlarMap/g)].length,1);
 assert.match(fragmentSource,/kind>21\.5&&kind<22\.5&&horizontal<\.45&&interior<\.5&&fineFade>\.01/);
 assert(fragmentSource.indexOf('n=normalize(n*sqrt')<fragmentSource.indexOf('float ndl='));
 const engine=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');assert.match(engine,/streetAshlar=openStreetAshlarTexture\(gl\)/);assert.match(engine,/streetAshlar\?\.dispose\(\)/);
});
