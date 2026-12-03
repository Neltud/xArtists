import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {buildRoom,roomSpec,toGltf} from '../public/game/room.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('game and studio are present in canonical public directory',()=>{
 const game=read('../public/game/index.html'),studio=read('../public/game/studio.html');
 assert.match(game,/CULTURE CITY/);assert.match(game,/href="\.\/studio\.html"/);assert.match(studio,/from "\.\/room\.mjs"/);
 assert.match(studio,/non connecté/);assert.match(game,/aucun wallet requis/);
 new Function(game.split('<script>')[1].split('</script>')[0]);
 new Function(studio.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*?;\s*/m,''));
});
test('room limits and glTF output for all themes and extreme dimensions',()=>{
 assert.deepEqual(roomSpec({width:100,depth:-5,height:NaN,slots:999,theme:'unknown'}),{width:24,depth:6,height:4,theme:'violet',slots:12});
 for(const theme of ['violet','ivory','industrial'])for(const slots of [2,6,12])for(const width of [6,24]){
  const r=buildRoom({theme,slots,width,depth:24,height:7}),g=toGltf(r);
  assert.equal(r.positions.length,r.colors.length);assert.equal(r.positions.length%9,0);
  assert(r.positions.every(Number.isFinite));assert(r.colors.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert.equal(g.accessors[0].count,r.positions.length/3);
  assert.equal(Buffer.from(g.buffers[0].uri.split(',')[1],'base64').length,g.buffers[0].byteLength);
  assert.equal(g.buffers[0].byteLength,r.positions.byteLength+r.colors.byteLength);
 }
});
test('production navigation exposes the standalone game without SPA interception',()=>{
 assert.match(read('../src/experience/Pages.tsx'),/<a href="\/game\/"/);
 assert.match(read('../src/experience/Shell.tsx'),/<a href="\/game\/"/);
});
