import test from 'node:test';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
import three from '../public/game/art/genesis-npc/xa-0003.mjs';import four from '../public/game/art/genesis-npc/xa-0004.mjs';
import {decodeGenesisPack,genesisCharacter,genesisRoster,genesisPose} from '../public/game/city-genesis-npc.mjs';import {isStreetSculptSource,sculptStreetHead} from '../public/game/city-genesis-street-sculpt.mjs';
const cases=[{id:3,name:'Solstice',role:'social-1',encoded:three,originalHash:'8a8e0dfc63973885849636c60ebe47b28d86c7812746b60319591715501741a0',old:[31978,10466],next:[30794,10081],projected:[2656,787],eyes:[0xe8e2d4,0x1b2129,0x57371d]},{id:4,name:'Sillon',role:'social-2',encoded:four,originalHash:'c6d24c006fd0fac8faeed86d2de939b9c9326b7e4ce75bef88ed11aa43c27eb5',old:[34230,11361],next:[32737,10829],projected:[2923,944],eyes:[0xe6e3db,0x261d1f,0x6a3b2a]}];
const distinct=[];
for(const c of cases){
 const raw=gunzipSync(Buffer.from(c.encoded,'base64')),h=raw.readUInt32LE(4),meta=JSON.parse(raw.subarray(8,8+h).toString()),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),pack=decodeGenesisPack(buf,c.id);
 function original(key){const m=meta.lods[key],v=Uint8Array.from(raw.subarray(8+h+m.vertex.offset,8+h+m.vertex.offset+m.vertex.bytes)),i=Uint8Array.from(raw.subarray(8+h+m.index.offset,8+h+m.index.offset+m.index.bytes));return {vertex:v,index:new Uint16Array(i.buffer),count:m.indices}}
 test(c.name+' source lock, original art/texture bytes and identity',()=>{
  assert.equal(meta.original_sha256,c.originalHash);assert(isStreetSculptSource(meta));assert(!isStreetSculptSource({...meta,id:9}));assert(!isStreetSculptSource({...meta,original_sha256:'0'.repeat(64)}));assert(!isStreetSculptSource({...meta,lods:{...meta.lods,far:{...meta.lods.far,source_sha256:'0'.repeat(64)}}}));
  assert.equal(pack.sourceHash,c.originalHash);assert.equal(genesisCharacter(c.role).name,c.name);assert.equal(genesisRoster(c.role).index,c.id);
  for(const field of ['texture','original']){const m=meta[field];assert.deepEqual(pack[field],Uint8Array.from(raw.subarray(8+h+m.offset,8+h+m.offset+m.bytes)))}
  for(const [name,clip] of Object.entries(pack.clips)){const p=meta.clips[name].data;assert.deepEqual(new Uint8Array(clip.frames.buffer,clip.frames.byteOffset,clip.frames.byteLength),Uint8Array.from(raw.subarray(8+h+p.offset,8+h+p.offset+p.bytes)));assert.notDeepEqual(genesisPose(clip,0),genesisPose(clip,.27))}
  const bad=Uint8Array.from(raw);bad.set(new TextEncoder().encode(new TextDecoder().decode(bad.slice(8,8+h)).replace(meta.original_sha256,'0'.repeat(64))),8);const fallback=decodeGenesisPack(bad.buffer,c.id);for(const key of ['near','far'])assert.deepEqual(fallback.lods[key],original(key));
 });
 test(c.name+' articulated source-specific geometry, body/rear preserved exactly, LODs reduced',()=>{
  for(const [j,key] of ['near','far'].entries()){const old=original(key),next=pack.lods[key],n=old.vertex.length/28,total=next.vertex.length/28,v=new DataView(old.vertex.buffer),w=new DataView(next.vertex.buffer);assert.equal(old.count/3,c.old[j]);assert.equal(next.count/3,c.next[j]);assert(next.count<old.count&&total<65536&&next.vertex.length<=1200000);assert(next.index.every(i=>i<total&&next.vertex[i*28+17]===0));assert.deepEqual(next.vertex.slice(0,old.vertex.length),old.vertex);
   const kept=[];let projected=0,eyes=0;for(let k=0;k<old.index.length;k+=3){const t=Array.from(old.index.slice(k,k+3));if(t.some(i=>old.vertex[i*28+17]>0)){projected++;continue}if(t.every(i=>{const o=28*i,col=(old.vertex[o+14]<<16)|(old.vertex[o+15]<<8)|old.vertex[o+16];return old.vertex[o+18]===5&&c.eyes.includes(col)&&v.getInt16(o+2,true)/8192>1.63&&v.getInt16(o+4,true)/8192>.10})){eyes++;continue}kept.push(...t)}
   assert.equal(projected,c.projected[j]);assert(eyes>0);assert.deepEqual(next.index.slice(0,kept.length),Uint16Array.from(kept));assert(next.index.slice(kept.length).every(i=>i>=n));assert.deepEqual(next,sculptStreetHead(c.id,old,key==='near'));
   const oldBody=[],keptBody=[],body=t=>t.every(i=>old.vertex[i*28+18]<5||v.getInt16(i*28+4,true)/8192<=.04);for(let k=0;k<old.index.length;k+=3){const t=Array.from(old.index.slice(k,k+3));if(body(t))oldBody.push(...t)}for(let k=0;k<kept.length;k+=3){const t=kept.slice(k,k+3);if(body(t))keptBody.push(...t)}assert.deepEqual(keptBody,oldBody);
   let min=Infinity,max=-Infinity;const colors=new Set();for(let i=n;i<total;i++){const o=i*28,x=w.getInt16(o,true)/8192,y=w.getInt16(o+2,true)/8192,z=w.getInt16(o+4,true)/8192;assert(Math.abs(x)<.125&&y>1.52&&y<1.82&&z>.04&&z<.24);min=Math.min(z,min);max=Math.max(z,max);let nn=Math.hypot(w.getInt8(o+6),w.getInt8(o+7),w.getInt8(o+8))/127;assert(nn>.97&&nn<1.03);assert.equal(next.vertex[o+18],5);assert.equal(next.vertex[o+22],255);colors.add([...next.vertex.slice(o+14,o+17)].join(','))}
   assert(max-min>.11);assert(colors.has('27,24,24'));assert(colors.has('193,64,28'));
   if(key==='near')distinct.push(next.vertex.slice(old.vertex.length).filter((_,i)=>i%28<6));
  }
 });
}
test('not a recolor: different facial geometry coordinates and vertex counts',()=>{assert.equal(distinct.length,2);assert.notDeepEqual(distinct[0],distinct[1]);assert.notEqual(distinct[0].length,distinct[1].length)});
