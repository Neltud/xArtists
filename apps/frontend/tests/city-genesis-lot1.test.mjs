import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {decodeGenesisPack,genesisCharacter,genesisRoster,genesisPose} from '../public/game/city-genesis-npc.mjs';
import {isGenesisLot1Source,sculptGenesisLot1Face} from '../public/game/city-genesis-lot1.mjs';
const definitions=[
 {id:37,role:'museum-guest-b',name:'Braise',motif:'Rameaux noirs',hash:'0c0d0fd8facd4b6a9e36e00fa8f4d5e26976ce797ab084996fc5b1bde81c078f',colors:['27,22,25','238,201,87','175,78,67'],forbidden:['204,125,153']},
 {id:136,role:'museum-guest-c',name:'Sylve',motif:'Boucles noires',hash:'6d4f2b46cb652fb33936a3f264f6a1ca33c5cf0a3f171851a6b4835b996b81f1',colors:['27,22,25','31,145,157','204,125,153'],forbidden:['238,201,87']},
 {id:176,role:'museum-guest-e',name:'Nacre',motif:'Couronne angulaire',hash:'ea7fb38c373d8ac0426d88db31e3f93d46687dea36f7fb02f3b6625284ffc963',colors:['27,22,25','238,201,87','177,87,108'],forbidden:['31,145,157']}
];
for(const d of definitions)test(d.name+' source-locked distinct 3D geometry, original rig and art intact',async()=>{
 const m=await import('../public/game/art/genesis-npc/xa-'+String(d.id).padStart(4,'0')+'.mjs');
 const raw=gunzipSync(Buffer.from(m.default,'base64')),h=raw.readUInt32LE(4),meta=JSON.parse(new TextDecoder().decode(raw.slice(8,8+h))),input=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
 assert.equal(meta.original_sha256,d.hash);assert(isGenesisLot1Source(meta));
 assert(!isGenesisLot1Source({...meta,id:95}));assert(!isGenesisLot1Source({...meta,original_sha256:'0'.repeat(64)}));
 assert(!isGenesisLot1Source({...meta,lods:{...meta.lods,far:{...meta.lods.far,source_sha256:'0'.repeat(64)}}}));
 const p=decodeGenesisPack(input,d.id);assert.equal(p.sourceHash,d.hash);
 const original=raw.slice(8+h+meta.original.offset,8+h+meta.original.offset+meta.original.bytes);
 assert.deepEqual(p.original,Uint8Array.from(original));assert.equal(genesisCharacter(d.role).name,d.name);assert(genesisCharacter(d.role).motifs.startsWith(d.motif));assert.equal(genesisRoster(d.role).index,d.id);
 assert.notDeepEqual(genesisPose(p.clips.Walk_Loop,0),genesisPose(p.clips.Walk_Loop,.25));
 for(const [key,clip] of Object.entries(p.clips)){const old=meta.clips[key].data;assert.equal(clip.frames.length*4,old.bytes);assert.deepEqual(new Uint8Array(clip.frames.buffer,clip.frames.byteOffset,old.bytes),Uint8Array.from(raw.slice(8+h+old.offset,8+h+old.offset+old.bytes)));}
 for(const [key,rendered] of Object.entries(p.lods)){
  const originalLOD=meta.lods[key],srcVertex=Uint8Array.from(raw.slice(8+h+originalLOD.vertex.offset,8+h+originalLOD.vertex.offset+originalLOD.vertex.bytes)),srcIndex=Uint8Array.from(raw.slice(8+h+originalLOD.index.offset,8+h+originalLOD.index.offset+originalLOD.index.bytes));
  const lod=[136,176].includes(d.id)?sculptGenesisLot1Face(d.id,{vertex:srcVertex,index:new Uint16Array(srcIndex.buffer)},key==='near'):rendered;
  // The full-volume Sylve and Nacre extensions is checked independently; the complete original facial prefix still must match.
  if([136,176].includes(d.id))assert.deepEqual(rendered.vertex.slice(0,lod.vertex.length),lod.vertex);
  const old=meta.lods[key],count=lod.vertex.byteLength/28,colors=new Set();
  assert(count>old.vertices);assert(count<65536);assert.equal(lod.count,lod.index.length);assert(lod.index.length/3<=(key==='near'?35000:12000));assert(lod.vertex.byteLength<=1200000);
  assert(lod.index.every(i=>i<count&&lod.vertex[i*28+17]===0),'no old UV projection drawn');
  // Original body, attachments and rig data are byte-for-byte unchanged.
  assert.deepEqual(lod.vertex.slice(0,old.vertex.bytes),Uint8Array.from(raw.slice(8+h+old.vertex.offset,8+h+old.vertex.offset+old.vertex.bytes)));
  const v=new DataView(lod.vertex.buffer,lod.vertex.byteOffset,lod.vertex.byteLength);let min=Infinity,max=-Infinity,metal=0;
  for(let i=old.vertices;i<count;i++){
    const o=i*28,x=v.getInt16(o,true)/8192,y=v.getInt16(o+2,true)/8192,z=v.getInt16(o+4,true)/8192;
    assert(Math.abs(x)<.126&&y>1.50&&y<1.835&&z>.045&&z<.235);
    min=Math.min(min,z);max=Math.max(max,z);
    const n=Math.hypot(v.getInt8(o+6),v.getInt8(o+7),v.getInt8(o+8))/127;assert(n>.97&&n<1.03);
    assert.equal(lod.vertex[o+17],0);assert.equal(lod.vertex[o+18],5);assert.equal(lod.vertex[o+22],255);
    colors.add([...lod.vertex.slice(o+14,o+17)].join(','));if(lod.vertex[o+26]>120)metal++;
  }
  assert(max-min>.11,'true three-dimensional sculpt depth');
  for(const c of d.colors)assert(colors.has(c),d.name+' original signature '+c);
  for(const c of d.forbidden)assert(!colors.has(c),d.name+' not interchangeable');
  if(d.id===176)assert(metal>20,'crown facets and gold setting are actual material geometry');
 }
 // A different source stays on the original asset instead of getting an invented match.
 const altered=Uint8Array.from(raw),bad='0'.repeat(64),header=new TextDecoder().decode(altered.slice(8,8+h));
 altered.set(new TextEncoder().encode(header.replace(d.hash,bad)),8);const fallback=decodeGenesisPack(altered.buffer,d.id);
 for(const key of ['near','far'])assert.equal(fallback.lods[key].vertex.length,meta.lods[key].vertex.bytes);
});
