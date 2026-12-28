import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildings,blocked} from '../public/game/city-map.mjs';
import {pedestrians,nearbyCitizen} from '../public/game/city-life.mjs';

test('15 deterministic resident schedules remain walkable and continuous',()=>{
 const ids=new Set(),destinations=new Set(),walking=new Set(),resting=new Set(),positions=new Map();
 let previous;
 for(let t=0;t<=360;t+=.25){
  const people=pedestrians(t);
  assert.equal(people.length,15);
  assert.equal(new Set(people.map(p=>p.id)).size,15);
  for(const [i,p] of people.entries()){
   assert([p.x,p.z,p.facing,p.speed].every(Number.isFinite));
   assert(!blocked(p.x,p.z,.3),p.id+' '+t);
   assert(buildings.some(b=>b.id===p.destination));
   assert(typeof p.activity==='string'&&p.activity.length>0);
   ids.add(p.id);destinations.add(p.destination);
   if(p.moving){walking.add(p.id);assert(p.speed>0)}
   else {resting.add(p.id);assert.equal(p.speed,0)}
   if(previous)assert(Math.hypot(p.x-previous[i].x,p.z-previous[i].z)<=.34);
   if(!positions.has(p.id))positions.set(p.id,new Set());
   positions.get(p.id).add(p.x.toFixed(2)+','+p.z.toFixed(2));
  }
  previous=people;
 }
 assert.equal(ids.size,15);assert.equal(walking.size,15);assert.equal(resting.size,15);
 assert(destinations.size>=25);
 assert([...positions.values()].every(s=>s.size>20));
 assert.deepEqual(pedestrians(73),pedestrians(73));
});
test('idle residents can be approached and renderer uses actual activity state',()=>{
 const people=pedestrians(0);
 const idle=people.find(p=>!p.moving);
 assert(idle);
 assert(nearbyCitizen(idle,0,.1));
 const engine=readFileSync(new URL('../public/game/city.mjs',import.meta.url),'utf8');
 assert.match(engine,/person\(m,p\.x,p\.z,form\?portraitPalettes\[art\.index-1\]\|\|p\.color:p\.color,speaking\?false:p\.moving,p\.phase,speaking\?conversationScene\.shot\.residentFacing:p\.facing,detail,speaking\?0:p\.speed,p\.skin/);
 assert.match(engine,/speaking=conversationScene\?\.id===p\.id/);assert.match(engine,/conversationMouth\(p\.id\)/);
 assert(engine.includes('citizen.activity'));
});
