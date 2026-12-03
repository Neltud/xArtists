import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {buildRoom,roomSpec,toGltf} from '../public/game/room.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('game and studio are present in canonical public directory',()=>{
 const game=read('../public/game/arcade.html'),studio=read('../public/game/studio.html');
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

import {modules,buildings,districts,bounds,blocked,move,nearest} from '../public/game/city-map.mjs';
test('every canonical module has exactly one unique city building and a clear entrance',()=>{
 const source=read('../src/experience/modules.ts');
 const registry=[...source.matchAll(/^\s*module\('([^']+)','([^']+)',\[[^\n]*?\],'([^']+)','([^']+)','([^']+)',/gm)].map(m=>[m[1],m[2],m[4]]);
 assert(registry.length>0);
 assert.deepEqual(modules.map(m=>[m.id,m.path,m.group]),registry);
 assert.equal(buildings.length,registry.length);assert.equal(new Set(buildings.map(b=>b.id)).size,registry.length);
 assert.equal(new Set(buildings.map(b=>b.x+','+b.z)).size,registry.length);
 assert.equal(districts.length,5);assert(!blocked(0,0));assert(!blocked(5,0,1.9));
 for(const b of buildings){
  assert(blocked(b.x,b.z));assert(!blocked(b.door.x,b.door.z));assert.equal(nearest(b.door)?.building.id,b.id);
  assert.match(b.path,/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/);
  for(const other of buildings.filter(x=>x!==b))assert(Math.abs(other.x-b.x)>=(other.w+b.w)/2||Math.abs(other.z-b.z)>=(other.depth+b.depth)/2);
 }
 const dao=buildings.find(b=>b.id==='dao'),market=buildings.find(b=>b.id==='market');
 assert.equal(dao.path,'/finance/governance');assert.equal(market.path,'/explore/market');assert.notEqual(dao.shape,market.shape);
 assert.deepEqual(move({x:bounds.maxX-1,z:0},2,0),{x:bounds.maxX-1,z:0});
});
test('3D city entrypoint, scene geometry and original arcade are available',()=>{
 const city=read('../public/game/index.html'),engine=read('../public/game/city.mjs');
 assert.match(city,/src="\.\/city\.mjs"/);assert.match(city,/href="\.\/arcade\.html"/);assert.match(city,/href="\.\/studio\.html"/);
 const stripped=engine.replace(/^import .*?;\s*/m,'');
 new Function(stripped);
 const geometry=new Function('buildings','districts','bounds','blocked','move','nearest','districtAt','document',stripped.split("window.addEventListener")[0]+"\nreturn scenery();")(buildings,districts,bounds,blocked,move,nearest,()=>districts[0],{getElementById:()=>({getContext:()=>({})})});
 assert(geometry.p.length>0);assert.equal(geometry.p.length,geometry.c.length);assert.equal(geometry.p.length%9,0);
 assert(geometry.p.every(Number.isFinite));assert(geometry.c.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
});
