import test from 'node:test';
import assert from 'node:assert/strict';
import {neighborhoodResidents,neighborhoodDialogue,neighborhoodRenderBudget} from '../public/game/city-neighborhood-population.mjs';
import {readNeighborhoodMemory,portraitAccentName} from '../public/game/city-resident-lore.mjs';
import {characterMesh} from '../public/game/city-character.mjs';
import {journeys} from '../public/game/city-journeys.mjs';
import {buildings} from '../public/game/city-map.mjs';

test('240 resident micro-stories stay distinct, fictional, and linked to genuine artwork palettes',()=>{
 const people=neighborhoodResidents(0),text=new Set();
 for(const p of people){const a=neighborhoodDialogue(p);assert.equal(a.destination,p.place);assert(a.text.includes(buildings.find(b=>b.id===p.place).name));assert.match(a.portraitNote,/inventée/);if(p.id==='local-234')assert.match(a.portraitNote,/cube blanc.*œil flottant/);else if(p.id==='local-230')assert.match(a.portraitNote,/plumage ocre tacheté/);else if(p.id==='local-233')assert.match(a.portraitNote,/poisson jaune et olive/);else assert.match(a.portraitNote,/sculpture anatomique individuelle en attente/);assert.equal(a.accent,portraitAccentName(p.color));text.add(a.text)}
 assert.equal(text.size,240);
 assert.equal(portraitAccentName([.1,.1,.1]),'minéral');assert.equal(portraitAccentName([.8,.15,.15]),'carmin');
});
test('memory survives local reload and progression follows actual canonical journeys, not payment permissions',()=>{
 const p=neighborhoodResidents(0).find(p=>p.place==='studio');
 const first=neighborhoodDialogue(p),next=neighborhoodDialogue(p,{visited:['studio'],solved:[]},JSON.stringify(first.memory));
 assert.match(next.text,/On se retrouve/);assert.equal(next.destination,'studio');assert.match(next.text,/quiz/);assert.equal(next.memory[p.id],2);
 const done=neighborhoodDialogue(p,{visited:['studio'],solved:['studio']},next.memory);
 assert.equal(done.destination,'world-rights');assert(journeys.some(j=>j.stops.includes('studio')&&j.stops.includes(done.destination)));
 const all={visited:buildings.map(b=>b.id),solved:buildings.map(b=>b.id)};assert.equal(neighborhoodDialogue(p,all,done.memory).destination,null);
 assert(!('permissions' in done)&&!('price' in done)&&!('order' in done));
});
test('memory rejects untrusted or out-of-range keys and never stores player text',()=>{
 const memory=readNeighborhoodMemory('{"local-0":2,"local-239":1000,"local-240":1,"local-001":3,"local-1":"x","__proto__":9,"constructor":5}');
 assert.deepEqual(Object.keys(memory),['local-0','local-239']);assert.equal(memory['local-239'],99);assert.equal(Object.getPrototypeOf(memory),null);
 assert.equal(neighborhoodDialogue({id:'local-240',localResident:true,place:'studio',name:'X'}),null);
});

test('stable varied body proportions are bounded and preserve finite unit normals and triangle count',()=>{
 const people=neighborhoodResidents(0);assert.equal(new Set(people.map(p=>p.bodyScale.join(','))).size,240);
 const mesh=()=>({p:[],tri(a,b,c){this.p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)},box(){}});
 const p=people[23],a=mesh(),b=mesh(),opts={x:0,z:0,color:p.color,phase:p.phase,style:p.style,skin:p.skin,detail:true,portraitAccent:true};
 assert.equal(characterMesh(a,opts),characterMesh(b,{...opts,bodyScale:p.bodyScale}));assert.notDeepEqual(a.p,b.p);
 for(const q of b.normalOverrides)for(let i=0;i<q.normals.length;i+=3)assert(Math.abs(Math.hypot(...q.normals.subarray(i,i+3))-1)<1e-5);
 for(const p of people)assert(p.bodyScale.every(v=>v>=.9&&v<=1.1));
});

test('adaptive graphic budget reduces only distant residents and keeps all logical identities',()=>{
 const low=neighborhoodRenderBudget('performance'),high=neighborhoodRenderBudget('quality');
 assert(low.sample<high.sample&&low.visible<high.visible&&low.full<high.full);
 assert(low.sample>low.visible&&low.full>=12);assert.deepEqual(neighborhoodRenderBudget('auto',.65),low);
 const player={x:-56,z:0},at=13,all=neighborhoodResidents(at,player,high.sample),reduced=neighborhoodResidents(at,player,low.sample);
 assert(reduced.length<all.length);assert.equal(neighborhoodResidents(at).length,240);
 const close=all.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<12);assert.deepEqual(close,reduced.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<12));
});
