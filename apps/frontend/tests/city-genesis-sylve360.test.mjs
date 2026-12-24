import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {decodeGenesisPack} from '../public/game/city-genesis-npc.mjs';
import {sculptGenesisLot1Face} from '../public/game/city-genesis-lot1.mjs';
import {sculptSylve360} from '../public/game/city-genesis-sylve360.mjs';
import encoded from '../public/game/art/genesis-npc/xa-0136.mjs';
test('Sylve full-volume source-linked geometry, original face, 20-joint skin and LOD intact',()=>{
 const raw=gunzipSync(Buffer.from(encoded,'base64')),h=raw.readUInt32LE(4),meta=JSON.parse(raw.slice(8,8+h)),base=8+h;
 assert.equal(meta.original_sha256,'6d4f2b46cb652fb33936a3f264f6a1ca33c5cf0a3f171851a6b4835b996b81f1');
 const decoded=decodeGenesisPack(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),136);
 for(const [key,lod] of Object.entries(decoded.lods)){
  const old=meta.lods[key],v=Uint8Array.from(raw.slice(base+old.vertex.offset,base+old.vertex.offset+old.vertex.bytes)),i=Uint8Array.from(raw.slice(base+old.index.offset,base+old.index.offset+old.index.bytes)),face=sculptGenesisLot1Face(136,{vertex:v,index:new Uint16Array(i.buffer)},key==='near');
  assert.deepEqual(lod.vertex.slice(0,face.vertex.length),face.vertex);
  assert.deepEqual(lod,sculptSylve360(face,key==='near'));
  assert(lod.index.every(j=>j<lod.vertex.length/28&&lod.vertex[j*28+17]===0));
  assert(lod.count<= (key==='near'?105000:36000));assert(lod.vertex.length<=1200000);
  const view=new DataView(lod.vertex.buffer,lod.vertex.byteOffset,lod.vertex.byteLength),body=new Set();let back=0,leaf=0,hand=0,coat=0,leafMin=Infinity,leafMax=-Infinity;
  for(let o=face.vertex.length;o<lod.vertex.length;o+=28){const x=view.getInt16(o,true)/8192,y=view.getInt16(o+2,true)/8192,z=view.getInt16(o+4,true)/8192;
   assert(Math.abs(x)<.36&&y>.82&&y<1.94&&z>-.15&&z<.30,[x,y,z].join(','));
   const norm=Math.hypot(view.getInt8(o+6),view.getInt8(o+7),view.getInt8(o+8))/127;assert(norm>.97&&norm<1.03,String(norm));
   let sum=0;for(let j=0;j<4;j++){assert(lod.vertex[o+18+j]<20);sum+=lod.vertex[o+22+j];if(lod.vertex[o+22+j])body.add(lod.vertex[o+18+j])}assert.equal(sum,255);
   if(y>1.82){leaf++;leafMin=Math.min(leafMin,z);leafMax=Math.max(leafMax,z)}
   if(y>1.65&&z<.03&&y<1.82)back++;
   if(y<1.50&&y>1.02&&z<.04)coat++;
   if(y<.96&&Math.abs(x)>.23)hand++;
  }
  assert(back>100&&leaf>100&&leafMax-leafMin>.02&&coat>80);assert(body.has(5)&&body.has(2)&&body.has(3));if(key==='near')assert(hand>10&&body.has(9)&&body.has(13));
 }
 assert(decoded.lods.near.count>decoded.lods.far.count);
 assert.deepEqual(decoded.original,Uint8Array.from(raw.slice(base+meta.original.offset,base+meta.original.offset+meta.original.bytes)));
});
