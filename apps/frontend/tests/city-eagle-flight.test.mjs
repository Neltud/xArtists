import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restingFlight,toggleFlight,stepFlight,boostFlight,moveFlight,eagleWingMesh,eagleReserve,forceRestFlight,FLIGHT_HEIGHT} from '../public/game/city-eagle-flight.mjs';
test('flight is deliberate and bounded; gliding and landing respect clearance',()=>{
 let s=restingFlight();assert.deepEqual(toggleFlight(s,false),s);s=toggleFlight(s,true);
 for(let i=0;i<180;i++)s=stepFlight(s,1/60,true,true);
 assert.equal(s.mode,'glide');assert(s.height<=FLIGHT_HEIGHT&&s.height>=1.3);
 s=boostFlight(s);assert.equal(s.mode,'climb');s=toggleFlight(s,true);
 for(let i=0;i<180;i++)s=stepFlight(s,1/60,false,false);
 assert.equal(s.height,1.3);assert.equal(s.mode,'landing');
 assert.deepEqual(boostFlight(s),s);
 for(let i=0;i<90;i++)s=stepFlight(s,1/60,false,true);
 assert.deepEqual(s,restingFlight());
});
test('swept movement cannot jump through a solid wall',()=>{
 const p=moveFlight({x:0,z:0},8,1,(x,z)=>x>1&&x<2);
 assert(p.x<=1);assert(p.z>.9);
});
test('both wing meshes attach to the player and articulate',()=>{
 const mesh=()=>({p:[],tri(a,b,c){this.p.push(...a,...b,...c)},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}});
 const render=(state,seconds)=>{const m=mesh();eagleWingMesh(m,{x:10,z:8,ground:2,facing:.4,state,seconds});return m.p};
 const a=render({mode:'climb',height:2},0),b=render({mode:'climb',height:2},.2),c=render(restingFlight(),0);
 assert(a.length>300&&a.every(Number.isFinite));assert.notDeepEqual(a,b);assert.notDeepEqual(a,c);
 assert(c.filter((_,i)=>i%3===1).every(y=>y>2));
});

test('fictional endurance drains on climb, recovers on ground and requests controlled landing at zero',()=>{
 let energy=100,s={mode:'climb',height:2};for(let i=0;i<60;i++)energy=eagleReserve(energy,1/60,s);assert(Math.abs(energy-93)<1e-8);
 for(let i=0;i<1200;i++)energy=eagleReserve(energy,1/60,s);assert.equal(energy,0);assert.equal(forceRestFlight(s,energy).mode,'landing');
 assert.equal(eagleReserve(0,.1,{mode:'landing'}),0);assert(eagleReserve(0,.1,restingFlight())>0);
 assert.equal(eagleReserve(100,.1,restingFlight()),100);
});
