import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCasinoRoom} from '../public/game/casino-room-geometry.mjs';
import {casinoCamera} from '../public/game/casino-room-renderer.mjs';
import {aimCasinoCabinet,casinoSpawn,isCasinoBlocked,stepCasino} from '../public/game/casino-room.mjs';
test('the 3D lounge is finite, bounded, and gives each original cabinet an accessible front',()=>{
 const room=buildCasinoRoom();
 assert.equal(room.vertices.length%30,0);
 assert(room.vertices.length/30>=3000&&room.vertices.length/30<7000);
 assert(room.vertices.every(Number.isFinite));
 assert.deepEqual(room.cabinets.map(c=>c.id),['primordial','lune-argent','atelier-neon']);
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
 assert(isCasinoBlocked(room,-6,0));
 for(const yaw of [0,.9,Math.PI,5])for(const frame of [casinoCamera([0,1.66,4],yaw,.25,1.45)])for(const m of Object.values(frame))assert(m.every(Number.isFinite)&&m.length===16);
});
