import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {decodeGenesisPack,genesisCharacter,genesisIds,genesisLod,genesisNearSet,genesisActiveSet,GENESIS_NEAR_MAX,GENESIS_CACHE_MAX,genesisPose,genesisRoster} from '../public/game/city-genesis-npc.mjs';
import {streetGatherings} from '../public/game/city-street-gatherings.mjs';
import {museumAudience} from '../public/game/city-crowd.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';
for(const id of genesisIds)test('Genesis actual mesh pack '+id,async()=>{
 const character=genesisCharacter(id);const enc=(await import('../public/game/art/genesis-npc/xa-'+String(character.index).padStart(4,'0')+'.mjs')).default;
 const data=gunzipSync(Buffer.from(enc,'base64'));const raw=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
 const pack=decodeGenesisPack(raw,character.index);
 assert(pack.lods.near.count>pack.lods.far.count);
 assert(pack.lods.near.count<=105000&&pack.lods.far.count<=36000);
 assert.equal(pack.texture[0],137);
 assert.equal(String.fromCharCode(...pack.original.slice(0,4)),'RIFF');
 assert.match(pack.sourceHash,/^[a-f0-9]{64}$/);
 const p1=genesisPose(pack.clips.Walk_Loop,0),p2=genesisPose(pack.clips.Walk_Loop,.25);
 assert.equal(p1.length,320);assert.notDeepEqual(p1,p2);
 const corrupted=raw.slice(0,100);assert.throws(()=>decodeGenesisPack(corrupted,character.index));
 assert.throws(()=>decodeGenesisPack(raw,999));
});
test('Genesis pilot keeps stable identity, 3D LOD and real walkable patrols',()=>{
 assert.equal(genesisIds.length,19);assert.equal(genesisCharacter('citizen-0'),null);assert.equal(genesisLod(8,true),'near');assert.equal(genesisLod(8,false),'far');assert.equal(genesisLod(15,true),'far');
 const door=buildings.find(b=>b.id==='museum').door;
 for(let t=0;t<120;t+=.25){const residents=museumAudience(door,t,blocked);assert.equal(residents.length,6);for(const p of residents){assert(!blocked(p.x,p.z,.44));assert(Math.abs(p.x-door.x)>2.7);assert(p.speed>=0&&p.speed<=.48)}}
 assert(museumAudience(door,0,blocked).some(p=>genesisIds.includes(p.id)&&p.moving));
});

test('all 291 source portraits participate without duplicate daily assigned identities',()=>{
 const ids=['mystery-archivist',...Array.from({length:14},(_,i)=>'social-'+i),...['a','b','c','d','e','f'].map(k=>'museum-guest-'+k),...streetGatherings.flatMap(site=>site.names.map((_,i)=>'gather-'+site.id+'-'+i)),...Array.from({length:15},(_,i)=>'citizen-'+i),...Array.from({length:240},(_,i)=>'local-'+i)],seen=new Set();assert.equal(ids.length,288);
 for(let day=0;day<20;day++){const portraits=ids.map(id=>genesisRoster(id,day));assert(portraits.every(Boolean));assert.equal(new Set(portraits.map(p=>p.index)).size,ids.length);assert.equal(portraits.filter(p=>p.sculpted).length,19);portraits.forEach(p=>seen.add(p.index))}
 assert.equal(seen.size,291);assert.equal(genesisRoster('strong-guide',0),null);
});

test('nineteen appearance slots keep the nearest detail and cache budget bounded',()=>{
 const people=genesisIds.map((id,i)=>({id,x:i,z:0}));const high=genesisNearSet(people,{x:0,z:0},true);assert.equal(high.size,GENESIS_NEAR_MAX);assert(people.slice(0,3).every(p=>high.has(p.id)));assert.equal(genesisNearSet(people,{x:0,z:0},false).size,0);assert.equal(GENESIS_CACHE_MAX,12);assert.equal(genesisActiveSet(people,{x:0,z:0}).size,12);
});

test('XA-0095 front-face sculpture is actual bound 3D geometry with no projected portrait triangles',async()=>{
 const raw=gunzipSync(Buffer.from((await import('../public/game/art/genesis-npc/xa-0095.mjs')).default,'base64'));
 const source=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),meta=JSON.parse(new TextDecoder().decode(raw.slice(8,8+raw.readUInt32LE(4))));
 const pack=decodeGenesisPack(source,95);assert.equal(pack.sourceHash,meta.original_sha256);
 assert.deepEqual(pack.original,Uint8Array.from(raw.slice(8+raw.readUInt32LE(4)+meta.original.offset,8+raw.readUInt32LE(4)+meta.original.offset+meta.original.bytes)));
 for(const [key,lod] of Object.entries(pack.lods)){
  const old=meta.lods[key],count=lod.vertex.byteLength/28;assert(count>old.vertices);assert(count<65536);
  assert(lod.index.every(i=>i<count));assert.equal(lod.index.length,lod.count);assert(lod.index.every(i=>lod.vertex[i*28+17]===0),'new 3D face should not use photo projection');
  const view=new DataView(lod.vertex.buffer,lod.vertex.byteOffset,lod.vertex.byteLength),unique=new Set();let zmin=Infinity,zmax=-Infinity,accessories=0;
  for(let i=old.vertices;i<count;i++){const o=i*28,x=view.getInt16(o,true)/8192,y=view.getInt16(o+2,true)/8192,z=view.getInt16(o+4,true)/8192;if(z>.05){assert(Math.abs(x)<.108&&y>1.50&&y<1.82&&z<.225);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);}else{assert(Math.abs(x)<.28&&y>1.70&&y<1.97&&z>-.035&&z<.05);accessories++;}const n=Math.hypot(view.getInt8(o+6),view.getInt8(o+7),view.getInt8(o+8))/127;assert(n>.97&&n<1.03);assert.equal(lod.vertex[o+18],5);assert.equal(lod.vertex[o+22],255);assert.equal(lod.vertex[o+23]+lod.vertex[o+24]+lod.vertex[o+25],0);unique.add([...lod.vertex.slice(o+14,o+17)].join(','));}
  assert(zmax-zmin>.115,'face contains full cheek/nose depth rather than flat card');assert(accessories>60,'the asymmetrical headpiece has actual rounded 3D relief');assert(unique.has('156,36,99')&&unique.has('30,25,30')&&unique.has('181,131,42')&&unique.has('33,136,157'),'source-inspired magenta, ink, gold and cyan materials');
 }
 assert.equal(genesisCharacter('museum-guest-f').name,'Sillage');assert.equal(genesisRoster('museum-guest-f').index,95);
});

test('Sillage sculpt is bound to the exact approved art and mesh fingerprints',async()=>{const {isSillageSculptSource}=await import('../public/game/city-genesis-sillage.mjs');const raw=gunzipSync(Buffer.from((await import('../public/game/art/genesis-npc/xa-0095.mjs')).default,'base64')); const h=raw.readUInt32LE(4),meta=JSON.parse(new TextDecoder().decode(raw.slice(8,8+h)));assert(isSillageSculptSource(meta));assert(!isSillageSculptSource({...meta,original_sha256:'0'.repeat(64)}));assert(!isSillageSculptSource({...meta,lods:{...meta.lods,near:{...meta.lods.near,source_sha256:'0'.repeat(64)}}}));});
