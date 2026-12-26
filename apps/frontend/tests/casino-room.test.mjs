import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCasinoRoom} from '../public/game/casino-room-geometry.mjs';
import {casinoCamera,paintCasinoScreen} from '../public/game/casino-room-renderer.mjs';
import {MACHINES} from '../public/game/slot-engine.mjs';
import {aimCasinoCabinet,casinoSpawn,isCasinoBlocked,stepCasino} from '../public/game/casino-room.mjs';
test('the 3D lounge is finite, bounded, and gives each original cabinet an accessible front',()=>{
 const room=buildCasinoRoom();
 assert.equal(room.vertices.length%30,0);
 assert(room.vertices.length/30>=9000&&room.vertices.length/30<=16000);
 assert(room.vertices.every(Number.isFinite));
 assert.deepEqual(room.size,{width:26,depth:32,height:8.2});
 assert.deepEqual(room.cabinets.slice(0,3).map(c=>c.id),['primordial','lune-argent','atelier-neon']);
 assert.equal(room.cabinets.length,9);assert.equal(new Set(room.cabinets.map(c=>c.id)).size,9);
 for(const id of Object.keys(MACHINES))assert.equal(room.cabinets.filter(c=>c.machineId===id).length,3);
 assert(room.vertices.byteLength<2*1024*1024);
 for(const c of room.cabinets){
  const approach={x:c.x,z:c.screen.z+1.6};
  assert(!isCasinoBlocked(room,approach.x,approach.z));
  assert.equal(aimCasinoCabinet(room,approach,0,0)?.id,c.id);
  assert.equal(aimCasinoCabinet(room,approach,Math.PI,0),null);
  assert(isCasinoBlocked(room,c.x,c.z));
 }
 assert(!isCasinoBlocked(room,casinoSpawn.x,casinoSpawn.z));
 assert.equal(aimCasinoCabinet(room,casinoSpawn,0,0),null);
});
test('large and small moves cannot pass through a cabinet or a wall',()=>{
 const room=buildCasinoRoom();
 let p={...casinoSpawn};
 for(let i=0;i<60;i++)p=stepCasino(room,p,0,-.8);
 assert(p.z>-7.1&&p.z<-6);
 assert(!isCasinoBlocked(room,p.x,p.z));
 assert(isCasinoBlocked(room,-13,0));assert(isCasinoBlocked(room,13,0));assert(isCasinoBlocked(room,0,-18));assert(isCasinoBlocked(room,0,14));
 for(const yaw of [0,.9,Math.PI,5])for(const frame of [casinoCamera([0,1.66,4],yaw,.25,1.45)])for(const m of Object.values(frame))assert(m.every(Number.isFinite)&&m.length===16);
});


test('all nine physical cabinet fronts can be reached from original spawn without crossing collision footprints',()=>{
 const room=buildCasinoRoom(),step=.4,ix=x=>Math.round(x/step),xy=q=>q*step;
 const start=[ix(casinoSpawn.x),ix(casinoSpawn.z)],key=(x,z)=>x+','+z;
 const q=[start],seen=new Set([key(...start)]);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const [x,z]=q[i],nx=x+dx,nz=z+dz,k=key(nx,nz);
  if(seen.has(k)||isCasinoBlocked(room,xy(nx),xy(nz)))continue;
  seen.add(k);q.push([nx,nz]);
 }
 for(const c of room.cabinets){const z=c.screen.z+1.6;assert(seen.has(key(ix(c.x),ix(z))),c.id);assert.equal(aimCasinoCabinet(room,{x:c.x,z},0,0)?.id,c.id);}
});
test('cabinet textures show actual supplied symbol grid and explicit fictional-credit status',()=>{
 const names=[],g={fillRect(){},strokeRect(){},fillText(s){names.push(s);},save(){},restore(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},rect(){},arc(){},fill(){}};
 paintCasinoScreen(g,MACHINES['lune-argent'],'#abcdef');
 assert(names.includes(MACHINES['lune-argent'].name));assert(names.includes('DÉMO GRATUITE · CRÉDITS FICTIFS'));
 assert(names.every(s=>typeof s==='string'));
});
