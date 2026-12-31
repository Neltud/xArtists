import test from 'node:test';
import assert from 'node:assert/strict';
import {community,relation,occupation} from '../public/game/city-community.mjs';
import {buildings} from '../public/game/city-map.mjs';
import {streetPopulation} from '../public/game/city-life.mjs';
import {neighborhoodResidents} from '../public/game/city-neighborhood-population.mjs';
import {gatheringResidents} from '../public/game/city-street-gatherings.mjs';
import {museumAudience} from '../public/game/city-crowd.mjs';
import {blocked} from '../public/game/city-map.mjs';

function memory(){
 const store=new Map();
 return {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
}
test('288 routines have a home and work venue, 15 use the authored commute',()=>{
 const door=buildings.find(b=>b.id==='museum').door;
 const all=[...streetPopulation(0),...neighborhoodResidents(0),...gatheringResidents(0,blocked),...museumAudience(door,0,blocked)];
 assert.equal(all.length,288);
 for(const p of all){
  const day=occupation(p,12,buildings);
  assert(day.duty&&day.job&&day.home.name&&day.work.name);
  assert(!occupation(p,23,buildings).duty);
  assert.equal(day.end-day.start,8);
 }
 assert.equal(all.filter(p=>p.work&&p.home).length,15);
});
const dispute=[
 {id:'a',x:0,z:0,social:'protest',interlocutor:'b'},
 {id:'b',x:1,z:0},
 {id:'c',x:2,z:0,traits:{empathy:.91}},
 {id:'d',x:7,z:0}
];
test('witness mediates, gestures, shares reputation and remembers the resolution',()=>{
 const storage=memory(),world=community(storage);
 world.observe(dispute,0);
 world.gestures(dispute,1,13);
 assert.equal(dispute[2].gesture,'talk');
 assert.equal(world.incident('a').mediator,'c');
 assert.equal(world.incident('d'),undefined);
 assert(world.intervene('c',true));
 assert(!world.intervene('a',true));
 const restored=community(storage);
 assert.equal(relation(restored.bond('b','a')),'Amitié');
 assert.deepEqual(restored.contact('a'),{id:'b',value:4});
 assert.deepEqual(['a','b','c','d'].map(restored.reputation),[2,2,2,0]);
});
test('escalation creates rivalry, with cooldown and expiry',()=>{
 const w=community();
 w.observe(dispute.slice(0,2),0);
 w.intervene('b',false);
 assert.equal(relation(w.bond('b','a')),'Rivalité');
 w.observe(dispute,1);assert(!w.incident('a'));
 w.observe(dispute,13);assert(w.incident('a'));
 w.observe([],38);assert(!w.incident('a'));
});
test('stock and player coins persist, prices respond, stale transactions fail',()=>{
 const store=memory();let t=0;
 const w=community(store,()=>t),m=()=>w.market('a','museum');
 assert(w.trade('a','museum','help',0));
 assert(!w.trade('b','museum','help',0));
 const before=m();
 assert(w.trade('a','museum','buy',0));
 assert.equal(m().coins,15-before.price);
 assert.equal(m().stock,3);assert.equal(m().price,before.price+1);
 assert.equal(community(store,()=>t).prints(),1);
 for(let i=0;i<20;i++)w.trade('b','museum','buy',0);
 assert(m().stock>=0&&m().coins>=0);
 t=300000;
 assert(!w.trade('a','museum','buy',0));
 assert.equal(m().stock,4);assert(!m().helped);
});
test('all 22 destinations share one trip across city and atlas, including timed return',()=>{
 const store=memory();let t=0;
 const city=community(store,()=>t),atlas=community(store,()=>t);
 const commuters=streetPopulation(0);
 assert(!atlas.depart('local-0',1));assert(!atlas.depart('citizen-0',22));assert(!atlas.depart('citizen-0',23));
 for(let i=0;i<22;i++){
  const id='citizen-'+i%15;
  assert(atlas.depart(id,i));assert(!atlas.depart(id,i));
  assert(!city.present(commuters,i*2).some(p=>p.id===id));
  assert(!atlas.homecoming(i+1));
  assert(atlas.homecoming(i,'guide'));
  assert(city.present(commuters,i*2+1).some(p=>p.id===id));
  assert(city.bond(id,'guide')>=3);
 }
 atlas.depart('citizen-0',3);t+=300001;assert.equal(city.trip(),null);
});

import {residentPanel} from '../public/game/city-community-panel.mjs';
import {renderEncounter} from '../public/game/heritage/world-atlas/encounter.mjs';
test('conversation controls and atlas use the same persistent community',t=>{
 const original=globalThis.document;
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
 const element=()=>({children:[],style:{},append(el){this.children.push(el)},replaceChildren(){this.children=[]},setAttribute(){},focus(){}});
 globalThis.document={createElement:element};
 const storage=memory(),w=community(storage),p=streetPopulation(0)[0];
 const panel=residentPanel(w,p,12,buildings,id=>id);
 const buttons=panel.children.find(el=>el.children.length);
 buttons.children[0].onclick();
 buttons.children[1].onclick();
 assert.equal(w.prints(),1);
 assert.equal(w.reputation(p.id),3);
 const atlas=element();
 renderEncounter(atlas,'Gavrinis',0,community(storage),[{Site:'Gavrinis'}]);
 const button=label=>atlas.children[0].children.find(el=>el.textContent.startsWith(label));
 button('Inviter').onclick();
 assert.equal(w.trip().id,p.id);
 for(let i=0;i<4&&!button('Écouter').hidden;i++)button('Écouter').onclick();
 button('Rentrer après').onclick();
 assert.equal(w.trip(),null);
 assert.equal(w.reputation(p.id),5);
 assert.equal(relation(w.contact(p.id).value),'Amitié');
});
