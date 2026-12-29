import test from 'node:test';
import assert from 'node:assert/strict';
import {residents,household,interior,landing,hubs,departure} from '../public/game/city-households.mjs';
import {community,occupation} from '../public/game/city-community.mjs';
import {streetPopulation} from '../public/game/city-life.mjs';
import {neighborhoodResidents} from '../public/game/city-neighborhood-population.mjs';
import {gatheringResidents} from '../public/game/city-street-gatherings.mjs';
import {museumAudience} from '../public/game/city-crowd.mjs';
import {blocked,buildings} from '../public/game/city-map.mjs';

test('households partition all actual permanent actors and share interiors',()=>{
 const door=buildings.find(b=>b.id==='museum').door;
 const roster=[...streetPopulation(0),...neighborhoodResidents(0),...gatheringResidents(0,blocked),...museumAudience(door,0,blocked)];
 assert.deepEqual(residents().sort(),roster.map(p=>p.id).sort());
 assert.equal(new Set(residents().map(household)).size,96);
 for(const p of roster){
  const family=household(p.id);
  assert.equal(family.members.length,3);
  assert.equal(occupation(p,12,buildings).home.id,family.place);
 }
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const [a,b]=household('local-0').members;
 const w=community(storage);
 const old=w.apartment(a.id);
 w.apartment(a.id,'studio');w.apartment(a.id,'color');w.apartment(a.id,'mirror');
 const updated=community(storage).apartment(b.id);
 for(const key of Object.keys(old))assert.notEqual(updated[key],old[key]);
 assert.deepEqual(interior(2,{color:300,studio:-1}),interior(2));
});

test('families hear about interventions once per incident',()=>{
 const w=community();
 w.observe([{id:'local-0',interlocutor:'local-20',social:'protest',x:0,z:0},{id:'local-20',x:0,z:.9}],0);
 assert(w.intervene('local-0',true));
 assert.equal(w.reputation('local-1'),1);
 assert.equal(w.reputation('local-21'),1);
 assert.equal(w.reputation('local-11'),0);
});

test('every district has a clear stop and busy stops refuse landing',()=>{
 const stops=hubs.map(id=>buildings.find(b=>b.id===id));
 assert.equal(new Set(stops.map(b=>b.group)).size,6);
 stops.forEach((b,i)=>{
  const at=departure(i,3098);
  assert(at>=3098&&at<15098);
  assert.equal(departure(i,at+1),at+12000);
  assert(landing(b,blocked,[],[]));
  assert.equal(landing(b,blocked,[b.door],[]),null);
  assert.equal(landing(b,()=>true,[],[]),null);
  const pos=landing(b,blocked,[],[b.door]);
  if(pos)assert(Math.hypot(pos.x-b.door.x,pos.z-b.door.z)>=1.25);
 });
});

test('commerce advances without player actions, even when revisiting after a pause',()=>{
 let time=0;
 const w=community(null,()=>time),cycles=new Set();
 for(time=0;time<1200000;time+=60000){
  const m=w.market('local-0','museum');
  cycles.add(m.cycle);
  assert.equal(m.stock,4+m.produced-m.customers-m.sold);
  assert(m.stock>=0&&m.price>=1);
  assert.deepEqual(community(null,()=>time).market('local-0','museum'),m);
  if(time===240000)assert(m.customers>0&&m.produced>0);
 }
 assert.equal(cycles.size,4);
});

test('market rejects an expired quote when autonomous demand changes the price',()=>{
 let time=600000;
 const world=community(null,()=>time),quote=world.market('local-0','museum');
 time+=120000;
 assert.equal(world.trade('local-0','museum','buy',quote.slot,quote.price),false);
 assert.equal(world.prints(),0);
});
