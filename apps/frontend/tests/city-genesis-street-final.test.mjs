import test from 'node:test';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
import six from '../public/game/art/genesis-npc/xa-0006.mjs';import seven from '../public/game/art/genesis-npc/xa-0007.mjs';import nine from '../public/game/art/genesis-npc/xa-0009.mjs';
import {decodeGenesisPack,genesisCharacter,genesisRoster,genesisPose} from '../public/game/city-genesis-npc.mjs';import {isStreetFinalSource,sculptStreetFinal} from '../public/game/city-genesis-street-final.mjs';
const cases=[
 {id:6,name:'Fréquence',role:'social-4',encoded:six,originalHash:'856c5b40f1176b2fe6fd903e11fe063b128dae7b10565b05644b2cb9ef2aa7ba',old:[30840,10269],next:[29941,10001],projected:[2540,732],eyes:[0xebe6d8,0x1b2129,0x613e26]},
 {id:7,name:'Tresse',role:'social-5',encoded:seven,originalHash:'0a69c83bcd1ff2712e2de78231e32f90c49a24aed792c36f31f44c9dbb2dc582',old:[32938,10946],next:[31262,10389],projected:[2875,912],eyes:[0xe6e3db,0x261d1f,0x86451d,0x3c241d]},
 {id:9,name:'Onde',role:'social-7',encoded:nine,originalHash:'5ac907423f57a6218a34ff0b0cba30e0d3d7f7fab8daf5ee77cac370129316ea',old:[27927,8712],next:[26910,8405],projected:[2528,722],eyes:[0xebe6d8,0x1b2129,0x483327,0x1d222b]}
];
const distinct=[];
for(const c of cases){
 const raw=gunzipSync(Buffer.from(c.encoded,'base64')),h=raw.readUInt32LE(4),meta=JSON.parse(raw.subarray(8,8+h).toString()),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),pack=decodeGenesisPack(buf,c.id);
 function original(key){const m=meta.lods[key],v=Uint8Array.from(raw.subarray(8+h+m.vertex.offset,8+h+m.vertex.offset+m.vertex.bytes)),i=Uint8Array.from(raw.subarray(8+h+m.index.offset,8+h+m.index.offset+m.index.bytes));return {vertex:v,index:new Uint16Array(i.buffer),count:m.indices}}
 test(c.name+' source lock, original art/texture bytes and identity',()=>{
  assert.equal(meta.original_sha256,c.originalHash);assert(isStreetFinalSource(meta));assert(!isStreetFinalSource({...meta,id:8}));assert(!isStreetFinalSource({...meta,original_sha256:'0'.repeat(64)}));assert(!isStreetFinalSource({...meta,lods:{...meta.lods,far:{...meta.lods.far,source_sha256:'0'.repeat(64)}}}));
  assert.equal(pack.sourceHash,c.originalHash);assert.equal(genesisCharacter(c.role).name,c.name);assert.equal(genesisRoster(c.role).index,c.id);
  for(const field of ['texture','original']){const m=meta[field];assert.deepEqual(pack[field],Uint8Array.from(raw.subarray(8+h+m.offset,8+h+m.offset+m.bytes)))}
  for(const [name,clip] of Object.entries(pack.clips)){const p=meta.clips[name].data;assert.deepEqual(new Uint8Array(clip.frames.buffer,clip.frames.byteOffset,clip.frames.byteLength),Uint8Array.from(raw.subarray(8+h+p.offset,8+h+p.offset+p.bytes)));assert.notDeepEqual(genesisPose(clip,0),genesisPose(clip,.27))}
  const bad=Uint8Array.from(raw);bad.set(new TextEncoder().encode(new TextDecoder().decode(bad.slice(8,8+h)).replace(meta.original_sha256,'0'.repeat(64))),8);const fallback=decodeGenesisPack(bad.buffer,c.id);for(const key of ['near','far'])assert.deepEqual(fallback.lods[key],original(key));
 });
 test(c.name+' articulated source-specific geometry, body/rear preserved exactly, LODs reduced',()=>{
  for(const [j,key] of ['near','far'].entries()){const old=original(key),next=pack.lods[key],n=old.vertex.length/28,total=next.vertex.length/28,v=new DataView(old.vertex.buffer),w=new DataView(next.vertex.buffer);assert.equal(old.count/3,c.old[j]);assert.equal(next.count/3,c.next[j]);assert(next.count<old.count&&total<65536&&next.vertex.length<=1200000);assert(next.index.every(i=>i<total&&next.vertex[i*28+17]===0));assert.deepEqual(next.vertex.slice(0,old.vertex.length),old.vertex);
   const kept=[];let projected=0,eyes=0;for(let k=0;k<old.index.length;k+=3){const t=Array.from(old.index.slice(k,k+3));if(t.some(i=>old.vertex[i*28+17]>0)){projected++;continue}if(t.every(i=>{const o=28*i,col=(old.vertex[o+14]<<16)|(old.vertex[o+15]<<8)|old.vertex[o+16];return old.vertex[o+18]===5&&c.eyes.includes(col)&&v.getInt16(o+2,true)/8192>1.63&&v.getInt16(o+4,true)/8192>.10})){eyes++;continue}kept.push(...t)}
   assert.equal(projected,c.projected[j]);assert(eyes>0);assert.deepEqual(next.index.slice(0,kept.length),Uint16Array.from(kept));assert(next.index.slice(kept.length).every(i=>i>=n));assert.deepEqual(next,sculptStreetFinal(c.id,old,key==='near'));
   const oldBody=[],keptBody=[],body=t=>t.every(i=>old.vertex[i*28+18]<5||v.getInt16(i*28+4,true)/8192<=.04);for(let k=0;k<old.index.length;k+=3){const t=Array.from(old.index.slice(k,k+3));if(body(t))oldBody.push(...t)}for(let k=0;k<kept.length;k+=3){const t=kept.slice(k,k+3);if(body(t))keptBody.push(...t)}assert.deepEqual(keptBody,oldBody);
   let min=Infinity,max=-Infinity;const colors=new Set();for(let i=n;i<total;i++){const o=i*28,x=w.getInt16(o,true)/8192,y=w.getInt16(o+2,true)/8192,z=w.getInt16(o+4,true)/8192;assert(Math.abs(x)<.125&&y>1.52&&y<1.82&&z>.04&&z<.24);min=Math.min(z,min);max=Math.max(z,max);let nn=Math.hypot(w.getInt8(o+6),w.getInt8(o+7),w.getInt8(o+8))/127;assert(nn>.97&&nn<1.03);assert.equal(next.vertex[o+18],5);assert.equal(next.vertex[o+22],255);colors.add([...next.vertex.slice(o+14,o+17)].join(','))}
   assert(max-min>.11);assert(colors.has('27,24,24'));assert(colors.has('193,64,28'));
   if(key==='near')distinct.push(next.vertex.slice(old.vertex.length).filter((_,i)=>i%28<6));
  }
 });
}
test('not a recolor: different facial geometry coordinates and vertex counts',()=>{assert.equal(distinct.length,3);for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){assert.notDeepEqual(distinct[i],distinct[j]);assert.notEqual(distinct[i].length,distinct[j].length)}});

test('all fourteen existing individualized Genesis packs now have zero used projected portrait vertices',async()=>{
 for(const id of [2,3,4,5,6,7,8,9,32,37,54,95,136,176]){const data=(await import('../public/game/art/genesis-npc/xa-'+String(id).padStart(4,'0')+'.mjs')).default;const bytes=gunzipSync(Buffer.from(data,'base64'));const p=decodeGenesisPack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),id);for(const key of ['near','far'])assert(p.lods[key].index.every(i=>p.lods[key].vertex[28*i+17]===0),id+' '+key);}
});
