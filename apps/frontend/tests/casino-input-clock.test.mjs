import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCasinoRoom} from '../public/game/casino-room-geometry.mjs';
import {casinoSpawn,stepCasino,walkCasinoFrame,aimCasinoCabinet,isCasinoBlocked} from '../public/game/casino-room.mjs';
const room=buildCasinoRoom(),source=readFileSync(new URL('../public/game/casino-room.mjs',import.meta.url),'utf8'),html=readFileSync(new URL('../public/game/casino-room.html',import.meta.url),'utf8'),check=readFileSync(new URL('../scripts/check-game-city-activities.mjs',import.meta.url),'utf8');
test('straight actual spawn-to-Lune route works at 60 fps and software-render cadence without skipping collisions',()=>{
 for(const dt of [1/60,1/30,.1,.25,.5,1,1.5]){
  let p={...casinoSpawn},time=0;while(time<30&&!aimCasinoCabinet(room,p,0,.014)){p=walkCasinoFrame(room,p,0,0,1,dt);time+=dt;assert(!isCasinoBlocked(room,p.x,p.z));}
  assert.equal(aimCasinoCabinet(room,p,0,.014)?.id,'lune-argent',`dt=${dt}`);assert(time<30,`dt=${dt}, time=${time}`);assert.equal(p.x,0);
  for(let i=0;i<100;i++)p=walkCasinoFrame(room,p,0,0,1,dt);assert(!isCasinoBlocked(room,p.x,p.z));assert(p.z>-7.1&&p.z<-6);
 }
 // Reproduce the old frame clamp at a two-second software-render cadence:
 // 15 frames * .05 sec moves only 2.44 m in a 30-sec browser wait.
 let before={...casinoSpawn};for(let t=0;t<30;t+=2)before=stepCasino(room,before,0,-3.25*.05);assert.equal(aimCasinoCabinet(room,before,0,.014),null);
 let after={...casinoSpawn},t=0;while(t<30&&!aimCasinoCabinet(room,after,0,.014)){after=walkCasinoFrame(room,after,0,0,1,2);t+=2;}assert.equal(aimCasinoCabinet(room,after,0,.014)?.id,'lune-argent');assert(t<30);
});
test('startup readiness follows actual first render and installed input; check-game preserves exact physical input and target',()=>{
 assert.match(html,/id="roomCanvas"[^>]*aria-busy="true"[^>]*data-ready="false"/);
 assert(source.indexOf("window.addEventListener('keydown'")<source.indexOf("canvas.dataset.ready='true'"));
 assert(source.indexOf('renderer.frame([player.x')<source.indexOf("canvas.dataset.ready='true'"));
 assert.match(source,/function release\(\)\{keys.clear\(\);pointers.clear\(\);look=null;last=null;/);
 assert(check.indexOf("#roomCanvas[data-ready=")<check.indexOf("page.keyboard.down('ArrowUp')"));assert.match(check,/Face à Lune d’argent/);
 const start={x:0,z:0};assert.deepEqual(walkCasinoFrame(room,start,0,0,1,0),start);assert.deepEqual(walkCasinoFrame(room,start,0,0,1,NaN),start);assert(Math.hypot(walkCasinoFrame(room,start,0,0,1,99).z)<=.812500001);
});
