import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {decodeGenesisPack,genesisCharacter,genesisRoster} from '../public/game/city-genesis-npc.mjs';
import {sculptGenesisLot1Face} from '../public/game/city-genesis-lot1.mjs';
import {isNacreCoutureSource,sculptNacreCouture} from '../public/game/city-genesis-nacre-couture.mjs';
import encoded from '../public/game/art/genesis-npc/xa-0176.mjs';
test('Nacre: source locked anatomical near LOD, weighted tailoring, exact previous far geometry and all animation clips',()=>{
 const raw=gunzipSync(Buffer.from(encoded,'base64')),h=raw.readUInt32LE(4),meta=JSON.parse(raw.subarray(8,8+h).toString()),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
 assert(isNacreCoutureSource(meta));assert(!isNacreCoutureSource({...meta,id:95}));assert(!isNacreCoutureSource({...meta,original_sha256:'0'.repeat(64)}));assert(!isNacreCoutureSource({...meta,lods:{...meta.lods,near:{...meta.lods.near,source_sha256:'0'.repeat(64)}}}));
 const pack=decodeGenesisPack(buf,176),near=pack.lods.near,far=pack.lods.far;
 const hash=createHash('sha256');hash.update(far.vertex);hash.update(new Uint8Array(far.index.buffer));assert.equal(hash.digest('hex'),'3aaaba27d06c04bfb0dcb112a64182b95309466b123931491df4696abc3a8e4b','exact e399166 far vertex/index bytes');
 assert.equal(far.index.length/3,10575);assert(near.index.length/3<35000);assert(near.vertex.length<=1200000);assert(near.vertex.length/28<65536);
 const old=meta.lods.near,vertex=Uint8Array.from(raw.subarray(8+h+old.vertex.offset,8+h+old.vertex.offset+old.vertex.bytes)),idx=Uint8Array.from(raw.subarray(8+h+old.index.offset,8+h+old.index.offset+old.index.bytes)),face=sculptGenesisLot1Face(176,{vertex,index:new Uint16Array(idx.buffer)},true);
 assert.deepEqual(near.vertex.slice(0,face.vertex.length),face.vertex);assert.equal(sculptNacreCouture(far,false),far);
 assert.equal(genesisCharacter('museum-guest-e').name,'Nacre');assert.equal(genesisRoster('museum-guest-e').index,176);assert.equal(pack.sourceHash,meta.original_sha256);
 const count=near.vertex.length/28,view=new DataView(near.vertex.buffer,near.vertex.byteOffset,near.vertex.byteLength);let torso=0,weights=0,braid=0,pale=0,metal=0;
 assert(near.index.every(i=>i<count&&near.vertex[i*28+17]===0));
 for(let i=face.vertex.length/28;i<count;i++){
  const o=i*28,y=view.getInt16(o+2,true)/8192,z=view.getInt16(o+4,true)/8192,nb=Math.hypot(view.getInt8(o+6),view.getInt8(o+7),view.getInt8(o+8))/127;
  assert(nb>.97&&nb<1.03);assert.equal([...near.vertex.slice(o+22,o+26)].reduce((a,b)=>a+b,0),255);assert(near.vertex.slice(o+18,o+22).every(j=>j<20));
  if(y<1.43){torso++;if(near.vertex[o+14]>180&&near.vertex[o+15]>170)pale++;if(near.vertex[o+26]>120)metal++;if(near.vertex[o+23]>0)weights++;}
  else if(z<0&&near.vertex[o+14]<50)braid++;
 }
 assert(torso>400&&pale>100&&metal>50&&weights>20&&braid>50,'distinct woven collar, weighted shaping, raised gold details and back hair');
});
