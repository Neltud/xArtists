import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings,blocked,nearest,roads} from '../public/game/city-map.mjs';
import {findRoute} from '../public/game/city-motion.mjs';
import {insideBlocked,stationPoints} from '../public/game/city-life.mjs';
import {moduleWorld} from '../public/game/city-museum-world.mjs';
import {signatureBuilding} from '../public/game/city-signature.mjs';
import {marketSymbol} from '../public/game/city-market.mjs';
import {wallPanel} from '../public/game/city-art.mjs';
const b=buildings.find(b=>b.id==='dao');
test('the parliament is a detached monumental stone palace with a reachable approach',()=>{
 assert.equal(b.shape,'palace');assert.equal(marketSymbol(b),null);assert(wallPanel(b).w<3.1);assert(b.w>=32&&b.depth>=28&&b.height>=24);assert.equal(nearest(b.door).building.id,b.id);assert(!blocked(b.door.x,b.door.z));assert(roads.some(r=>r.id==='parliament-approach'));
 const route=findRoute({x:0,z:0},b.door);assert(route.length>1);assert(Math.hypot(route.at(-1).x-b.door.x,route.at(-1).z-b.door.z)<3);
 const g=signatureBuilding(b);assert(g.materials.some(m=>m.name==='Ardoise bleue'));assert(g.parts.reduce((n,p)=>n+p.i.length/3,0)<2500);
});
test('large assembly chamber, clear aisles, actual seating collision and physical upper connection',()=>{
 const p=moduleWorld(b),{hall,wing,upper}=p.rooms;assert(hall.room.width>=24&&hall.room.height>=6);
 assert(wing.room.width>=32&&wing.room.depth>=34&&wing.room.height>=9);assert.equal(wing.room.fixtures.length,36);
 for(const f of wing.room.fixtures)assert(insideBlocked(wing.room,f.x,f.z));
 for(const z of [-8,-6,-4,4,6,8,10])assert(!insideBlocked(wing.room,0,z));
 for(const f of [hall,wing,upper])assert(stationPoints(f.room).every(s=>!insideBlocked(f.room,s.x,s.z)));
 assert(p.links.upper.rise>=6&&p.links.upper.steps>=37);
});
