import test from 'node:test';
import assert from 'node:assert/strict';
import {openLimestoneTexture,limestonePath} from '../public/game/city-material-texture.mjs';
test('the hero texture is optional, power-of-two and restores the active unit',()=>{
 const marks=[];
 let active=0,dead=false;
 const gl={TEXTURE1:1,ACTIVE_TEXTURE:2,TEXTURE_2D:3,RGBA:4,UNSIGNED_BYTE:5,TEXTURE_MIN_FILTER:6,LINEAR:7,TEXTURE_MAG_FILTER:8,LINEAR_MIPMAP_LINEAR:9,
  createTexture:()=>({}),getParameter:()=>active,activeTexture:u=>{active=u},bindTexture:()=>{},texImage2D:(...a)=>marks.push(a.length),
  texParameteri:()=>{},generateMipmap:()=>marks.push('mips'),isContextLost:()=>false,deleteTexture:()=>{dead=true},
  uniform1i:(_loc,x)=>marks.push(['unit',x]),uniform1f:(_loc,x)=>marks.push(['ready',x])};
 const image={},surface=openLimestoneTexture(gl,()=>image);
 assert.equal(image.src,limestonePath.href);assert.match(image.src,/assets\/materials\/museum-limestone\.webp$/);
 surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',0]);
 image.naturalWidth=300;image.naturalHeight=512;image.onload();
 surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',0]);
 image.naturalWidth=512;image.onload();
 surface.bind({},{});assert.deepEqual(marks.at(-1),['ready',1]);assert(marks.includes('mips'));assert.equal(active,0);
 surface.dispose();assert(dead&&image.onload===null);
});
