import test from 'node:test';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import encoded from '../public/game/art/genesis-npc/xa-0002.mjs';import {decodeGenesisPack,genesisCharacter,genesisRoster,genesisPose} from '../public/game/city-genesis-npc.mjs';import {isIvoireSculptSource,sculptIvoire} from '../public/game/city-genesis-ivoire.mjs';
const raw=gunzipSync(Buffer.from(encoded,'base64')),h=raw.readUInt32LE(4),meta=JSON.parse(raw.subarray(8,8+h).toString()),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const hash=(v,i)=>createHash('sha256').update(v).update(new Uint8Array(i.buffer,i.byteOffset,i.byteLength)).digest('hex');
function original(key){const m=meta.lods[key],v=Uint8Array.from(raw.subarray(8+h+m.vertex.offset,8+h+m.vertex.offset+m.vertex.bytes)),i=Uint8Array.from(raw.subarray(8+h+m.index.offset,8+h+m.index.offset+m.index.bytes));return {vertex:v,index:new Uint16Array(i.buffer),count:m.indices}}
const pack=decodeGenesisPack(buf,2);
test('Ivoire exact authorized original / source rigs, stable role, full original clips and portrait bytes',()=>{
 assert.equal(meta.original_sha256,'01f931f7ca96b3486deda7a2653c56c6547b0c0098aae3278fd13572bcdefbee');assert(isIvoireSculptSource(meta));assert(!isIvoireSculptSource({...meta,id:3}));assert(!isIvoireSculptSource({...meta,original_sha256:'0'.repeat(64)}));assert(!isIvoireSculptSource({...meta,lods:{...meta.lods,near:{...meta.lods.near,source_sha256:'0'.repeat(64)}}}));
 assert.equal(pack.sourceHash,meta.original_sha256);assert.equal(genesisCharacter('social-0').name,'Ivoire');assert.equal(genesisRoster('social-0').index,2);assert.match(genesisCharacter('social-0').motifs,/cuivre, ivoire et noir/);
 for(const field of ['texture','original']){const m=meta[field];assert.deepEqual(pack[field],Uint8Array.from(raw.subarray(8+h+m.offset,8+h+m.offset+m.bytes)))}
 for(const [name,clip] of Object.entries(pack.clips)){const p=meta.clips[name].data;assert.deepEqual(new Uint8Array(clip.frames.buffer,clip.frames.byteOffset,clip.frames.byteLength),Uint8Array.from(raw.subarray(8+h+p.offset,8+h+p.offset+p.bytes)));assert.notDeepEqual(genesisPose(clip,0),genesisPose(clip,.27))}
});
test('both LODs remove the face projection, preserve all original body/coiffure/rig bytes and reduce triangle budget',()=>{
 const expected={near:[34580,33641,2868,'7f8f9d0fb78ee1b4512627b94f5a8fcd32a631466c04d23137ce4447fcce2c5f'],far:[11496,11166,923,'c5271031ba268dcf33b8c9e3170e2a2b63437ce119069cdf6be7d96ee0d43caa']};
 for(const key of ['near','far']){const old=original(key),next=pack.lods[key],n=old.vertex.length/28,total=next.vertex.length/28,view=new DataView(old.vertex.buffer),[before,after,projection,sha]=expected[key];assert.equal(hash(old.vertex,old.index),sha);assert.equal(old.count/3,before);assert.equal(next.count/3,after);assert(after<before);assert(total<65536&&next.vertex.length<=1200000);assert(next.index.every(i=>i<total&&next.vertex[i*28+17]===0));assert.deepEqual(next.vertex.slice(0,old.vertex.length),old.vertex);
  const kept=[];let projected=0,eyes=0;
  for(let k=0;k<old.index.length;k+=3){const t=Array.from(old.index.slice(k,k+3));if(t.some(i=>old.vertex[i*28+17]>0)){projected++;continue}if(t.every(i=>{const o=28*i,c=(old.vertex[o+14]<<16)|(old.vertex[o+15]<<8)|old.vertex[o+16];return old.vertex[o+18]===5&&[0xe6e3db,0x2b1d18,0x261d1f].includes(c)&&view.getInt16(o+2,true)/8192>1.63})){eyes++;continue}kept.push(...t)}
  assert.equal(projected,projection);assert(eyes>0);assert.deepEqual(next.index.slice(0,kept.length),Uint16Array.from(kept));assert(next.index.slice(kept.length).every(i=>i>=n));assert.deepEqual(next,sculptIvoire(old,key==='near'));
  // Every old back/hair and outfit triangle remains in the exact original
  // retained prefix, so 360 silhouette/weights and body motion do not regress.
  const oldBody=[];const retainedBody=[];const body=t=>t.every(i=>old.vertex[i*28+18]<5||view.getInt16(i*28+4,true)/8192<=.04);
  for(let k=0;k<old.index.length;k+=3){const t=Array.from(old.index.slice(k,k+3));if(body(t))oldBody.push(...t)}for(let k=0;k<kept.length;k+=3){const t=kept.slice(k,k+3);if(body(t))retainedBody.push(...t)}assert.deepEqual(retainedBody,oldBody);
 }
});
test('new skin geometry has facial depth, normal contour, articulated head and original black/copper/ivory signature',()=>{
 for(const key of ['near','far']){const old=meta.lods[key],l=pack.lods[key],v=new DataView(l.vertex.buffer,l.vertex.byteOffset,l.vertex.byteLength),colors=new Set();let min=Infinity,max=-Infinity;
  for(let i=old.vertices;i<l.vertex.length/28;i++){const o=i*28,x=v.getInt16(o,true)/8192,y=v.getInt16(o+2,true)/8192,z=v.getInt16(o+4,true)/8192;assert(Math.abs(x)<.115&&y>1.52&&y<1.80&&z>.04&&z<.24,`${key}: ${x},${y},${z}`);min=Math.min(min,z);max=Math.max(max,z);const nn=Math.hypot(v.getInt8(o+6),v.getInt8(o+7),v.getInt8(o+8))/127;assert(nn>.97&&nn<1.03);assert.equal(l.vertex[o+17],0);assert.equal(l.vertex[o+18],5);assert.equal(l.vertex[o+22],255);assert.equal(l.vertex[o+23]+l.vertex[o+24]+l.vertex[o+25],0);colors.add([...l.vertex.slice(o+14,o+17)].join(','));}
  assert(max-min>.11);for(const c of ['27,22,22','223,93,44','230,223,206'])assert(colors.has(c),key+' '+c);
 }
 const bad=Uint8Array.from(raw);bad.set(new TextEncoder().encode(new TextDecoder().decode(bad.slice(8,8+h)).replace(meta.original_sha256,'0'.repeat(64))),8);const fallback=decodeGenesisPack(bad.buffer,2);for(const key of ['near','far'])assert.deepEqual(fallback.lods[key],original(key));
});
